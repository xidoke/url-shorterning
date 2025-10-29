# FIXME: HTTP Status Code Corrections Needed

> **Priority:** Medium
> **Created:** 2025-10-29
> **Assignee:** Future branch/sprint
> **Related:** `docs/guides/http-status-codes-guide.md`

---

## 🐛 Issues Identified

During Swagger integration testing, we discovered that some endpoints are returning incorrect HTTP status codes according to REST API best practices and RFC standards.

---

## 📋 Status Code Corrections Needed

### 1. Duplicate Email Registration

**Current Behavior:**
```http
POST /auth/register
{
  "email": "existing@example.com",
  "password": "Test123!@#",
  "name": "Test"
}

Response: 403 Forbidden
```

**Expected Behavior:**
```http
Response: 409 Conflict

{
  "type": "https://api.xidoke.com/errors/auth/email-exists",
  "title": "Email Already Exists",
  "status": 409,
  "code": "auth.email_exists",
  "detail": "An account with email 'existing@example.com' already exists",
  "suggestions": [
    "Try logging in instead",
    "Use password reset if you forgot your password"
  ]
}
```

**Reasoning:**
- **409 Conflict** is the correct code for duplicate resource constraints
- **403 Forbidden** implies authorization issue, not resource conflict
- Per HTTP standards: 409 indicates request conflicts with current state of resource

**Files to Fix:**
- `apps/api/src/modules/auth/auth.service.ts` (registration logic)
- Check exception thrown when email exists
- Should throw `ConflictException` instead of `ForbiddenException`

---

### 2. Invalid Login Credentials

**Current Behavior:**
```http
POST /auth/login
{
  "email": "user@example.com",
  "password": "WrongPassword"
}

Response: 403 Forbidden
```

**Expected Behavior:**
```http
Response: 401 Unauthorized
WWW-Authenticate: Bearer realm="URL Shortener API"

{
  "type": "https://api.xidoke.com/errors/auth/invalid-credentials",
  "title": "Invalid Credentials",
  "status": 401,
  "code": "auth.invalid_credentials",
  "detail": "The email or password you entered is incorrect",
  "suggestions": [
    "Check your email and password",
    "Try password reset if you forgot your password"
  ]
}
```

**Reasoning:**
- **401 Unauthorized** is the correct code for authentication failures
- **403 Forbidden** implies authenticated but not authorized (wrong semantic)
- Per RFC 7235: 401 must be used when credentials are invalid/missing
- **Security:** Never distinguish between "email not found" vs "wrong password" to prevent user enumeration

**Files to Fix:**
- `apps/api/src/modules/auth/auth.service.ts` (login logic)
- Should throw `UnauthorizedException` instead of `ForbiddenException`
- Add `WWW-Authenticate` header in exception filter

---

## 🔍 Authentication vs Authorization Review

### Decision Matrix

| Scenario | Current | Correct | Reasoning |
|----------|---------|---------|-----------|
| Email already exists | 403 | **409** | Resource conflict, not auth issue |
| Invalid password | 403 | **401** | Authentication failure |
| No JWT token | ? | **401** | Authentication required |
| Expired JWT token | ? | **401** | Authentication expired |
| Valid token, wrong tier | 403 | **403** ✅ | Correct (authorization) |
| Valid token, not owner | 403 | **403** ✅ | Correct (authorization) |
| Token reuse detected | 403 | **403** ✅ | Correct (security violation) |

**Key Rule:**
```
401 = "Who are you?" (Authentication - prove your identity)
403 = "I know who you are, but you can't do that" (Authorization - permissions)
409 = "This conflicts with existing resource" (Resource conflict)
```

---

## 📚 References

See comprehensive guide: `docs/guides/http-status-codes-guide.md`

**Key Sections:**
- Section: "401 Unauthorized" - When to use for auth failures
- Section: "403 Forbidden" - Authentication vs Authorization
- Section: "409 Conflict" - Duplicate resource handling
- Section: "Authentication Endpoints" - Specific status codes per endpoint

---

## ✅ Testing Checklist

After fixes are implemented, verify:

- [ ] POST /auth/register with duplicate email → 409 Conflict
- [ ] POST /auth/login with wrong password → 401 Unauthorized
- [ ] POST /auth/login with wrong email → 401 Unauthorized (same message)
- [ ] All 401 responses include `WWW-Authenticate` header
- [ ] Error responses follow RFC 9457 Problem Details format
- [ ] Swagger documentation updated to reflect correct status codes

---

## 🎯 Implementation Tasks

### Task 1: Fix Registration Duplicate Email

**File:** `apps/api/src/modules/auth/auth.service.ts`

**Current (approximate):**
```typescript
// When email exists
throw new ForbiddenException('Email already registered');
```

**Should be:**
```typescript
// When email exists
throw new ConflictException('Email already registered');
```

**Additional:**
- Update error message to follow RFC 9457 format
- Use custom exception class if needed
- Update error code to `auth.email_exists`

---

### Task 2: Fix Login Invalid Credentials

**File:** `apps/api/src/modules/auth/auth.service.ts`

**Current (approximate):**
```typescript
// When credentials invalid
throw new ForbiddenException('Invalid email or password');
```

**Should be:**
```typescript
// When credentials invalid
throw new UnauthorizedException('Invalid email or password');
```

**Additional:**
- Ensure same message for "email not found" and "wrong password" (security)
- Add `WWW-Authenticate` header in exception filter
- Update error code to `auth.invalid_credentials`

---

### Task 3: Update Exception Filter

**File:** `packages/api-standards/src/filters/problem-details.filter.ts` (or similar)

**Add WWW-Authenticate header for 401 responses:**
```typescript
if (status === 401) {
  response.setHeader(
    'WWW-Authenticate',
    'Bearer realm="URL Shortener API", error="invalid_token"'
  );
}
```

---

### Task 4: Update Swagger Documentation

**Files:**
- `apps/api/src/modules/auth/auth.controller.ts`

**Update decorators:**
```typescript
// Register endpoint
@ApiConflictResponse({
  description: 'Email already exists',
  type: ErrorResponse,
})

// Login endpoint
@ApiUnauthorizedResponse({
  description: 'Invalid email or password',
  type: ErrorResponse,
})
```

---

## 🔗 Related Issues

- [ ] Audit all other endpoints for correct status codes
- [ ] Ensure consistent error response format across API
- [ ] Add integration tests for error scenarios
- [ ] Update API documentation to reflect changes

---

## 📝 Notes

- This issue was discovered during Swagger integration testing (Phase 3)
- Current implementation works but doesn't follow HTTP standards
- Priority is medium - doesn't break functionality but affects API quality
- Should be fixed in a separate branch/PR after Swagger integration is complete

---

**Status:** Documented - Ready for Implementation
**Branch:** TBD
**Estimated Time:** 1-2 hours
