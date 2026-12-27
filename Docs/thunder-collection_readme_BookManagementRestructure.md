# Thunder Client API Documentation

## Collection: BookManagementRestructure

**Base URL:** `http://localhost:3000`

### Requests (No Folder)

### POST /api/auth/signup
- **Name**: Signup

**Request Body** (json):

```json
{
  "name": "Test User",
  "email": "makina6831@obcma.com",
  "password": "Test@123456",
  "phone": "916596325698"
}
```

---

### POST /api/auth/verify-email
- **Name**: VerifyEmail

**Request Body** (json):

```json
{
  "email":"makina6831@obcma.com",
  "otp": "565886"
}
```

---

### POST /api/auth/resend-otp
- **Name**: ResendEmailOtp

**Request Body** (json):

```json
{
  "email":"makina6831@obcma.com"
}
```

---

### POST /api/auth/login
- **Name**: Login

**Request Body** (json):

```json
{
  "email":"makina6831@obcma.com",
  "password":"Test@123456"
}
```

---

