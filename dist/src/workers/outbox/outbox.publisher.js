"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishOutboxEvents = void 0;
const node_crypto_1 = require("node:crypto");
const prisma_1 = require("../../config/prisma");
const enums_1 = require("../../../generated/prisma/enums");
const client_sqs_1 = require("@aws-sdk/client-sqs");
const sqsClient = new client_sqs_1.SQSClient({
    region: process.env.AWS_REGION ?? "ap-south-1"
});
const QUEUE_URL = process.env.SQS_NOTIFICATION_QUEUE_URL;
const BATCH_SIZE = 10;
const MAX_ATTMEPTS = 5;
const PROCESSING_TIMEOUT_MINUTES = 5;
const getRetryDelay = (attempts) => {
    const exponentialDelay = Math.min(1000 * 2 ** attempts, 15 * 60 * 1000);
    const jitter = Math.floor(Math.random() * 1000);
    return exponentialDelay + jitter;
};
const publishOutboxEvents = async () => {
    if (!QUEUE_URL) {
        throw new Error("SQS_NOTIFICATION_QUEUE_URL is not configured");
    }
    const now = new Date();
    const processingCutoff = new Date(now.getTime() - PROCESSING_TIMEOUT_MINUTES * 60 * 1000);
    await prisma_1.prisma.outboxEvent.updateMany({
        where: {
            status: enums_1.OutboxEventStatus.PROCESSING,
            OR: [
                { processingAt: null },
                { processingAt: { lt: processingCutoff } }
            ]
        },
        data: {
            status: enums_1.OutboxEventStatus.PENDING,
            processingAt: null,
            lastError: "Recovered abandoned processing event",
            claimToken: null,
            nextRetryAt: now
        }
    });
    const events = await prisma_1.prisma.outboxEvent.findMany({
        where: {
            status: enums_1.OutboxEventStatus.PENDING,
            OR: [
                { nextRetryAt: null },
                { nextRetryAt: { lt: now } }
            ]
        },
        orderBy: {
            createdAt: "asc"
        },
        take: BATCH_SIZE
    });
    for (const event of events) {
        const claimToken = (0, node_crypto_1.randomUUID)();
        const claim = await prisma_1.prisma.outboxEvent.updateMany({
            where: {
                id: event.id,
                status: enums_1.OutboxEventStatus.PENDING,
                OR: [
                    { nextRetryAt: null },
                    { nextRetryAt: { lt: now } }
                ]
            },
            data: {
                status: enums_1.OutboxEventStatus.PROCESSING,
                processingAt: new Date(),
                claimToken,
                attempts: { increment: 1 }
            }
        });
        if (claim.count === 0) {
            continue;
        }
        const currentAttempt = event.attempts + 1;
        try {
            await sqsClient.send(new client_sqs_1.SendMessageCommand({
                QueueUrl: QUEUE_URL,
                MessageBody: JSON.stringify({
                    eventId: event.eventId,
                    eventType: event.eventType,
                    payload: event.payload
                })
            }));
            await prisma_1.prisma.outboxEvent.updateMany({
                where: {
                    id: event.id,
                    status: enums_1.OutboxEventStatus.PROCESSING,
                    claimToken
                },
                data: {
                    status: enums_1.OutboxEventStatus.PUBLISHED,
                    publishedAt: new Date(),
                    processingAt: null,
                    claimToken: null,
                    lastError: null
                }
            });
        }
        catch (err) {
            console.log("Error........", err);
            const errorMessage = err instanceof Error
                ? err.message
                : String(err);
            const isFinalAttempt = currentAttempt >= MAX_ATTMEPTS;
            const retryAt = new Date(Date.now() + getRetryDelay(currentAttempt));
            await prisma_1.prisma.outboxEvent.updateMany({
                where: {
                    id: event.id,
                    status: event.status,
                    claimToken
                },
                data: {
                    status: isFinalAttempt ? enums_1.OutboxEventStatus.FAILED : enums_1.OutboxEventStatus.PENDING,
                    processingAt: null,
                    claimToken: null,
                    nextRetryAt: retryAt,
                    lastError: errorMessage
                }
            });
            console.log(`Outbox event ${event.eventId} publishing failed`, errorMessage);
        }
    }
};
exports.publishOutboxEvents = publishOutboxEvents;
