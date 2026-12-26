# Book Management Platform — Project Progress

## 1. Project Vision

Build a production-oriented Book E-commerce Management Platform that supports customers, administrators, book inventory, payments, order management and delivery tracking.

The backend will initially use a Modular Monolith architecture.

## 2. Technology Stack

- Node.js
- Express.js 5
- TypeScript
- Prisma ORM 7
- PostgreSQL
- pnpm
- Zod
- JWT Authentication
- Razorpay
- AWS SQS
- AWS Lambda
- AWS SES
- AWS EC2 / RDS

## 3. Product Requirements

### Customer
- Registration with email OTP verification
- Login and authentication
- Browse and search books
- Wishlist management
- Persistent shopping cart
- Multiple delivery addresses
- Checkout and payments
- Order history
- Order tracking
- Cancellation and refund requests
- Book reviews and ratings

### Admin
- Admin accounts managed directly through the database or controlled scripts
- Dashboard and analytics
- Book and category management
- Inventory management
- Customer management
- Order management
- Delivery status management
- Payment and refund management
- Coupon management
- Audit logs

### Future Features
- AI chatbot integration
- Delivery partner API integration
- Advanced sales analytics
- Abandoned cart notifications

## 4. Architecture Decisions

- Modular Monolith initially.
- Default signup role: USER.
- Admin privileges cannot be assigned through public signup.
- Email verification required before account activation.
- Wishlist and cart are separate entities.
- Cart persists between sessions.
- Payment status and order status are independent.
- Every order has an immutable purchase-price snapshot.
- Order tracking maintains a history of status changes.
- Delivery status will initially be updated manually by admins.
- Notifications use the Outbox Pattern and AWS SQS/Lambda/SES.
- Chatbot integration will be added in the future.

## 5. Development Progress

### Phase 1 — Project Audit and Restructuring
- [ ] Create feature branch
- [ ] Audit existing folder structure
- [ ] Review package dependencies
- [ ] Review Prisma schema
- [ ] Review existing controllers and services
- [ ] Identify reusable implementations
- [ ] Finalize modular architecture
- [ ] Restructure without breaking existing functionality

### Phase 2 — Authentication
- [ ] User registration
- [ ] Email OTP generation and verification
- [ ] OTP expiry and resend cooldown
- [ ] Login
- [ ] JWT authentication
- [ ] Role-based authorization
- [ ] Admin account management

### Phase 3 — Books and Inventory
- [ ] Book CRUD
- [ ] Category management
- [ ] Search and filtering
- [ ] Inventory management
- [ ] Stock reservation

### Phase 4 — Customer Shopping
- [ ] Wishlist
- [ ] Persistent cart
- [ ] Cart quantity management
- [ ] Address management

### Phase 5 — Orders and Tracking
- [ ] Checkout
- [ ] Order creation
- [ ] Order item snapshots
- [ ] Order lifecycle
- [ ] Tracking event history
- [ ] Admin order management
- [ ] Customer order tracking

### Phase 6 — Payments and Refunds
- [ ] Review Razorpay implementation
- [ ] Payment idempotency
- [ ] Webhook security
- [ ] Refund lifecycle
- [ ] Transaction consistency

### Phase 7 — Notifications
- [ ] Review Outbox implementation
- [ ] Duplicate notification prevention
- [ ] Retry handling
- [ ] DLQ handling
- [ ] Notification logging
- [ ] Failure recovery

### Phase 8 — Quality and Deployment
- [ ] Unit tests
- [ ] Integration tests
- [ ] API documentation with Swagger
- [ ] Security review
- [ ] Structured logging
- [ ] CI/CD
- [ ] Production deployment
- [ ] Final README and architecture documentation

## 6. Weekly Development Log

### Week 1
Status: Not started

Work completed:
- 

Problems encountered:
- 

Decisions made:
- 

Next weekend:
- 

## 7. Important Development Rules

1. Never rewrite working code without understanding it.
2. Complete one module at a time.
3. Test after every meaningful change.
4. Maintain proper Git commits.
5. Update this document every weekend.
6. Document important architectural decisions.
7. Avoid unnecessary AWS costs.
8. Never commit secrets or production credentials.

## 8. Current Status

Current branch: feature/book-platform-restructure

Current phase: Project Audit and Restructuring

Next task: Audit existing project structure and Prisma schema.

Target timeline: 4–6 months, primarily weekend development.

### Architecture

- Architecture pattern: Modular Monolith.
- Single backend application and codebase.
- Single PostgreSQL database.
- Independent business modules.
- Shared infrastructure layer.
- No microservices initially.
- Background notification processing through AWS Lambda and SQS.







BookManagement/
│
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
│
├── src/
│   │
│   ├── config/
│   │   ├── env.ts
│   │   ├── cors.ts
│   │   └── app.config.ts
│   │
│   ├── infrastructure/
│   │   ├── database/
│   │   │   └── prisma.ts
│   │   │
│   │   ├── payment/
│   │   │   ├── payment.gateway.interface.ts
│   │   │   ├── payment.gateway.factory.ts
│   │   │   └── gateways/
│   │   │       ├── razorpay.gateway.ts
│   │   │       └── stripe.gateway.ts
│   │   │
│   │   ├── email/
│   │   │   └── ses.email.provider.ts
│   │   │
│   │   └── queue/
│   │       └── sqs.publisher.ts
│   │
│   ├── modules/
│   │   │
│   │   ├── auth/
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.repository.ts
│   │   │   ├── auth.validator.ts
│   │   │   └── auth.types.ts
│   │   │
│   │   ├── users/
│   │   │   ├── user.routes.ts
│   │   │   ├── user.controller.ts
│   │   │   ├── user.service.ts
│   │   │   ├── user.repository.ts
│   │   │   └── user.validator.ts
│   │   │
│   │   ├── addresses/
│   │   │   ├── address.routes.ts
│   │   │   ├── address.controller.ts
│   │   │   ├── address.service.ts
│   │   │   ├── address.repository.ts
│   │   │   └── address.validator.ts
│   │   │
│   │   ├── books/
│   │   │   ├── book.routes.ts
│   │   │   ├── book.controller.ts
│   │   │   ├── book.service.ts
│   │   │   ├── book.repository.ts
│   │   │   └── book.validator.ts
│   │   │
│   │   ├── categories/
│   │   │
│   │   ├── wishlist/
│   │   │
│   │   ├── cart/
│   │   │
│   │   ├── inventory/
│   │   │
│   │   ├── orders/
│   │   │
│   │   ├── tracking/
│   │   │
│   │   ├── payments/
│   │   │
│   │   ├── refunds/
│   │   │
│   │   ├── reviews/
│   │   │
│   │   ├── coupons/
│   │   │
│   │   └── admin/
│   │
│   ├── workers/
│   │   └── notification/
│   │       ├── handler.ts
│   │       └── email.service.ts
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   ├── role.middleware.ts
│   │   ├── error.middleware.ts
│   │   └── rate-limit.middleware.ts
│   │
│   ├── common/
│   │   ├── errors/
│   │   ├── utils/
│   │   ├── constants/
│   │   └── types/
│   │
│   ├── routes/
│   │   └── index.ts
│   │
│   ├── app.ts
│   └── server.ts
│
├── tests/
│   ├── unit/
│   └── integration/
│
├── docs/
│   ├── PROJECT_PROGRESS.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_DESIGN.md
│   └── API_DOCUMENTATION.md
│
├── scripts/
│   └── create-admin.ts
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── pnpm-lock.yaml
└── tsconfig.json