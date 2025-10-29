# API Documentation

Complete reference for the URL Shortener API v1.

## Overview

The URL Shortener API is a RESTful service built with NestJS that provides:
- URL shortening with custom aliases
- JWT-based authentication with refresh token rotation
- Role-based access control (FREE, PAID, ENTERPRISE tiers)
- Rate limiting per user tier
- Link analytics (PAID/ENTERPRISE only)
- High-performance redirection (<20ms p50 latency)

**Base URL:** `http://localhost:3000` (development)

**OpenAPI/Swagger:** Available at `/docs` in development mode only

## Authentication

The API uses **JWT (JSON Web Tokens)** for authentication with refresh token rotation for security.

### Authentication Flow

1. **Register** or **Login** to receive tokens
2. **Store** both access token (short-lived) and refresh token (long-lived)
3. **Use access token** in `Authorization: Bearer <token>` header for protected endpoints
4. **Refresh access token** when it expires using the refresh token
5. **Logout** to revoke refresh token(s)

### Token Lifecycle

- **Access Token:** Short-lived (15 minutes), used for API requests
- **Refresh Token:** Long-lived (7 days), used to obtain new access tokens
- **Token Rotation:** Each refresh invalidates the old refresh token and issues a new one
- **Reuse Detection:** If a revoked token is reused, all user sessions are revoked (security feature)

### Protected Endpoints

All endpoints except the following require authentication:
- `POST /auth/register` - Public
- `POST /auth/login` - Public
- `POST /auth/refresh` - Public (but requires refresh token)
- `GET /:shortCode` - Public (redirect endpoint)
- `GET /health/*` - Public (health checks)

## Endpoints

### Authentication

#### POST /auth/register

Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecureP@ssw0rd",
  "name": "John Doe"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "1234567890123456789",
      "email": "user@example.com",
      "name": "John Doe",
      "tier": "FREE",
      "createdAt": "2025-10-29T10:30:00.000Z",
      "updatedAt": "2025-10-29T10:30:00.000Z"
    },
    "tokens": {
      "accessToken": "eyJhbGci...",
      "refreshToken": "eyJhbGci...",
      "expiresIn": 900
    }
  },
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z"
  }
}
```

**Validation Rules:**
- `email`: Valid email format, unique, 5-255 characters
- `password`: 8-100 characters, must include uppercase, lowercase, number, and special character
- `name`: 2-100 characters

**Rate Limit:** 3 requests per hour per IP

#### POST /auth/login

Authenticate with email and password.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecureP@ssw0rd"
}
```

**Response (200 OK):** Same as register

**Rate Limit:** 5 requests per 15 minutes per IP

#### POST /auth/refresh

Refresh access token using refresh token.

**Request:**
```json
{
  "refreshToken": "eyJhbGci..."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGci...",
    "refreshToken": "eyJhbGci...",
    "expiresIn": 900
  },
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z"
  }
}
```

**Security Notes:**
- Old refresh token is invalidated
- If revoked token is reused, all user sessions are revoked

**Rate Limit:** 10 requests per 15 minutes

#### POST /auth/logout

Logout from current session (revoke refresh token).

**Authentication:** Required (Bearer token)

**Request:**
```json
{
  "refreshToken": "eyJhbGci..."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": null,
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z"
  }
}
```

#### POST /auth/logout-all

Logout from all sessions (revoke all refresh tokens).

**Authentication:** Required (Bearer token)

**Response (200 OK):**
```json
{
  "success": true,
  "data": null,
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z"
  }
}
```

### Links

All link endpoints require authentication.

#### POST /api/v1/links

Create a new short link.

**Authentication:** Required (Bearer token)

**Request:**
```json
{
  "longUrl": "https://www.example.com/very/long/url/path?query=param",
  "customAlias": "my-link",
  "title": "My Important Link",
  "description": "This link points to our product documentation",
  "expiresAt": "2025-12-31T23:59:59Z"
}
```

**Fields:**
- `longUrl` (required): Valid HTTP/HTTPS URL, max 2048 characters
- `customAlias` (optional): Alphanumeric with `-` and `_`, 6-10 characters. Auto-generated if not provided.
- `title` (optional): Max 200 characters
- `description` (optional): Max 1000 characters
- `expiresAt` (optional): ISO 8601 date-time format

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "1234567890123456789",
    "shortCode": "my-link",
    "shortUrl": "http://localhost:3000/my-link",
    "longUrl": "https://www.example.com/very/long/url/path?query=param",
    "title": "My Important Link",
    "description": "This link points to our product documentation",
    "status": "ACTIVE",
    "clickCount": 0,
    "userId": "1234567890123456789",
    "expiresAt": "2025-12-31T23:59:59.000Z",
    "createdAt": "2025-10-29T10:30:00.000Z",
    "updatedAt": "2025-10-29T10:30:00.000Z"
  },
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z"
  }
}
```

**Errors:**
- `400 Bad Request`: Invalid URL format, custom alias validation failed
- `409 Conflict`: Custom alias already taken

#### GET /api/v1/links

List all links for current user with pagination.

**Authentication:** Required (Bearer token)

**Query Parameters:**
- `page` (optional): Page number, starts from 1 (default: 1)
- `pageSize` (optional): Items per page, 1-100 (default: 10)

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "1234567890123456789",
      "shortCode": "my-link",
      "shortUrl": "http://localhost:3000/my-link",
      "longUrl": "https://www.example.com/...",
      "title": "My Important Link",
      "description": "Description text",
      "status": "ACTIVE",
      "clickCount": 42,
      "expiresAt": null,
      "createdAt": "2025-10-29T10:30:00.000Z",
      "updatedAt": "2025-10-29T10:30:00.000Z"
    }
  ],
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z",
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 42,
      "totalPages": 5,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

#### GET /api/v1/links/:id

Get a specific link by ID.

**Authentication:** Required (Bearer token)

**Path Parameters:**
- `id`: Link ID (BigInt as string)

**Response (200 OK):** Single link object (same structure as create response)

**Errors:**
- `404 Not Found`: Link not found or user does not own this link

#### GET /api/v1/links/:id/stats

Get link analytics (PAID/ENTERPRISE only).

**Authentication:** Required (Bearer token)

**Tier Requirement:** PAID or ENTERPRISE

**Path Parameters:**
- `id`: Link ID (BigInt as string)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "linkId": "1234567890123456789",
    "totalClicks": 1543,
    "uniqueClicks": 987,
    "clicksByDate": [
      {
        "date": "2025-10-29",
        "clicks": 42
      }
    ]
  },
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z"
  }
}
```

**Errors:**
- `403 Forbidden`: User tier (FREE) does not have access to analytics
- `404 Not Found`: Link not found or user does not own this link

#### PUT /api/v1/links/:id

Update link metadata.

**Authentication:** Required (Bearer token)

**Path Parameters:**
- `id`: Link ID (BigInt as string)

**Request:** All fields optional
```json
{
  "title": "Updated Link Title",
  "description": "Updated description",
  "status": "DISABLED",
  "expiresAt": "2025-12-31T23:59:59Z"
}
```

**Fields:**
- `title` (optional): Max 200 characters
- `description` (optional): Max 1000 characters
- `status` (optional): "ACTIVE" or "DISABLED"
- `expiresAt` (optional): ISO 8601 date-time format

**Note:** Short code and long URL cannot be changed after creation.

**Response (200 OK):** Updated link object

**Errors:**
- `404 Not Found`: Link not found or user does not own this link

#### DELETE /api/v1/links/:id

Delete a link (soft delete).

**Authentication:** Required (Bearer token)

**Path Parameters:**
- `id`: Link ID (BigInt as string)

**Response (200 OK):**
```json
{
  "success": true,
  "data": null,
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z"
  }
}
```

**Note:** This is a soft delete. The link and its analytics are preserved but the short URL will no longer redirect.

**Errors:**
- `404 Not Found`: Link not found or user does not own this link

### Users

#### GET /api/v1/users/me

Get current user profile.

**Authentication:** Required (Bearer token)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "1234567890123456789",
    "email": "user@example.com",
    "name": "John Doe",
    "tier": "FREE",
    "createdAt": "2025-10-29T10:30:00.000Z",
    "updatedAt": "2025-10-29T10:30:00.000Z"
  },
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z"
  }
}
```

### Redirect

#### GET /:shortCode

Redirect to original long URL (public endpoint).

**Authentication:** Not required

**Path Parameters:**
- `shortCode`: The short code (6-10 alphanumeric characters)

**Response (302 Found):**
- Header: `Location: <long URL>`
- Body: Empty (browser follows redirect automatically)

**Errors:**
- `404 Not Found`: Short code not found, link expired, or link is disabled

**Performance:** This endpoint is optimized for <20ms p50 latency using multi-tier caching.

**Tracking:** Clicks are tracked asynchronously (fire-and-forget) with IP, user agent, and referrer data.

## Error Handling

All errors follow RFC 9457 Problem Details format.

**Error Response Structure:**
```json
{
  "type": "https://api.xidoke.com/errors/auth/invalid-credentials",
  "title": "Invalid Credentials",
  "status": 401,
  "code": "INVALID_CREDENTIALS",
  "detail": "The email or password you entered is incorrect.",
  "request_id": "req_abc123",
  "suggestions": [
    "Check your email and password",
    "Use the 'Forgot Password' link if needed"
  ]
}
```

**Common HTTP Status Codes:**

| Status | Meaning | When Used |
|--------|---------|-----------|
| 200 OK | Success | Successful GET, PUT, POST (non-creation) |
| 201 Created | Resource created | Successful POST (resource creation) |
| 400 Bad Request | Syntax error | Invalid request format, validation failed |
| 401 Unauthorized | Authentication failed | Missing/invalid token, wrong password |
| 403 Forbidden | Authorization failed | Valid token but insufficient permissions |
| 404 Not Found | Resource not found | Link/user doesn't exist |
| 409 Conflict | Resource conflict | Duplicate email, custom alias taken |
| 422 Unprocessable Entity | Business logic error | Valid syntax but business rules violated |
| 429 Too Many Requests | Rate limit exceeded | Too many requests in time window |
| 500 Internal Server Error | Server error | Unexpected server-side error |

See [HTTP Status Codes Guide](./http-status-codes-guide.md) for comprehensive reference.

## Rate Limiting

Rate limits are applied per IP address (public endpoints) or per user (authenticated endpoints).

**Default Limits:**

| Endpoint | Limit | Window |
|----------|-------|--------|
| POST /auth/register | 3 | 1 hour |
| POST /auth/login | 5 | 15 minutes |
| POST /auth/refresh | 10 | 15 minutes |

**Tier-based Limits:**

| Tier | Links Created | API Requests | Analytics Access |
|------|---------------|--------------|------------------|
| FREE | 10/day | 100/hour | ❌ No |
| PAID | 1000/day | 10,000/hour | ✅ Yes |
| ENTERPRISE | Unlimited | 100,000/hour | ✅ Yes |

**Rate Limit Headers:**

When rate limited, response includes:
```http
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1635955200
```

## Testing with cURL

### Register and Login

```bash
# Register new user
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#",
    "name": "Test User"
  }'

# Extract access token (using jq)
ACCESS_TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "Test123!@#"}' \
  | jq -r '.data.tokens.accessToken')
```

### Create and Use Link

```bash
# Create short link
curl -X POST http://localhost:3000/api/v1/links \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "longUrl": "https://www.example.com/very/long/url",
    "customAlias": "test-link",
    "title": "Test Link"
  }'

# Test redirect (no auth needed)
curl -I http://localhost:3000/test-link

# List your links
curl http://localhost:3000/api/v1/links?page=1&pageSize=10 \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Get User Profile

```bash
curl http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

## Best Practices

### Security

1. **Never expose access tokens** in URLs, logs, or client-side storage
2. **Store refresh tokens securely** (HttpOnly cookies in production)
3. **Implement HTTPS** in production (required for security)
4. **Rotate tokens regularly** using the refresh endpoint
5. **Use logout-all** if you suspect account compromise

### Performance

1. **Cache responses** when appropriate (link metadata rarely changes)
2. **Use pagination** for large result sets
3. **Avoid polling** - use reasonable intervals if needed
4. **Batch operations** when creating multiple links (future feature)

### Error Handling

1. **Check HTTP status codes** before parsing response
2. **Read error details** from RFC 9457 format
3. **Handle rate limits** with exponential backoff
4. **Log request_id** for troubleshooting

### API Versioning

The API is versioned via URL path (`/api/v1/`). Breaking changes will result in a new version (`/api/v2/`), with v1 maintained for backwards compatibility.

## Support

- **Swagger UI:** http://localhost:3000/docs (development only)
- **Issues:** Report bugs and feature requests on GitHub
- **Documentation:** See `docs/` directory for comprehensive guides

## Related Documentation

- [HTTP Status Codes Guide](./http-status-codes-guide.md) - Comprehensive status code reference
- [Architecture Overview](../architecture/tech-stack.md) - System architecture and scaling strategy
- [Quick Start Guide](./quick-start.md) - Setup and getting started
