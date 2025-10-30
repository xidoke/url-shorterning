# E2E Testing Guidelines

> End-to-end testing strategy for API endpoints and user flows

**Last Updated**: 2025-10-30
**Current E2E Tests**: 6 test suites (users, auth, links, redirect, app, integration)
**Coverage Target**: 60%+ for controllers via E2E tests

---

## Overview

E2E (End-to-End) tests verify complete user flows from HTTP request to database and back. They test:
- Full request → response cycle
- Database integration (real PostgreSQL)
- Authentication and authorization
- API contracts (request/response formats)
- Error handling (404, 401, 403, 422, 500)

**Characteristics**:
- **Slower** (~100-500ms per test) than unit tests
- **Real dependencies** (database, Redis)
- **High confidence** (tests actual user experience)
- **Integration validation** (all layers working together)

---

## What to E2E Test

### ✅ DO E2E Test

**1. Authentication Flows**
```typescript
// Complete auth flow: register → login → refresh → logout
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
```

**2. Authorization Policies**
```typescript
// Tier-based access control
GET /api/v1/links/:id/stats  // PAID+ only
GET /api/v1/collections       // PAID+ only
GET /api/v1/teams             // ENTERPRISE only
```

**3. Critical User Paths**
```typescript
// Link creation → redirect flow
POST /api/v1/links            // Create link
GET /:shortCode               // Redirect to long URL
GET /api/v1/links/:id/stats   // View analytics
```

**4. Error Responses**
```typescript
// HTTP status codes and RFC 9457 format
404 - Link not found
401 - Unauthorized (missing/invalid token)
403 - Forbidden (insufficient permissions)
422 - Validation error (invalid input)
410 - Gone (expired link)
```

**5. Rate Limiting**
```typescript
// Tier-based rate limits
POST /api/v1/links  // FREE: 10/hour, PAID: 100/hour, ENTERPRISE: 1000/hour
```

**6. Idempotency**
```typescript
// Duplicate requests with same idempotency key
POST /api/v1/links
Headers: Idempotency-Key: abc123
// Should return same link on retry
```

### ❌ DON'T E2E Test

**1. Business Logic Edge Cases** (use unit tests)
```typescript
// ❌ Don't test every password validation rule in E2E
// ✅ Test in unit tests: password.service.spec.ts
```

**2. Internal Service Methods** (use unit tests)
```typescript
// ❌ Don't test private methods or internal state
// ✅ Test public API behavior only
```

**3. Framework Behavior** (trust the framework)
```typescript
// ❌ Don't test that NestJS routing works
// ❌ Don't test that Prisma queries work
// ✅ Test YOUR API endpoints
```

---

## E2E Test Structure

### File Naming and Location

**Test files in `test/` directory**:
```
apps/api/test/
├── jest-e2e.json                # E2E Jest config
├── app.e2e-spec.ts             # Health check, app basics
├── users.e2e-spec.ts           # User CRUD endpoints
├── auth.e2e-spec.ts            # Authentication flows
├── links.e2e-spec.ts           # Link CRUD endpoints
├── redirect.e2e-spec.ts        # Redirect performance
└── integration.e2e-spec.ts     # Full user journeys
```

**Naming convention**: `*.e2e-spec.ts`

### Test Template

```typescript
import request from 'supertest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';

describe('Feature Endpoints (E2E)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // Create testing module with full application
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Apply same middleware as production
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/v1/resource', () => {
    it('should create resource successfully', () => {
      return request(app.getHttpServer())
        .post('/api/v1/resource')
        .send({ name: 'Test', value: 123 })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.name).toBe('Test');
        });
    });

    it('should return 422 for invalid input', () => {
      return request(app.getHttpServer())
        .post('/api/v1/resource')
        .send({ name: '', value: 'not-a-number' })
        .expect(422)
        .expect((res) => {
          expect(res.body.error.code).toBe('VALIDATION_ERROR');
        });
    });
  });
});
```

---

## Testing Authenticated Endpoints

### Setup: Generate JWT Tokens

```typescript
// test/helpers/auth.helper.ts
import { JwtService } from '@nestjs/jwt';

export function generateTestToken(payload: { userId: bigint; tier: string }): string {
  const jwtService = new JwtService({
    secret: process.env.JWT_SECRET || 'test-secret',
  });

  return jwtService.sign({
    sub: payload.userId.toString(),
    tier: payload.tier,
  });
}

// Usage in tests
const token = generateTestToken({ userId: 1n, tier: 'PAID' });
```

### Pattern: Attach JWT to Requests

```typescript
describe('Protected Endpoints', () => {
  let authToken: string;

  beforeAll(() => {
    authToken = generateTestToken({ userId: 1n, tier: 'PAID' });
  });

  it('should access protected endpoint with valid token', () => {
    return request(app.getHttpServer())
      .get('/api/v1/links')
      .set('Authorization', `Bearer ${authToken}`)  // ← Attach token
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('data');
        expect(Array.isArray(res.body.data)).toBe(true);
      });
  });

  it('should reject request without token', () => {
    return request(app.getHttpServer())
      .get('/api/v1/links')
      // No Authorization header
      .expect(401)
      .expect((res) => {
        expect(res.body.error.code).toBe('UNAUTHORIZED');
      });
  });
});
```

---

## Testing Authorization

### Setup: Test Users with Different Tiers

```typescript
// Database seed creates test users:
// - free@example.com (FREE tier)
// - paid@example.com (PAID tier)
// - enterprise@example.com (ENTERPRISE tier)

describe('Tier-Based Authorization', () => {
  let freeToken: string;
  let paidToken: string;
  let enterpriseToken: string;

  beforeAll(() => {
    freeToken = generateTestToken({ userId: 1n, tier: 'FREE' });
    paidToken = generateTestToken({ userId: 2n, tier: 'PAID' });
    enterpriseToken = generateTestToken({ userId: 3n, tier: 'ENTERPRISE' });
  });

  describe('GET /api/v1/links/:id/stats', () => {
    it('should deny FREE tier access (403)', () => {
      return request(app.getHttpServer())
        .get('/api/v1/links/123/stats')
        .set('Authorization', `Bearer ${freeToken}`)
        .expect(403)
        .expect((res) => {
          expect(res.body.error.message).toContain('Analytics are only available for PAID');
        });
    });

    it('should allow PAID tier access', () => {
      return request(app.getHttpServer())
        .get('/api/v1/links/123/stats')
        .set('Authorization', `Bearer ${paidToken}`)
        .expect(200);
    });

    it('should allow ENTERPRISE tier access', () => {
      return request(app.getHttpServer())
        .get('/api/v1/links/123/stats')
        .set('Authorization', `Bearer ${enterpriseToken}`)
        .expect(200);
    });
  });
});
```

---

## Testing Database Integration

### Setup: Test Database

Use a **separate test database** to avoid polluting development data:

```env
# .env.test
DATABASE_URL="postgresql://user:pass@localhost:5432/url_shortener_test"
```

**Seed before running tests**:
```bash
NODE_ENV=test pnpm --filter=@xidoke/database db:seed
```

### Pattern: Clean Up Test Data

```typescript
import { PrismaService } from '../src/infrastructure/database/prisma.service';

describe('Links CRUD (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testUserId: bigint;
  let createdLinkIds: bigint[] = [];

  beforeAll(async () => {
    // ... app setup
    prisma = app.get<PrismaService>(PrismaService);
    testUserId = 1n;  // From seed data
  });

  afterEach(async () => {
    // Clean up created links
    await prisma.link.deleteMany({
      where: { id: { in: createdLinkIds } },
    });
    createdLinkIds = [];
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should create link', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'https://example.com' })
      .expect(201);

    // Track for cleanup
    createdLinkIds.push(BigInt(response.body.id));

    expect(response.body).toHaveProperty('shortCode');
  });
});
```

---

## Testing Error Responses

### RFC 9457 Error Format

All error responses should follow RFC 9457 format:

```typescript
describe('Error Responses', () => {
  it('should return 404 for non-existent link', () => {
    return request(app.getHttpServer())
      .get('/api/v1/links/999999')
      .set('Authorization', `Bearer ${token}`)
      .expect(404)
      .expect((res) => {
        expect(res.body).toMatchObject({
          error: {
            type: expect.stringContaining('/errors/'),
            title: 'Not Found',
            status: 404,
            code: 'LINK_NOT_FOUND',
            detail: expect.stringContaining('Link'),
            instance: expect.stringMatching(/^\/api\/v1\/links/),
            requestId: expect.any(String),
          },
        });
      });
  });

  it('should return 422 for validation errors', () => {
    return request(app.getHttpServer())
      .post('/api/v1/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'not-a-valid-url' })
      .expect(422)
      .expect((res) => {
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.invalidParams).toBeDefined();
        expect(res.body.error.invalidParams[0]).toMatchObject({
          name: 'longUrl',
          reason: expect.stringContaining('URL'),
        });
      });
  });

  it('should return 410 for expired links', () => {
    return request(app.getHttpServer())
      .get('/expired-short-code')
      .expect(410)
      .expect((res) => {
        expect(res.body.error.code).toBe('LINK_EXPIRED');
      });
  });
});
```

---

## Testing Full User Journeys

### Pattern: Integration Test

```typescript
// integration.e2e-spec.ts
describe('Complete User Journey (E2E)', () => {
  it('should register → login → create link → redirect', async () => {
    const uniqueEmail = `test-${Date.now()}@example.com`;

    // Step 1: Register
    const registerRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: uniqueEmail,
        password: 'Password123!',
        name: 'Test User',
      })
      .expect(201);

    expect(registerRes.body).toHaveProperty('accessToken');
    expect(registerRes.body).toHaveProperty('refreshToken');

    const { accessToken } = registerRes.body;

    // Step 2: Create Link
    const createLinkRes = await request(app.getHttpServer())
      .post('/api/v1/links')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ longUrl: 'https://example.com/test' })
      .expect(201);

    expect(createLinkRes.body).toHaveProperty('shortCode');

    const { shortCode } = createLinkRes.body;

    // Step 3: Redirect (public endpoint)
    await request(app.getHttpServer())
      .get(`/${shortCode}`)
      .expect(302)
      .expect('Location', 'https://example.com/test');

    // Step 4: View Stats (PAID+ required, but FREE tier registered)
    await request(app.getHttpServer())
      .get(`/api/v1/links/${createLinkRes.body.id}/stats`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);  // FREE tier can't access analytics
  });
});
```

---


---

## Testing Rate Limiting

### Pattern: Exhaust Rate Limit

To test rate limiting in E2E tests:

1. **Setup**: Create a clean test environment with known rate limits
2. **Execute**: Make N+1 requests (where N is the limit)
3. **Assert**: Expect 429 on the (N+1)th request with proper error code and headers

**Example: Registration Rate Limit**:
```typescript
describe('Rate Limiting', () => {
  it('should enforce registration rate limit (3/hour)', async () => {
    // Make 3 registrations (should succeed)
    for (let i = 0; i < 3; i++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({
          email: `user${i}@example.com`,
          password: 'SecurePass123!',
          name: `User ${i}`
        })
        .expect(201);
    }

    // 4th registration should be rate limited
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'user4@example.com',
        password: 'SecurePass123!',
        name: 'User 4'
      })
      .expect(429)
      .expect((res) => {
        expect(res.body.error.code).toBe('rate_limit.exceeded');
        expect(res.headers).toHaveProperty('x-ratelimit-remaining', '0');
        expect(res.headers).toHaveProperty('x-ratelimit-reset');
      });
  });

  it('should rate limit after 10 requests (FREE tier)', async () => {
    const freeToken = generateTestToken({ userId: 1n, tier: 'FREE' });

    // Make 10 successful requests
    for (let i = 0; i < 10; i++) {
      await request(app.getHttpServer())
        .post('/api/v1/links')
        .set('Authorization', `Bearer ${freeToken}`)
        .send({ longUrl: `https://example.com/${i}` })
        .expect(201);
    }

    // 11th request should be rate limited
    await request(app.getHttpServer())
      .post('/api/v1/links')
      .set('Authorization', `Bearer ${freeToken}`)
      .send({ longUrl: 'https://example.com/extra' })
      .expect(429)
      .expect((res) => {
        expect(res.body.error.code).toBe('rate_limit.exceeded');
        expect(res.headers).toHaveProperty('x-ratelimit-remaining', '0');
        expect(res.headers).toHaveProperty('x-ratelimit-reset');
      });
  });
});
```

### Testing Rate Limit Reset

```typescript
it('should reset rate limit after window expires', async () => {
  // Make requests to exhaust limit
  // ... (exhaust limit)

  // Wait for rate limit window to expire (or mock time)
  // Then verify requests succeed again
});
```

---

## Testing Cache Scenarios

### Pattern: Verify Cache Behavior

```typescript
describe('Cache Behavior', () => {
  it('should cache link resolution for performance', async () => {
    const shortCode = 'test-cache';

    // First request - should hit database
    const start1 = Date.now();
    await request(app.getHttpServer())
      .get(`/${shortCode}`)
      .expect(302);
    const dbTime = Date.now() - start1;

    // Second request - should hit cache (faster)
    const start2 = Date.now();
    await request(app.getHttpServer())
      .get(`/${shortCode}`)
      .expect(302);
    const cacheTime = Date.now() - start2;

    // Cache should be significantly faster
    expect(cacheTime).toBeLessThan(dbTime);
    expect(cacheTime).toBeLessThan(10); // <10ms for cached response
  });

  it('should invalidate cache after link update', async () => {
    // Create link
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'https://example.com/original' })
      .expect(201);

    const { id, shortCode } = createRes.body;

    // Warm cache
    await request(app.getHttpServer()).get(`/${shortCode}`).expect(302);

    // Update link
    await request(app.getHttpServer())
      .put(`/api/v1/links/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'https://example.com/updated' })
      .expect(200);

    // Cache should be invalidated - next request should get updated URL
    await request(app.getHttpServer())
      .get(`/${shortCode}`)
      .expect(302)
      .expect('Location', 'https://example.com/updated');
  });
});
```

---

## Testing Token Expiration and Refresh Flows

### Pattern: Test Token Lifecycle

```typescript
describe('Token Expiration and Refresh', () => {
  it('should reject expired access token', async () => {
    // Create an expired token (mock JWT service or use short TTL)
    const expiredToken = generateExpiredToken({ userId: 1n, tier: 'FREE' });

    await request(app.getHttpServer())
      .get('/api/v1/links')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401)
      .expect((res) => {
        expect(res.body.error.code).toBe('auth.token_expired');
      });
  });

  it('should refresh access token successfully', async () => {
    // Register and get refresh token
    const registerRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `refresh-${Date.now()}@example.com`,
        password: 'SecurePass123!',
        name: 'Test User'
      })
      .expect(201);

    const { refreshToken } = registerRes.body.data;

    // Refresh access token
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken })
      .expect(200);

    expect(refreshRes.body.data).toHaveProperty('accessToken');
    expect(refreshRes.body.data).toHaveProperty('refreshToken');
    // New refresh token should be different
    expect(refreshRes.body.data.refreshToken).not.toBe(refreshToken);
  });

  it('should detect refresh token reuse and revoke all sessions', async () => {
    // Register and get refresh token
    const registerRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `reuse-${Date.now()}@example.com`,
        password: 'SecurePass123!',
        name: 'Test User'
      })
      .expect(201);

    const { refreshToken } = registerRes.body.data;

    // First refresh (should succeed)
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken })
      .expect(200);

    // Reuse old refresh token (should detect reuse)
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken })
      .expect(403)
      .expect((res) => {
        expect(res.body.error.code).toBe('auth.insufficient_permissions');
        // All sessions should be revoked
      });

    // New refresh token should also be invalid
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: registerRes.body.data.refreshToken })
      .expect(401);
  });
});
```

---

## Testing Edge Cases

### Pattern: Test Boundary Conditions

```typescript
describe('Edge Cases', () => {
  it('should handle expired links', async () => {
    // Create link with expiration in the past
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/links')
      .set('Authorization', `Bearer ${token}`)
      .send({
        longUrl: 'https://example.com',
        expiresAt: '2020-01-01T00:00:00Z' // Past date
      })
      .expect(201);

    const { shortCode } = createRes.body;

    // Accessing expired link should return 410
    await request(app.getHttpServer())
      .get(`/${shortCode}`)
      .expect(410)
      .expect((res) => {
        expect(res.body.error.code).toBe('business.link_expired');
      });
  });

  it('should handle disabled links', async () => {
    // Create and disable link
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/links')
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'https://example.com' })
      .expect(201);

    const { id, shortCode } = createRes.body;

    await request(app.getHttpServer())
      .put(`/api/v1/links/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'DISABLED' })
      .expect(200);

    // Disabled link should return 410
    await request(app.getHttpServer())
      .get(`/${shortCode}`)
      .expect(410)
      .expect((res) => {
        expect(res.body.error.code).toBe('business.link_disabled');
      });
  });

  it('should handle non-existent links', async () => {
    await request(app.getHttpServer())
      .get('/nonexistent-code-12345')
      .expect(404)
      .expect((res) => {
        expect(res.body.error.code).toBe('resource.link_not_found');
      });
  });
});
```

---

## Testing Idempotency

### Pattern: Duplicate Requests

```typescript
describe('Idempotency', () => {
  it('should return same link for duplicate requests', async () => {
    const idempotencyKey = `test-${Date.now()}`;
    const dto = { longUrl: 'https://example.com/idempotent' };

    // First request
    const firstRes = await request(app.getHttpServer())
      .post('/api/v1/links')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', idempotencyKey)
      .send(dto)
      .expect(201);

    // Second request with same idempotency key
    const secondRes = await request(app.getHttpServer())
      .post('/api/v1/links')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', idempotencyKey)
      .send(dto)
      .expect(201);

    // Should return the same link
    expect(firstRes.body.id).toBe(secondRes.body.id);
    expect(firstRes.body.shortCode).toBe(secondRes.body.shortCode);
  });
});
```

---

## Performance Testing

### Pattern: Measure Response Time

```typescript
describe('Redirect Performance', () => {
  it('should redirect in <20ms (p50 target)', async () => {
    const shortCode = 'perf-test';

    // Warm up cache
    await request(app.getHttpServer()).get(`/${shortCode}`);

    // Measure 100 requests
    const times: number[] = [];

    for (let i = 0; i < 100; i++) {
      const start = Date.now();
      await request(app.getHttpServer())
        .get(`/${shortCode}`)
        .expect(302);
      times.push(Date.now() - start);
    }

    // Calculate p50 (median)
    times.sort((a, b) => a - b);
    const p50 = times[Math.floor(times.length / 2)];

    expect(p50).toBeLessThan(20);  // <20ms target
  });
});
```

---

## Best Practices

### 1. Use Unique Identifiers

```typescript
// ❌ Bad: Hardcoded IDs can collide
it('should create user', async () => {
  await request(app.getHttpServer())
    .post('/api/v1/users')
    .send({ email: 'test@example.com' });  // Collision risk!
});

// ✅ Good: Generate unique IDs
it('should create user', async () => {
  const uniqueEmail = `test-${Date.now()}@example.com`;
  await request(app.getHttpServer())
    .post('/api/v1/users')
    .send({ email: uniqueEmail });
});
```

### 2. Clean Up After Tests

```typescript
afterEach(async () => {
  // Delete test data
  await prisma.link.deleteMany({ where: { id: { in: createdLinkIds } } });
  createdLinkIds = [];
});
```

### 3. Test Both Success AND Error Paths

```typescript
describe('POST /api/v1/links', () => {
  it('should create link successfully', () => { });
  it('should return 401 without authentication', () => { });
  it('should return 422 for invalid URL', () => { });
  it('should return 409 for duplicate short code', () => { });
});
```

### 4. Use `describe` Blocks for Organization

```typescript
describe('Links API (E2E)', () => {
  describe('POST /api/v1/links', () => {
    it('should create link', () => { });
  });

  describe('GET /api/v1/links/:id', () => {
    it('should get link by ID', () => { });
  });

  describe('PUT /api/v1/links/:id', () => {
    it('should update link', () => { });
  });

  describe('DELETE /api/v1/links/:id', () => {
    it('should delete link', () => { });
  });
});
```

### 5. Verify Response Structure

```typescript
it('should return standardized response format', () => {
  return request(app.getHttpServer())
    .get('/api/v1/links')
    .set('Authorization', `Bearer ${token}`)
    .expect(200)
    .expect((res) => {
      expect(res.body).toMatchObject({
        data: expect.any(Array),
        meta: {
          pagination: {
            page: expect.any(Number),
            pageSize: expect.any(Number),
            totalPages: expect.any(Number),
            totalItems: expect.any(Number),
          },
        },
      });
    });
});
```

---

## Running E2E Tests

```bash
# Run all E2E tests
pnpm test:e2e

# Fast tests only (<1s each)
pnpm test:e2e:fast

# Slow tests (database-heavy)
pnpm test:e2e:slow

# Integration tests (full flows)
pnpm test:e2e:integration

# Watch mode (specific tests)
pnpm test:e2e:watch

# CI mode (parallel workers, coverage)
pnpm test:e2e:ci
```

**Test Categories**:
- **Fast** (`test:e2e:fast`): redirect, users, app (<1s)
- **Slow** (`test:e2e:slow`): auth, links (database setup)
- **Integration** (`test:e2e:integration`): full user journeys

---

## Common Issues & Solutions

### Issue: Database Not Seeded

**Symptom**: Tests fail with "user not found"

**Solution**:
```bash
NODE_ENV=test pnpm --filter=@xidoke/database db:seed
```

### Issue: Port Already in Use

**Symptom**: `EADDRINUSE: address already in use`

**Solution**:
```typescript
// Use random port in tests
beforeAll(async () => {
  app = moduleFixture.createNestApplication();
  await app.listen(0);  // Random port
});
```

### Issue: Tests Timing Out

**Symptom**: Tests hang or timeout after 5 seconds

**Solution**:
```typescript
// Increase timeout for slow tests
jest.setTimeout(10000);  // 10 seconds

it('slow test', async () => {
  // ...
}, 10000);  // Per-test timeout
```

### Issue: Flaky Tests

**Symptom**: Tests sometimes pass, sometimes fail

**Solutions**:
1. Use unique identifiers (timestamps, UUIDs)
2. Add proper cleanup in `afterEach`
3. Avoid race conditions (use `await` consistently)
4. Isolate test data (don't share state)

---

## Coverage Goals

**Target**: 60%+ for controllers via E2E tests

**Current Status** (2025-10-30):
- Controllers: 0% (needs E2E tests)
- Overall: 52% (services at 96%+, controllers dragging down)

**Priority Areas**:
1. Auth controller endpoints
2. Links controller endpoints
3. Users controller endpoints
4. Redirect controller (already has E2E tests, needs more)

---

## Further Reading

- [Testing Guide](../guides/testing.md) - Main testing strategy
- [Unit Testing Guidelines](./unit-testing.md) - Unit test patterns
- [Coverage Requirements](./coverage-requirements.md) - Coverage targets
- [Supertest Documentation](https://github.com/ladjs/supertest) - HTTP testing library

---

**Last Updated**: 2025-10-30
**Status**: ✅ Comprehensive - Covers auth, authorization, errors, integration
**Next Review**: Sprint 4 (after API key E2E tests added)
