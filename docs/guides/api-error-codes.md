# API Error Codes Reference

> Comprehensive reference for all error codes used in the URL Shortener API

**Last Updated**: 2025-10-30  
**Error Format**: RFC 9457 (Problem Details)  
**Code Format**: Namespaced `{domain}.{category}.{specific_error}`

---

## Overview

All API errors follow a consistent format with namespaced error codes for scalability and clarity. Error codes are organized by domain (auth, validation, resource, etc.) to enable easy filtering and monitoring.

### Error Response Format

All errors follow RFC 9457 Problem Details format:

```json
{
  "type": "https://api.example.com/errors/auth/invalid_credentials",
  "title": "Invalid Credentials",
  "status": 401,
  "detail": "The email or password you entered is incorrect",
  "code": "auth.invalid_credentials",
  "instance": "/api/v1/auth/login",
  "requestId": "req_1234567890abcdef",
  "timestamp": "2025-10-30T12:00:00.000Z",
  "suggestions": [
    "Check your email and password",
    "Use \"Forgot Password\" if you can't remember"
  ]
}
```

---

## Authentication Errors (`auth.*`)

**Domain**: `auth`  
**Status Codes**: 401 (Unauthorized), 403 (Forbidden), 409 (Conflict)

### `auth.invalid_credentials`

- **HTTP Status**: `401 Unauthorized`
- **When**: Login attempt with incorrect email or password
- **Example**:
  ```json
  {
    "code": "auth.invalid_credentials",
    "title": "Invalid Credentials",
    "status": 401,
    "detail": "The email or password you entered is incorrect",
    "suggestions": [
      "Check your email and password",
      "Use \"Forgot Password\" if you can't remember"
    ]
  }
  ```
- **Solution**: Verify email and password are correct

### `auth.token_expired`

- **HTTP Status**: `401 Unauthorized`
- **When**: Access token has expired
- **Example**:
  ```json
  {
    "code": "auth.token_expired",
    "title": "Token Expired",
    "status": 401,
    "detail": "Your access token has expired",
    "suggestions": [
      "Refresh your access token",
      "Log in again"
    ]
  }
  ```
- **Solution**: Use refresh token endpoint to get new access token, or log in again

### `auth.token_invalid`

- **HTTP Status**: `401 Unauthorized`
- **When**: JWT token is malformed, tampered with, or invalid
- **Example**:
  ```json
  {
    "code": "auth.token_invalid",
    "title": "Invalid Token",
    "status": 401,
    "detail": "The access token is invalid or malformed",
    "suggestions": [
      "Check the token format",
      "Request a new token"
    ]
  }
  ```
- **Solution**: Request a new token via login or refresh endpoint

### `auth.unauthorized`

- **HTTP Status**: `401 Unauthorized`
- **When**: Request requires authentication but no token provided
- **Example**:
  ```json
  {
    "code": "auth.unauthorized",
    "title": "Unauthorized",
    "status": 401,
    "detail": "Authentication required to access this resource",
    "suggestions": [
      "Log in to continue",
      "Provide a valid access token"
    ]
  }
  ```
- **Solution**: Include `Authorization: Bearer <token>` header

### `auth.insufficient_permissions`

- **HTTP Status**: `403 Forbidden`
- **When**: Authenticated user lacks required permissions (e.g., tier restrictions)
- **Example**:
  ```json
  {
    "code": "auth.insufficient_permissions",
    "title": "Insufficient Permissions",
    "status": 403,
    "detail": "You do not have permission to perform this action",
    "suggestions": [
      "Contact your administrator for access"
    ]
  }
  ```
- **Solution**: Upgrade plan tier or contact administrator

### `auth.email_already_exists`

- **HTTP Status**: `409 Conflict`
- **When**: Registration attempt with email that already exists
- **Example**:
  ```json
  {
    "code": "auth.email_already_exists",
    "title": "Email Already Exists",
    "status": 409,
    "detail": "An account with this email address already exists",
    "suggestions": [
      "Try logging in instead",
      "Use password reset if you forgot your password"
    ]
  }
  ```
- **Solution**: Log in instead, or use password reset

---

## Rate Limiting Errors (`rate_limit.*`)

**Domain**: `rate_limit`  
**Status Code**: 429 (Too Many Requests)

### `rate_limit.exceeded`

- **HTTP Status**: `429 Too Many Requests`
- **When**: User exceeds rate limit for endpoint (e.g., 3 registrations/hour, 10 links/hour)
- **Headers**: 
  - `X-RateLimit-Limit`: Maximum requests allowed
  - `X-RateLimit-Remaining`: Remaining requests in window
  - `X-RateLimit-Reset`: Unix timestamp when limit resets
- **Example**:
  ```json
  {
    "code": "rate_limit.exceeded",
    "title": "Rate Limit Exceeded",
    "status": 429,
    "detail": "Too many requests, please slow down",
    "suggestions": [
      "Wait before making more requests",
      "Upgrade your plan for higher limits"
    ]
  }
  ```
- **Solution**: Wait until rate limit window expires, or upgrade plan

### `rate_limit.quota_exhausted`

- **HTTP Status**: `429 Too Many Requests`
- **When**: User exhausts monthly quota (e.g., 1000 links/month for FREE tier)
- **Example**:
  ```json
  {
    "code": "rate_limit.quota_exhausted",
    "title": "Quota Exhausted",
    "status": 429,
    "detail": "You have exhausted your monthly quota",
    "suggestions": [
      "Upgrade your plan",
      "Wait until quota resets"
    ]
  }
  ```
- **Solution**: Upgrade plan or wait for quota reset

---

## Validation Errors (`validation.*`)

**Domain**: `validation`  
**Status Code**: 400 (Bad Request)

### `validation.failed`

- **HTTP Status**: `400 Bad Request`
- **When**: General validation error (multiple fields invalid)
- **Example**:
  ```json
  {
    "code": "validation.failed",
    "title": "Validation Failed",
    "status": 400,
    "detail": "The request contains invalid data",
    "invalidParams": [
      {
        "name": "email",
        "reason": "must be a valid email address"
      },
      {
        "name": "password",
        "reason": "must be at least 8 characters"
      }
    ],
    "suggestions": [
      "Check the request body",
      "Review the API documentation"
    ]
  }
  ```
- **Solution**: Fix validation errors in `invalidParams` array

### `validation.invalid_url`

- **HTTP Status**: `400 Bad Request`
- **When**: URL format is invalid (missing protocol, malformed)
- **Example**:
  ```json
  {
    "code": "validation.invalid_url",
    "title": "Invalid URL",
    "status": 400,
    "detail": "The URL format is invalid",
    "suggestions": [
      "Ensure URL includes protocol (http:// or https://)",
      "Check for typos in the URL"
    ]
  }
  ```
- **Solution**: Include protocol (`http://` or `https://`) and verify URL format

### `validation.invalid_short_code`

- **HTTP Status**: `400 Bad Request`
- **When**: Custom short code format is invalid (e.g., contains invalid characters)
- **Example**:
  ```json
  {
    "code": "validation.invalid_short_code",
    "title": "Invalid Short Code",
    "status": 400,
    "detail": "The short code format is invalid",
    "suggestions": [
      "Use only alphanumeric characters",
      "Check the code length"
    ]
  }
  ```
- **Solution**: Use only alphanumeric characters (a-z, A-Z, 0-9)

### `validation.custom_alias_taken`

- **HTTP Status**: `400 Bad Request`
- **When**: Custom alias is already in use by another link
- **Example**:
  ```json
  {
    "code": "validation.custom_alias_taken",
    "title": "Alias Already Taken",
    "status": 400,
    "detail": "This custom alias is already in use",
    "suggestions": [
      "Choose a different alias",
      "Use auto-generated short code"
    ]
  }
  ```
- **Solution**: Choose a different alias or use auto-generated short code

### `validation.missing_field`

- **HTTP Status**: `400 Bad Request`
- **When**: Required field is missing from request
- **Example**:
  ```json
  {
    "code": "validation.missing_field",
    "title": "Missing Required Field",
    "status": 400,
    "detail": "A required field is missing from the request"
  }
  ```
- **Solution**: Include all required fields in request body

### `validation.invalid_format`

- **HTTP Status**: `400 Bad Request`
- **When**: Data format is invalid (e.g., invalid date format, invalid JSON)
- **Example**:
  ```json
  {
    "code": "validation.invalid_format",
    "title": "Invalid Format",
    "status": 400,
    "detail": "The provided data format is invalid"
  }
  ```
- **Solution**: Verify data format matches API specification

---

## Resource Errors (`resource.*`)

**Domain**: `resource`  
**Status Codes**: 404 (Not Found), 409 (Conflict)

### `resource.not_found`

- **HTTP Status**: `404 Not Found`
- **When**: General resource not found error
- **Example**:
  ```json
  {
    "code": "resource.not_found",
    "title": "Resource Not Found",
    "status": 404,
    "detail": "The requested resource was not found",
    "suggestions": [
      "Check the resource ID",
      "Verify the resource exists"
    ]
  }
  ```
- **Solution**: Verify resource ID is correct

### `resource.link_not_found`

- **HTTP Status**: `404 Not Found`
- **When**: Short link does not exist or has been deleted
- **Example**:
  ```json
  {
    "code": "resource.link_not_found",
    "title": "Link Not Found",
    "status": 404,
    "detail": "The short link was not found",
    "suggestions": [
      "Check the short code",
      "The link may have been deleted"
    ]
  }
  ```
- **Solution**: Verify short code is correct, link may have been deleted

### `resource.user_not_found`

- **HTTP Status**: `404 Not Found`
- **When**: User does not exist
- **Example**:
  ```json
  {
    "code": "resource.user_not_found",
    "title": "User Not Found",
    "status": 404,
    "detail": "The user was not found"
  }
  ```
- **Solution**: Verify user ID is correct

### `resource.collection_not_found`

- **HTTP Status**: `404 Not Found`
- **When**: Collection does not exist
- **Example**:
  ```json
  {
    "code": "resource.collection_not_found",
    "title": "Collection Not Found",
    "status": 404,
    "detail": "The collection was not found"
  }
  ```
- **Solution**: Verify collection ID is correct

### `resource.already_exists`

- **HTTP Status**: `409 Conflict`
- **When**: Attempting to create resource that already exists
- **Example**:
  ```json
  {
    "code": "resource.already_exists",
    "title": "Resource Already Exists",
    "status": 409,
    "detail": "A resource with this identifier already exists"
  }
  ```
- **Solution**: Use existing resource or choose different identifier

### `resource.conflict`

- **HTTP Status**: `409 Conflict`
- **When**: Request conflicts with current resource state
- **Example**:
  ```json
  {
    "code": "resource.conflict",
    "title": "Resource Conflict",
    "status": 409,
    "detail": "The request conflicts with the current state"
  }
  ```
- **Solution**: Resolve conflict and retry request

---

## Business Logic Errors (`business.*`)

**Domain**: `business`  
**Status Codes**: 403 (Forbidden), 410 (Gone), 422 (Unprocessable Entity)

### `business.link_expired`

- **HTTP Status**: `410 Gone`
- **When**: Short link has expired (past expiration date)
- **Example**:
  ```json
  {
    "code": "business.link_expired",
    "title": "Link Expired",
    "status": 410,
    "detail": "This short link has expired",
    "suggestions": [
      "Contact the link owner for a new link"
    ]
  }
  ```
- **Solution**: Contact link owner for new link

### `business.link_disabled`

- **HTTP Status**: `410 Gone`
- **When**: Short link has been disabled by owner
- **Example**:
  ```json
  {
    "code": "business.link_disabled",
    "title": "Link Disabled",
    "status": 410,
    "detail": "This short link has been disabled"
  }
  ```
- **Solution**: Contact link owner to re-enable link

### `business.ownership_required`

- **HTTP Status**: `403 Forbidden`
- **When**: User attempts to modify/delete resource they don't own
- **Example**:
  ```json
  {
    "code": "business.ownership_required",
    "title": "Ownership Required",
    "status": 403,
    "detail": "You do not own this resource",
    "suggestions": [
      "Only the owner can perform this action"
    ]
  }
  ```
- **Solution**: Only resource owner can perform this action

### `business.tier_limit_exceeded`

- **HTTP Status**: `403 Forbidden`
- **When**: User reaches plan limit (e.g., max links for tier)
- **Example**:
  ```json
  {
    "code": "business.tier_limit_exceeded",
    "title": "Tier Limit Exceeded",
    "status": 403,
    "detail": "You have reached your plan limit",
    "suggestions": [
      "Upgrade your plan",
      "Delete old links to free up space"
    ]
  }
  ```
- **Solution**: Upgrade plan or free up resources

### `business.feature_not_available`

- **HTTP Status**: `403 Forbidden`
- **When**: Feature not available on user's current plan
- **Example**:
  ```json
  {
    "code": "business.feature_not_available",
    "title": "Feature Not Available",
    "status": 403,
    "detail": "This feature is not available on your current plan",
    "suggestions": [
      "Upgrade to access this feature"
    ]
  }
  ```
- **Solution**: Upgrade plan to access feature

---

## System Errors (`system.*`)

**Domain**: `system`  
**Status Codes**: 500 (Internal Server Error), 503 (Service Unavailable)

### `system.internal_error`

- **HTTP Status**: `500 Internal Server Error`
- **When**: Unexpected internal server error
- **Example**:
  ```json
  {
    "code": "system.internal_error",
    "title": "Internal Server Error",
    "status": 500,
    "detail": "An unexpected error occurred",
    "suggestions": [
      "Try again later",
      "Contact support if problem persists"
    ]
  }
  ```
- **Solution**: Retry request, contact support if persists

### `system.database_error`

- **HTTP Status**: `500 Internal Server Error`
- **When**: Database operation fails
- **Example**:
  ```json
  {
    "code": "system.database_error",
    "title": "Database Error",
    "status": 500,
    "detail": "A database error occurred",
    "suggestions": [
      "Try again later"
    ]
  }
  ```
- **Solution**: Retry request

### `system.cache_error`

- **HTTP Status**: `500 Internal Server Error`
- **When**: Cache operation fails
- **Example**:
  ```json
  {
    "code": "system.cache_error",
    "title": "Cache Error",
    "status": 500,
    "detail": "A caching error occurred"
  }
  ```
- **Solution**: Retry request (caching is transparent to client)

### `system.service_unavailable`

- **HTTP Status**: `503 Service Unavailable`
- **When**: Service temporarily unavailable (maintenance, overload)
- **Example**:
  ```json
  {
    "code": "system.service_unavailable",
    "title": "Service Unavailable",
    "status": 503,
    "detail": "The service is temporarily unavailable",
    "suggestions": [
      "Try again in a few moments"
    ]
  }
  ```
- **Solution**: Retry after delay

---

## Idempotency Errors (`idempotency.*`)

**Domain**: `idempotency`  
**Status Code**: 409 (Conflict)

### `idempotency.key_reused`

- **HTTP Status**: `409 Conflict`
- **When**: Idempotency key has already been used with different request body
- **Example**:
  ```json
  {
    "code": "idempotency.key_reused",
    "title": "Idempotency Key Reused",
    "status": 409,
    "detail": "This idempotency key has already been used",
    "suggestions": [
      "Use a new idempotency key",
      "Check previous request result"
    ]
  }
  ```
- **Solution**: Use unique idempotency key for each request, or reuse same key with same request body

---

## Error Code Lookup

### By HTTP Status Code

- **400 Bad Request**: `validation.*` errors
- **401 Unauthorized**: `auth.invalid_credentials`, `auth.token_expired`, `auth.token_invalid`, `auth.unauthorized`
- **403 Forbidden**: `auth.insufficient_permissions`, `business.ownership_required`, `business.tier_limit_exceeded`, `business.feature_not_available`
- **404 Not Found**: `resource.not_found`, `resource.link_not_found`, `resource.user_not_found`, `resource.collection_not_found`
- **409 Conflict**: `auth.email_already_exists`, `resource.already_exists`, `resource.conflict`, `idempotency.key_reused`
- **410 Gone**: `business.link_expired`, `business.link_disabled`
- **429 Too Many Requests**: `rate_limit.exceeded`, `rate_limit.quota_exhausted`
- **500 Internal Server Error**: `system.internal_error`, `system.database_error`, `system.cache_error`
- **503 Service Unavailable**: `system.service_unavailable`

### By Domain

- **Authentication**: `auth.*` (6 codes)
- **Rate Limiting**: `rate_limit.*` (2 codes)
- **Validation**: `validation.*` (6 codes)
- **Resources**: `resource.*` (6 codes)
- **Business Logic**: `business.*` (5 codes)
- **System**: `system.*` (4 codes)
- **Idempotency**: `idempotency.*` (1 code)

**Total**: 30 error codes

---

## Error Handling Best Practices

### Client-Side Handling

1. **Check Error Code**: Use `code` field for programmatic handling
2. **Display User-Friendly Messages**: Use `detail` and `suggestions` for UI
3. **Log Request ID**: Include `requestId` in error reports for debugging
4. **Handle Retries**: Retry on 503, don't retry on 4xx errors
5. **Rate Limit Headers**: Check `X-RateLimit-*` headers for rate limit info

### Example Client Code

```typescript
try {
  const response = await fetch('/api/v1/links', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: JSON.stringify({ longUrl: 'https://example.com' })
  });

  if (!response.ok) {
    const error = await response.json();
    
    switch (error.code) {
      case 'rate_limit.exceeded':
        // Show rate limit message with reset time
        showRateLimitError(error);
        break;
      case 'validation.invalid_url':
        // Show field-specific validation error
        showValidationError(error.invalidParams);
        break;
      case 'auth.token_expired':
        // Refresh token automatically
        await refreshToken();
        break;
      default:
        // Show generic error
        showError(error.detail);
    }
  }
} catch (error) {
  // Network error or other exception
  showError('Network error. Please try again.');
}
```

---

## Related Documentation

- [API Documentation](./api-documentation.md) - Complete API reference
- [E2E Testing Guide](../testing/e2e-testing.md) - Testing error scenarios
- [RFC 9457 Problem Details](https://datatracker.ietf.org/doc/html/rfc9457) - Error format specification

---

**Last Updated**: 2025-10-30  
**Maintained By**: API Standards Package (`@xidoke/api-standards`)

