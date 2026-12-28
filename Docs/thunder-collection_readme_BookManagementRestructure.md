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
  "email": "venehi7633@indoroot.com",
  "password": "Test@123456",
  "phone": "916596325898"
}
```

---

### POST /api/auth/verify-email
- **Name**: VerifyEmail

**Request Body** (json):

```json
{
  "email":"venehi7633@indoroot.com",
  "otp": "179491"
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
  "email":"venehi7633@indoroot.com",
  "password":"Test@1234"
}
```

---

### POST /api/auth/refresh
- **Name**: RefreshToken
- **Headers**:
  - `Cookie`: `refreshToken=-G-dADgz0fy63KK7ozXKR_QVXJJolZ0VgFH2vHlh4WoIJfY-sA0HaHrcr3C5XYhSgI43MqUfY0wTBCjqMZW2Jg`

**Request Body** (json):

```json
{}
```

---

### POST /api/auth/forgot-password
- **Name**: ForgotPassword

**Request Body** (json):

```json
{
  "email":"venehi7633@indoroot.com"
}
```

---

### POST /api/auth/reset-password
- **Name**: Reset-password

**Request Body** (json):

```json
{
  "email": "venehi7633@indoroot.com",
  "otp":"526572",
  "newPassword": "Test@1234"
}
```

---

