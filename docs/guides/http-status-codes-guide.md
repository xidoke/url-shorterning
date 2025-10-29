# HTTP Status Codes Guide - URL Shortener API

> **Last Updated:** 2025-10-29
> **Based on:** REST API Best Practices 2024-2025, RFC 9457 (Problem Details for HTTP APIs)
> **Standards:** RFC 7231 (HTTP/1.1), RFC 9110 (HTTP Semantics)

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Success Codes (2xx)](#success-codes-2xx)
3. [Client Error Codes (4xx)](#client-error-codes-4xx)
4. [Server Error Codes (5xx)](#server-error-codes-5xx)
5. [Endpoint-Specific Status Codes](#endpoint-specific-status-codes)
6. [Authentication vs Authorization](#authentication-vs-authorization)
7. [RFC 9457 Problem Details](#rfc-9457-problem-details)

---

## Overview

### Core Principles

1. **Use semantic status codes:** Choose codes that accurately describe the result
2. **Be consistent:** Same scenarios should always return the same status code
3. **Never hide errors in 200 OK:** Use proper 4xx/5xx codes for failures
4. **Follow RFC 9457:** Return structured error responses for all failures
5. **Include helpful messages:** Status code + detailed error message

### Status Code Categories

| Range | Category | Meaning |
|-------|----------|---------|
| **2xx** | Success | Request succeeded as expected |
| **4xx** | Client Error | Problem with the request (client's fault) |
| **5xx** | Server Error | Server failed to fulfill valid request (server's fault) |

---

## Success Codes (2xx)

### 200 OK
**Usage:** General success for read operations and updates

**When to use:**
- ✅ GET requests that return data
- ✅ PUT requests that update resources
- ✅ POST requests that don't create resources (e.g., login, token refresh)

**When NOT to use:**
- ❌ Resource creation (use 201)
- ❌ Successful deletion with no content (use 204)

**Example:**
```http
GET /api/v1/links/123
200 OK
Content-Type: application/json

{
  "success": true,
  "data": { "id": "123", "shortCode": "abc", ... }
}
```

---

### 201 Created
**Usage:** Resource successfully created

**When to use:**
- ✅ POST requests that create new resources
- ✅ User registration
- ✅ Link creation

**Requirements:**
- **MUST** include `Location` header with new resource URI (optional but recommended)
- **SHOULD** return the created resource in response body

**Example:**
```http
POST /api/v1/links
201 Created
Location: /api/v1/links/123
Content-Type: application/json

{
  "success": true,
  "data": { "id": "123", "shortCode": "abc", ... }
}
```

---

### 204 No Content
**Usage:** Success with no response body

**When to use:**
- ✅ DELETE requests (resource deleted successfully)
- ✅ PUT/PATCH when no data needs to be returned
- ✅ Successful actions with no meaningful response

**Requirements:**
- **MUST NOT** include response body
- **MAY** include headers for metadata

**Example:**
```http
DELETE /api/v1/links/123
204 No Content
```

---

## Client Error Codes (4xx)

### 400 Bad Request
**Usage:** Malformed request or invalid syntax

**When to use:**
- ✅ Invalid JSON syntax
- ✅ Missing required fields
- ✅ Type mismatches (string instead of number)
- ✅ Invalid parameter format

**When NOT to use:**
- ❌ Business logic validation errors (use 422)
- ❌ Authentication issues (use 401)
- ❌ Authorization issues (use 403)

**Example:**
```http
POST /api/v1/links
400 Bad Request

{
  "type": "https://api.xidoke.com/errors/validation/invalid-request",
  "title": "Invalid Request",
  "status": 400,
  "code": "validation.invalid_request",
  "detail": "Missing required field: longUrl",
  "instance": "/api/v1/links",
  "request_id": "req_abc123",
  "timestamp": "2025-10-29T10:30:00Z"
}
```

---

### 401 Unauthorized
**Usage:** Authentication required or failed

**When to use:**
- ✅ No authentication credentials provided
- ✅ Invalid JWT token
- ✅ Expired JWT token
- ✅ Malformed authentication header
- ✅ Invalid email/password on login

**Requirements:**
- **MUST** include `WWW-Authenticate` header (per RFC 7235)
- Header format: `WWW-Authenticate: Bearer realm="API", error="invalid_token"`

**Key Point:** 401 means "Who are you?" - User needs to prove their identity

**Example:**
```http
GET /api/v1/links
401 Unauthorized
WWW-Authenticate: Bearer realm="URL Shortener API", error="invalid_token", error_description="Token expired"

{
  "type": "https://api.xidoke.com/errors/auth/token-expired",
  "title": "Token Expired",
  "status": 401,
  "code": "auth.token_expired",
  "detail": "Your access token has expired. Please refresh your token.",
  "suggestions": ["Use POST /auth/refresh to get a new token"],
  "request_id": "req_xyz789"
}
```

---

### 403 Forbidden
**Usage:** Authenticated but not authorized

**When to use:**
- ✅ User authenticated but lacks permissions
- ✅ Trying to access another user's resource
- ✅ Feature not available for user's tier (FREE vs PAID)
- ✅ Refresh token reuse detected (security violation)
- ✅ Account suspended/disabled

**Key Point:** 403 means "I know who you are, but you can't do that"

**401 vs 403 Decision Tree:**
```
Does request have valid credentials?
├─ NO → 401 Unauthorized
└─ YES → Is user allowed to perform this action?
    ├─ NO → 403 Forbidden
    └─ YES → Proceed
```

**Example:**
```http
PUT /api/v1/links/999
403 Forbidden

{
  "type": "https://api.xidoke.com/errors/auth/ownership-required",
  "title": "Ownership Required",
  "status": 403,
  "code": "auth.ownership_required",
  "detail": "You do not own link ID 999",
  "suggestions": [
    "Only the link owner can update this resource",
    "Contact the owner to request changes"
  ],
  "request_id": "req_def456"
}
```

---

### 404 Not Found
**Usage:** Resource does not exist

**When to use:**
- ✅ Resource ID not found in database
- ✅ Short code doesn't exist
- ✅ User not found
- ✅ Invalid URL path (route doesn't exist)

**When NOT to use:**
- ❌ User not authorized to see resource (use 403, not 404 to avoid info leak)

**Security Note:** Be careful with 404 vs 403 - returning 404 for unauthorized resources can leak information about existence

**Example:**
```http
GET /api/v1/links/nonexistent
404 Not Found

{
  "type": "https://api.xidoke.com/errors/links/not-found",
  "title": "Link Not Found",
  "status": 404,
  "code": "links.not_found",
  "detail": "No link found with ID 'nonexistent'",
  "suggestions": ["Check the link ID", "The link may have been deleted"],
  "request_id": "req_ghi789"
}
```

---

### 409 Conflict
**Usage:** Request conflicts with current resource state

**When to use:**
- ✅ Duplicate unique constraint (email, custom alias)
- ✅ Optimistic locking conflict (version mismatch)
- ✅ Resource already exists

**Example:**
```http
POST /api/v1/links
409 Conflict

{
  "type": "https://api.xidoke.com/errors/links/alias-exists",
  "title": "Alias Already Exists",
  "status": 409,
  "code": "links.alias_exists",
  "detail": "Custom alias 'my-link' is already in use",
  "suggestions": [
    "Try a different alias",
    "Leave customAlias empty to auto-generate"
  ],
  "request_id": "req_jkl012"
}
```

---

### 422 Unprocessable Entity
**Usage:** Syntactically correct but semantically invalid

**When to use:**
- ✅ Business logic validation failures
- ✅ Invalid URL format (valid syntax but can't be processed)
- ✅ Password doesn't meet strength requirements
- ✅ Date in the past when future date required
- ✅ Value out of acceptable range

**400 vs 422 Decision:**
- **400:** JSON syntax error, type mismatch, missing required field
- **422:** Valid JSON/types but business rules violated

**Example:**
```http
POST /api/v1/auth/register
422 Unprocessable Entity

{
  "type": "https://api.xidoke.com/errors/validation/weak-password",
  "title": "Weak Password",
  "status": 422,
  "code": "validation.weak_password",
  "detail": "Password does not meet security requirements",
  "suggestions": [
    "Use at least 8 characters",
    "Include uppercase and lowercase letters",
    "Include at least one number",
    "Include at least one special character"
  ],
  "request_id": "req_mno345"
}
```

---

### 429 Too Many Requests
**Usage:** Rate limit exceeded

**When to use:**
- ✅ IP-based rate limit hit
- ✅ User-based rate limit hit
- ✅ Tier-based limit exceeded

**Requirements:**
- **MUST** include `X-RateLimit-*` headers
- **SHOULD** include `Retry-After` header (seconds until reset)

**Headers:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 2025-10-29T11:00:00Z
Retry-After: 3600
```

**Example:**
```http
POST /api/v1/auth/register
429 Too Many Requests
X-RateLimit-Limit: 3
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 2025-10-29T11:00:00Z
Retry-After: 3600

{
  "type": "https://api.xidoke.com/errors/rate-limit/exceeded",
  "title": "Rate Limit Exceeded",
  "status": 429,
  "code": "rate_limit.exceeded",
  "detail": "You have exceeded the rate limit of 3 registrations per hour",
  "suggestions": ["Please try again after 1 hour"],
  "request_id": "req_pqr678"
}
```

---

## Server Error Codes (5xx)

### 500 Internal Server Error
**Usage:** Unexpected server error

**When to use:**
- ✅ Unhandled exceptions
- ✅ Database connection failures
- ✅ Third-party service errors
- ✅ Any unexpected server-side error

**Important:** Never expose internal details (stack traces, DB queries) in production

**Example:**
```http
GET /api/v1/links
500 Internal Server Error

{
  "type": "https://api.xidoke.com/errors/server/internal-error",
  "title": "Internal Server Error",
  "status": 500,
  "code": "server.internal_error",
  "detail": "An unexpected error occurred. Our team has been notified.",
  "request_id": "req_stu901",
  "timestamp": "2025-10-29T10:30:00Z"
}
```

---

### 503 Service Unavailable
**Usage:** Service temporarily unavailable

**When to use:**
- ✅ Scheduled maintenance
- ✅ Server overloaded
- ✅ Database temporarily down
- ✅ Deploying new version

**Requirements:**
- **SHOULD** include `Retry-After` header

**Example:**
```http
GET /api/v1/links
503 Service Unavailable
Retry-After: 300

{
  "type": "https://api.xidoke.com/errors/server/maintenance",
  "title": "Service Unavailable",
  "status": 503,
  "code": "server.maintenance",
  "detail": "The service is temporarily unavailable for scheduled maintenance",
  "suggestions": ["Please try again in 5 minutes"],
  "request_id": "req_vwx234"
}
```

---

## Endpoint-Specific Status Codes

### Authentication Endpoints

#### POST /auth/register

| Status | Scenario | Notes |
|--------|----------|-------|
| **201** | User created successfully | Include user + tokens in response |
| **400** | Invalid request syntax | Missing fields, type errors |
| **409** | Email already exists | Use 409, not 403 or 422 |
| **422** | Weak password | Business logic validation |
| **429** | Rate limit (3/hour per IP) | Include Retry-After header |
| **500** | Server error | Database failure, etc. |

#### POST /auth/login

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | Login successful | Return user + tokens |
| **400** | Invalid request syntax | Missing email/password |
| **401** | Invalid credentials | Wrong email or password |
| **429** | Rate limit (5/15min per IP) | Prevent brute force |
| **500** | Server error | - |

**Important:** Always return 401 for invalid credentials, never distinguish between "email not found" vs "wrong password" (security best practice to prevent user enumeration)

#### POST /auth/refresh

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | Token refreshed | Return new access + refresh tokens |
| **400** | Missing refresh token | - |
| **401** | Invalid/expired refresh token | - |
| **403** | Token reuse detected | Security violation, revoke all sessions |
| **429** | Rate limit (10/15min) | - |
| **500** | Server error | - |

#### POST /auth/logout

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | Logout successful | Return null data |
| **204** | Alternative (no content) | Both are acceptable |
| **401** | No/invalid JWT token | Requires authentication |
| **500** | Server error | - |

#### POST /auth/logout-all

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | All sessions revoked | Return null data |
| **204** | Alternative (no content) | Both are acceptable |
| **401** | No/invalid JWT token | - |
| **500** | Server error | - |

---

### Link Management Endpoints

#### POST /api/v1/links (Create Link)

| Status | Scenario | Notes |
|--------|----------|-------|
| **201** | Link created | Include Location header |
| **400** | Invalid request syntax | - |
| **401** | Not authenticated | - |
| **403** | Insufficient permissions | No create permission |
| **409** | Custom alias exists | Duplicate constraint |
| **422** | Invalid URL format | Business validation |
| **429** | Rate limit exceeded | Tier-based limits |
| **500** | Server error | - |

#### GET /api/v1/links (List Links)

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | Success (even if empty) | Return empty array if no links |
| **400** | Invalid pagination params | page < 1, invalid pageSize |
| **401** | Not authenticated | - |
| **500** | Server error | - |

#### GET /api/v1/links/:id (Get Single Link)

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | Link found and user owns it | - |
| **400** | Invalid ID format | - |
| **401** | Not authenticated | - |
| **403** | User doesn't own link | Ownership check failed |
| **404** | Link not found | ID doesn't exist |
| **500** | Server error | - |

**Security Note:** Use 403 (not 404) when link exists but user doesn't own it to avoid information leakage in some contexts. However, for public resources, 404 is acceptable.

#### PUT /api/v1/links/:id (Update Link)

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | Link updated | Return updated resource |
| **400** | Invalid request syntax | - |
| **401** | Not authenticated | - |
| **403** | User doesn't own link | - |
| **404** | Link not found | - |
| **422** | Invalid field values | Business validation |
| **500** | Server error | - |

#### DELETE /api/v1/links/:id (Delete Link)

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | Link deleted (soft) | Return success message |
| **204** | Alternative (no content) | Preferred for DELETE |
| **401** | Not authenticated | - |
| **403** | User doesn't own link | - |
| **404** | Link not found | - |
| **500** | Server error | - |

#### GET /api/v1/links/:id/stats (Get Analytics)

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | Stats retrieved | - |
| **401** | Not authenticated | - |
| **403** | Not PAID/ENTERPRISE tier | Feature restriction |
| **404** | Link not found | - |
| **500** | Server error | - |

---

### Redirect Endpoint

#### GET /:shortCode (Redirect)

| Status | Scenario | Notes |
|--------|----------|-------|
| **302** | Temporary redirect | Standard for URL shorteners |
| **301** | Permanent redirect | Alternative (less flexible) |
| **404** | Short code not found | Or link expired/disabled |
| **410** | Gone | Link explicitly deleted (optional) |
| **500** | Server error | Critical: must be fast |

**Performance Note:** This is the critical path (<20ms p50 target). Minimize logic, use caching aggressively.

**302 vs 301:**
- **302 (Temporary):** Browsers may not cache, better for tracking
- **301 (Permanent):** Browsers cache aggressively, faster but less flexible

**Recommendation:** Use 302 for better analytics and flexibility

---

### User Endpoints

#### GET /api/v1/users/me (Get Current User)

| Status | Scenario | Notes |
|--------|----------|-------|
| **200** | User found | - |
| **401** | Not authenticated | - |
| **500** | Server error | - |

---

## Authentication vs Authorization

### Quick Reference

```
┌─────────────────────────────────────────────────────────┐
│                  Status Code Decision Tree              │
└─────────────────────────────────────────────────────────┘

Request received
    │
    ├─ Is request syntactically valid?
    │   ├─ NO → 400 Bad Request
    │   └─ YES ↓
    │
    ├─ Are credentials provided?
    │   ├─ NO → 401 Unauthorized (WWW-Authenticate header)
    │   └─ YES ↓
    │
    ├─ Are credentials valid?
    │   ├─ NO → 401 Unauthorized
    │   └─ YES ↓
    │
    ├─ Is user authorized for this action?
    │   ├─ NO → 403 Forbidden
    │   └─ YES ↓
    │
    ├─ Does resource exist?
    │   ├─ NO → 404 Not Found
    │   └─ YES ↓
    │
    ├─ Is request semantically valid?
    │   ├─ NO → 422 Unprocessable Entity
    │   └─ YES ↓
    │
    ├─ Is rate limit OK?
    │   ├─ NO → 429 Too Many Requests
    │   └─ YES ↓
    │
    └─ Process request
        ├─ Success → 200/201/204
        └─ Server error → 500/503
```

### Common Scenarios

| Scenario | Status | Reasoning |
|----------|--------|-----------|
| Missing Authorization header | **401** | No credentials provided |
| Malformed JWT token | **401** | Invalid credentials |
| Expired JWT token | **401** | Credentials no longer valid |
| Valid token, wrong user tier | **403** | Authenticated but not authorized |
| Valid token, accessing other user's link | **403** | Authenticated but not authorized |
| Token reuse detected | **403** | Security violation |
| Email already registered | **409** | Duplicate resource |
| Custom alias taken | **409** | Duplicate constraint |
| Password too weak | **422** | Business rule violation |
| Invalid URL format | **422** | Semantic validation error |
| Short code not found | **404** | Resource doesn't exist |
| Too many login attempts | **429** | Rate limit protection |

---

## RFC 9457 Problem Details

### Overview

All error responses (4xx, 5xx) MUST follow RFC 9457 "Problem Details for HTTP APIs" format.

### Required Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | URI | Yes | URI identifying the problem type |
| `title` | string | Yes | Short, human-readable summary |
| `status` | integer | Yes | HTTP status code (must match response) |
| `detail` | string | Yes | Human-readable explanation |

### Optional Fields (Recommended)

| Field | Type | Description |
|-------|------|-------------|
| `instance` | URI | URI identifying the specific occurrence |
| `code` | string | Application-specific error code (namespaced) |
| `request_id` | string | Unique request identifier for debugging |
| `timestamp` | string | ISO 8601 timestamp |
| `suggestions` | array | Actionable suggestions for fixing the error |
| `docs_url` | URI | Link to documentation about this error |

### Media Type

- **Content-Type:** `application/problem+json` (preferred) or `application/json`

### Example Error Response

```json
{
  "type": "https://api.xidoke.com/errors/validation/invalid-url",
  "title": "Invalid URL",
  "status": 422,
  "detail": "The provided URL 'htp://example.com' is not a valid HTTP/HTTPS URL",
  "instance": "/api/v1/links",
  "code": "validation.invalid_url",
  "request_id": "req_abc123xyz",
  "timestamp": "2025-10-29T10:30:00.000Z",
  "suggestions": [
    "Ensure URL starts with http:// or https://",
    "Check for typos in the URL scheme"
  ],
  "docs_url": "https://docs.xidoke.com/errors/validation-invalid-url"
}
```

### Error Code Namespacing

Use dot notation for error codes:

```
<category>.<specific_error>

Examples:
- auth.invalid_credentials
- auth.token_expired
- auth.token_reuse
- validation.invalid_url
- validation.weak_password
- links.not_found
- links.alias_exists
- rate_limit.exceeded
- server.internal_error
```

### Type URI Pattern

```
https://api.xidoke.com/errors/<category>/<error-name>

Examples:
- https://api.xidoke.com/errors/auth/invalid-credentials
- https://api.xidoke.com/errors/validation/weak-password
- https://api.xidoke.com/errors/links/not-found
```

---

## Best Practices Summary

### ✅ DO

1. **Use semantic status codes** - Choose the most accurate code
2. **Be consistent** - Same scenarios = same status codes
3. **Include helpful error messages** - Explain what went wrong and how to fix it
4. **Follow RFC 9457** - Use Problem Details format for all errors
5. **Include request_id** - Essential for debugging
6. **Add suggestions** - Help users fix the problem
7. **Use 401 for authentication** - Missing, invalid, or expired credentials
8. **Use 403 for authorization** - Authenticated but not allowed
9. **Use 422 for business logic** - Semantic validation errors
10. **Include rate limit headers** - Help clients respect limits
11. **Use 201 for creation** - With Location header when possible
12. **Use 204 for deletion** - No content needed in response

### ❌ DON'T

1. **Don't hide errors in 200 OK** - Use proper error codes
2. **Don't expose internal details** - No stack traces in production
3. **Don't distinguish between "user not found" and "wrong password"** - Use generic 401 to prevent enumeration
4. **Don't use 404 for authorization** - Use 403 to avoid information leakage
5. **Don't use 500 for validation** - Use 400/422
6. **Don't skip WWW-Authenticate header** - Required for 401 responses
7. **Don't forget Retry-After** - Helpful for 429 and 503
8. **Don't use generic error messages** - Be specific and helpful
9. **Don't mix status code semantics** - Be consistent across API
10. **Don't ignore HTTP standards** - Follow RFCs

---

## References

- **RFC 9110:** HTTP Semantics - https://www.rfc-editor.org/rfc/rfc9110.html
- **RFC 9457:** Problem Details for HTTP APIs - https://www.rfc-editor.org/rfc/rfc9457.html
- **RFC 7235:** HTTP Authentication - https://www.rfc-editor.org/rfc/rfc7235.html
- **REST API Tutorial:** HTTP Status Codes - https://restfulapi.net/http-status-codes/
- **Mozilla MDN:** HTTP Status Codes - https://developer.mozilla.org/en-US/docs/Web/HTTP/Status

---

**Document Version:** 1.0
**Next Review:** When adding new endpoints or error types
