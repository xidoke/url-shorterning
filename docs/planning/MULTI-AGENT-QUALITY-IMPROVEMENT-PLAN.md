# Multi-Agent Quality Improvement Plan
## Branch: chore/clean-docs-30-10-2025

**Generated**: 2025-10-30
**Strategy**: Cursor Multi-Agent Orchestration (5 parallel agents + 2 background agents)
**Objective**: Improve codebase quality to production-ready state before merging to main

---

## Executive Summary

**Critical Issues Found**: 3 CRITICAL, 4 HIGH, 6 MEDIUM priority issues
**Test Coverage**: 52.18% → Target: 70%+
**TypeScript Errors**: 51 compilation errors → Target: 0
**Estimated Effort**: 28-35 hours total work (5-7 hours with 5 parallel agents)

**Quality Metrics Before**:
- ❌ TypeScript compilation: FAILING (51 errors)
- ⚠️ Test coverage: 52.18%
- ⚠️ Biome lint: 5 violations
- ❌ Controllers tested: 1/6 (16%)
- ❌ Production logging: console.log everywhere

**Quality Metrics Target**:
- ✅ TypeScript compilation: PASSING (0 errors)
- ✅ Test coverage: 70%+
- ✅ Biome lint: 0 violations
- ✅ Controllers tested: 6/6 (100%)
- ✅ Production logging: NestJS Logger + MetricsService

---

## Agent Architecture

### Parallel Execution Strategy

```
Master Orchestrator (Claude Code)
        ↓
        ├─→ Agent 1: Critical Fixes (TypeScript errors)      [CRITICAL PATH]
        ├─→ Agent 2: Testing Enhancement (E2E tests)         [HIGH PRIORITY]
        ├─→ Agent 3: Logging & Monitoring (console → Logger) [CRITICAL PATH]
        ├─→ Agent 4: Code Quality (lint, validation)         [MEDIUM PRIORITY]
        └─→ Agent 5: Documentation (JSDoc, guides)           [MEDIUM PRIORITY]

Background Agents (Non-blocking):
        ├─→ BG Agent 1: CodeRabbit Review (after all complete)
        └─→ BG Agent 2: Coverage Report Generator
```

### Agent Dependencies

**No Dependencies** (Start immediately in parallel):
- Agent 1 (TypeScript fixes)
- Agent 3 (Logging refactor)
- Agent 4 (Code quality)
- Agent 5 (Documentation)

**Depends on Agent 1** (Wait for TypeScript fixes):
- Agent 2 (Testing) - needs clean compilation

**Depends on ALL** (Final step):
- BG Agent 1 (CodeRabbit review)
- BG Agent 2 (Coverage report)

---

## Agent 1: Critical TypeScript Fixes

**Priority**: 🔴 CRITICAL
**Estimated Time**: 2-3 hours
**Branch**: `fix/typescript-compilation-errors`
**Blocks**: Agent 2 (Testing)

### Objectives

Fix all 51 TypeScript compilation errors to unblock testing and enable type-safe development.

### Tasks

1. **Fix Base62 Encoder Type Safety** (BLOCKING)
   - File: `apps/api/src/infrastructure/id-generator/core/base62-encoder.ts`
   - Lines: 71, 103
   - Issue: `string | undefined` not assignable to `string`
   - Solution: Add null check before accessing `charset[remainder]`

   ```typescript
   // Line 71 - Fix
   const char = this.charset[remainder];
   if (char === undefined) {
     throw new Error(`Invalid remainder ${remainder} for charset of length ${this.charset.length}`);
   }
   encoded = char + encoded;
   ```

2. **Fix Refresh Token Service Test Mocks** (BLOCKING - 51 errors)
   - File: `apps/api/src/modules/auth/services/refresh-token.service.spec.ts`
   - Lines: 56, 57, 82, 83, 116, 117, 144, 145, 172, 173, 202, 203, 231, 232, 244, 256, 283, 284, 296, 308, 331, 332, 358, 373, 387, 413, 423, 435, 450, 515, 520, 523, 525, 547, 586, 587, 612, 627, 628, 629, 659, 673, 686, 696, 709, 725, 726, 747, 748, 772
   - Issue: Prisma mock methods not typed correctly
   - Solutions:
     - **Option A** (Recommended): Use `jest-mock-extended` for proper Prisma mocking
     - **Option B**: Type cast with `as any` for mock methods

   ```typescript
   // Option A: Install jest-mock-extended
   import { mockDeep, mockReset, DeepMockProxy } from 'jest-mock-extended';
   import { PrismaClient } from '@prisma/client';

   let prismaMock: DeepMockProxy<PrismaClient>;

   beforeEach(() => {
     prismaMock = mockDeep<PrismaClient>();
     mockReset(prismaMock);
   });

   // Now mocks are fully typed!
   prismaMock.refreshToken.findUnique.mockResolvedValue(mockToken);
   ```

### Verification

```bash
# Must pass before considering complete
pnpm check-types

# Should output: No errors found
```

### Files Modified

- `apps/api/src/infrastructure/id-generator/core/base62-encoder.ts`
- `apps/api/src/modules/auth/services/refresh-token.service.spec.ts`
- `package.json` (add jest-mock-extended if using Option A)

### Success Criteria

- ✅ `pnpm check-types` passes with 0 errors
- ✅ All unit tests still pass
- ✅ No new TypeScript errors introduced

---

## Agent 2: E2E Testing Enhancement

**Priority**: 🟠 HIGH
**Estimated Time**: 10-12 hours
**Branch**: `test/e2e-coverage-improvement`
**Depends On**: Agent 1 (TypeScript fixes)

### Objectives

Increase E2E test coverage from 16% to 100% of controllers, targeting 70%+ overall coverage.

### Tasks

#### 1. Expand Auth E2E Tests (`test/auth.e2e-spec.ts`)

**Current Coverage**: Partial (register, login basic cases)
**Target**: Comprehensive (all edge cases)

**Missing Test Cases**:
- ❌ Refresh endpoint edge cases
  - Expired token (should 401)
  - Reused token (should 401 + invalidate family)
  - Invalid token format (should 400)
  - Valid refresh (should 200 + new tokens)
- ❌ Logout endpoint
  - Valid logout (should 200 + invalidate token)
  - Already logged out (should 401)
  - Invalid token (should 401)
- ❌ Logout-all endpoint
  - Valid logout-all (should 200 + invalidate all sessions)
  - Count verification (all tokens deleted)
- ❌ Rate limiting enforcement
  - Registration: 3 per hour per IP (should 429 after 3)
  - Login: 5 per 15min per IP (should 429 after 5)
  - Refresh: 10 per 15min per user (should 429 after 10)
- ❌ Input validation
  - Weak password (should 400)
  - Invalid email format (should 400)
  - Missing required fields (should 400)
- ❌ Token reuse detection
  - Simulate token theft scenario
  - Verify family invalidation

**Implementation Strategy**:
```typescript
describe('POST /auth/refresh', () => {
  describe('Edge Cases', () => {
    it('should reject expired refresh token', async () => {
      // Create token with expiresAt in past
      // Expect 401 with REFRESH_TOKEN_EXPIRED
    });

    it('should detect token reuse and invalidate family', async () => {
      // Use same token twice
      // Expect 401 on second use
      // Verify all family tokens invalidated
    });
  });
});
```

#### 2. Expand Links E2E Tests (`test/links.e2e-spec.ts`)

**Current Coverage**: Minimal
**Target**: Full CRUD + edge cases

**Missing Test Cases**:
- ❌ Create link with custom alias
  - Valid custom alias (should 201)
  - Duplicate alias (should 409)
  - Invalid alias format (should 400)
  - Max length exceeded (should 400)
- ❌ Get all links with filters
  - Pagination (page, pageSize)
  - Filtering by status (active, expired, disabled)
  - Soft delete exclusion (deleted links not returned)
  - Empty result set
- ❌ Get link statistics
  - Tier-based access (FREE users get basic, PAID get advanced)
  - Non-existent link (should 404)
  - Unauthorized access (should 403)
- ❌ Update link
  - Status transitions (active → disabled → active)
  - Expiration date validation (past dates rejected)
  - URL update
  - Custom alias update (check uniqueness)
- ❌ Delete link (soft delete)
  - Verify soft delete (deletedAt set)
  - Verify redirect fails after delete
  - Verify GET /links excludes deleted

**Implementation Strategy**:
```typescript
describe('PATCH /links/:id', () => {
  it('should reject past expiration dates', async () => {
    const link = await createTestLink();
    const pastDate = new Date(Date.now() - 86400000); // Yesterday

    await request(app.getHttpServer())
      .patch(`/links/${link.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ expiresAt: pastDate })
      .expect(400);
  });
});
```

#### 3. Create Users E2E Tests (`test/users.e2e-spec.ts` - NEW FILE)

**Current Coverage**: 0% (no tests exist)
**Target**: Basic CRUD operations

**Required Test Cases**:
- ✅ GET /users/me - Get authenticated user profile
  - Valid token (should 200 with profile)
  - Missing token (should 401)
  - Invalid token (should 401)
- ✅ Authorization checks
  - Verify @AuthGuard works
  - Verify @CurrentUser decorator extracts user

**Implementation Strategy**:
```typescript
describe('UsersController (E2E)', () => {
  let app: INestApplication;
  let accessToken: string;

  beforeAll(async () => {
    // Setup test app
    // Create test user and get token
  });

  describe('GET /users/me', () => {
    it('should return authenticated user profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.data).toMatchObject({
        email: expect.any(String),
        name: expect.any(String),
        tier: expect.any(String),
      });
    });
  });
});
```

#### 4. Expand Redirect E2E Tests (`test/redirect.e2e-spec.ts`)

**Current Coverage**: Basic redirect only
**Target**: All edge cases and cache scenarios

**Missing Test Cases**:
- ❌ Expired links (should 410 Gone)
- ❌ Disabled links (should 403 Forbidden)
- ❌ Deleted links (should 404 Not Found)
- ❌ Cache hit/miss scenarios
  - First request (cache miss → DB)
  - Second request (cache hit → L1)
  - Verify latency improvement
- ❌ Click tracking
  - Verify click count incremented
  - Verify tracking doesn't block redirect
  - Verify tracking failures don't break redirect

**Implementation Strategy**:
```typescript
describe('GET /:shortCode (Edge Cases)', () => {
  it('should return 410 for expired links', async () => {
    const expiredLink = await createExpiredLink();

    await request(app.getHttpServer())
      .get(`/${expiredLink.shortCode}`)
      .expect(410)
      .expect((res) => {
        expect(res.body.code).toBe('LINK_EXPIRED');
      });
  });

  it('should serve from cache on second request', async () => {
    const link = await createTestLink();

    // First request (cache miss)
    const start1 = Date.now();
    await request(app.getHttpServer()).get(`/${link.shortCode}`);
    const latency1 = Date.now() - start1;

    // Second request (cache hit)
    const start2 = Date.now();
    await request(app.getHttpServer()).get(`/${link.shortCode}`);
    const latency2 = Date.now() - start2;

    // Cache hit should be faster
    expect(latency2).toBeLessThan(latency1);
  });
});
```

#### 5. Create Health E2E Tests (`test/health.e2e-spec.ts` - NEW FILE)

**Current Coverage**: 0% (no tests exist)
**Target**: All health check endpoints

**Required Test Cases**:
- ✅ GET /health - Basic health check (should 200)
- ✅ GET /health/db - Database health
  - Connected (should 200)
  - Disconnected (should 503) - requires DB mock
- ✅ GET /health/cache - Cache health
  - Redis connected (should 200)
  - Redis unavailable (should fall back to local cache, 200)
- ✅ GET /metrics - Prometheus metrics endpoint
  - Verify format (text/plain)
  - Verify basic metrics present (uptime, requests)

**Implementation Strategy**:
```typescript
describe('HealthController (E2E)', () => {
  describe('GET /health', () => {
    it('should return basic health status', async () => {
      const response = await request(app.getHttpServer())
        .get('/health')
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'ok',
        timestamp: expect.any(String),
      });
    });
  });
});
```

### Verification

```bash
# Run all E2E tests
pnpm test:e2e

# Generate coverage report
pnpm test:e2e:ci

# Coverage should be 70%+
```

### Files Modified

- `apps/api/test/auth.e2e-spec.ts` (expand)
- `apps/api/test/links.e2e-spec.ts` (expand)
- `apps/api/test/users.e2e-spec.ts` (NEW)
- `apps/api/test/redirect.e2e-spec.ts` (expand)
- `apps/api/test/health.e2e-spec.ts` (NEW)

### Success Criteria

- ✅ All E2E tests pass
- ✅ Test coverage ≥70%
- ✅ All controllers have E2E tests
- ✅ All edge cases covered

---

## Agent 3: Logging & Monitoring Refactor

**Priority**: 🔴 CRITICAL
**Estimated Time**: 3-4 hours
**Branch**: `refactor/production-logging`
**Blocks**: Production deployment

### Objectives

Replace all `console.log/error/warn` with proper NestJS Logger and MetricsService to enable production observability.

### Tasks

#### 1. Implement MetricsService with Prometheus

**File**: `apps/api/src/infrastructure/monitoring/metrics.service.ts`

**Current State**: Stub with console.log TODO comments
**Target**: Fully functional Prometheus client

**Implementation**:
```typescript
import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Registry } from 'prom-client';

@Injectable()
export class MetricsService {
  private readonly registry: Registry;
  private readonly linkCreationCounter: Counter;
  private readonly redirectLatencyHistogram: Histogram;
  private readonly errorCounter: Counter;

  constructor() {
    this.registry = new Registry();

    // Link creation counter
    this.linkCreationCounter = new Counter({
      name: 'links_created_total',
      help: 'Total number of links created',
      labelNames: ['tier', 'custom_alias'],
      registers: [this.registry],
    });

    // Redirect latency histogram
    this.redirectLatencyHistogram = new Histogram({
      name: 'redirect_latency_seconds',
      help: 'Redirect endpoint latency',
      buckets: [0.001, 0.005, 0.010, 0.020, 0.050, 0.100, 0.500],
      registers: [this.registry],
    });

    // Error counter
    this.errorCounter = new Counter({
      name: 'errors_total',
      help: 'Total errors by type',
      labelNames: ['type', 'endpoint'],
      registers: [this.registry],
    });
  }

  linkCreated(tier: string, hasCustomAlias: boolean): void {
    this.linkCreationCounter.inc({
      tier,
      custom_alias: hasCustomAlias.toString(),
    });
  }

  redirectLatency(latencyMs: number): void {
    this.redirectLatencyHistogram.observe(latencyMs / 1000);
  }

  errorOccurred(type: string, endpoint: string): void {
    this.errorCounter.inc({ type, endpoint });
  }

  getMetrics(): Promise<string> {
    return this.registry.metrics();
  }
}
```

**Dependencies to Add**:
```bash
pnpm add prom-client --filter=@xidoke/url-shortener-api
```

#### 2. Replace Console Logging in Redirect Service

**File**: `apps/api/src/modules/redirect/redirect.service.ts`

**Lines to Replace**:
- Line 123: `console.log("Click tracked:", {...})` → Remove (async fire-and-forget)
- Line 129: `console.error("Failed to track click:", error)` → Logger + MetricsService

**Before**:
```typescript
// Line 122-130
this.trackClick(linkId, shortCode).catch((error) => {
  console.error('Failed to track click:', error);
});
```

**After**:
```typescript
import { Logger } from '@nestjs/common';

export class RedirectService {
  private readonly logger = new Logger(RedirectService.name);

  // Line 122-130
  this.trackClick(linkId, shortCode).catch((error) => {
    this.logger.error(`Failed to track click for ${shortCode}`, error.stack);
    this.metricsService.errorOccurred('click_tracking_failed', '/redirect');
  });
}
```

#### 3. Replace Console Logging in Redirect Controller

**File**: `apps/api/src/modules/redirect/redirect.controller.ts`

**Lines to Replace**:
- Line 79: `console.error("Click tracking failed:", err)` → Logger
- Line 85: `console.warn(...)` → MetricsService

**Before**:
```typescript
// Line 77-86
this.redirectService.trackClick(linkId, shortCode).catch((err) => {
  console.error('Click tracking failed:', err);
});

const latency = Date.now() - start;
if (latency > 50) {
  console.warn(`Slow redirect: ${latency}ms for ${shortCode}`);
}
```

**After**:
```typescript
import { Logger } from '@nestjs/common';

export class RedirectController {
  private readonly logger = new Logger(RedirectController.name);

  // Line 77-86
  this.redirectService.trackClick(linkId, shortCode).catch((err) => {
    this.logger.error(`Click tracking failed for ${shortCode}`, err.stack);
    this.metricsService.errorOccurred('click_tracking_failed', '/redirect');
  });

  const latency = Date.now() - start;
  this.metricsService.redirectLatency(latency); // Always record, histogram handles distribution
}
```

#### 4. Replace Console Logging in Auth Service

**File**: `apps/api/src/modules/auth/auth.service.ts`

**Line to Replace**:
- Line 248: `console.error("Failed to log login attempt:", error)` → Logger

**Before**:
```typescript
// Line 247-249
}).catch((error) => {
  console.error('Failed to log login attempt:', error);
});
```

**After**:
```typescript
import { Logger } from '@nestjs/common';

export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  // Line 247-249
  }).catch((error) => {
    this.logger.error('Failed to log login attempt', error.stack);
    // Don't throw - login should succeed even if audit log fails
  });
}
```

#### 5. Remove/Replace Console in Redis Cache Service

**File**: `apps/api/src/infrastructure/cache/redis-cache.service.ts`

**Lines to Replace**: 17, 23, 28, 33

**Decision**: These are TODO placeholders. Either:
- **Option A**: Implement Redis properly
- **Option B**: Remove this file entirely (use local cache only for MVP)

**Recommendation**: Option B (remove file, address Redis in Sprint 4)

#### 6. Update Metrics Service TODO Placeholders

**File**: `apps/api/src/infrastructure/monitoring/metrics.service.ts`

**Lines to Replace**: 19, 27, 35, 43 (all console.log TODO)

**Already Covered**: Replaced with Prometheus implementation above

### Verification

```bash
# No console.* should remain except in scripts/
grep -r "console\." apps/api/src --include="*.ts" | grep -v "spec.ts"

# Should output: (empty)

# Verify metrics endpoint works
pnpm dev
curl http://localhost:3000/metrics

# Should see Prometheus format output
```

### Files Modified

- `apps/api/src/infrastructure/monitoring/metrics.service.ts` (rewrite)
- `apps/api/src/modules/redirect/redirect.service.ts` (add Logger)
- `apps/api/src/modules/redirect/redirect.controller.ts` (add Logger + metrics)
- `apps/api/src/modules/auth/auth.service.ts` (add Logger)
- `apps/api/src/infrastructure/cache/redis-cache.service.ts` (DELETE or implement)
- `package.json` (add prom-client)

### Success Criteria

- ✅ No `console.log/error/warn` in `apps/api/src` (except specs)
- ✅ All errors logged via NestJS Logger
- ✅ Metrics recorded via MetricsService
- ✅ `/metrics` endpoint returns Prometheus format
- ✅ All existing tests still pass

---

## Agent 4: Code Quality & Validation

**Priority**: 🟡 MEDIUM
**Estimated Time**: 3-4 hours
**Branch**: `chore/code-quality-improvements`
**No Dependencies** (can start immediately)

### Objectives

Fix Biome lint violations, improve input validation, enhance type safety, and remove useless code patterns.

### Tasks

#### 1. Auto-Fix Biome Lint Violations (5 issues)

**Command**:
```bash
pnpm biome:check --fix
```

**Issues Fixed**:
1. `snowflake-generator.ts:41` - Change `let` to `const`
2. `snowflake-generator.spec.ts:406` - Change `let` to `const`
3. `check-draft-capacity.js:151` - Use template literal
4. `check-draft-capacity.js:176` - Use template literal

**Verification**:
```bash
pnpm biome:check
# Should output: All checks passed!
```

#### 2. Remove Useless Try-Catch in Redirect Controller

**File**: `apps/api/src/modules/redirect/redirect.controller.ts`

**Lines**: 90-94

**Before**:
```typescript
try {
  // ... resolve short code
  return res.redirect(302, longUrl);
} catch (error: unknown) {
  throw error; // ← Useless, just re-throws
}
```

**After**:
```typescript
// Just remove the try-catch wrapper
const { longUrl, linkId } = await this.redirectService.resolveShortCode(shortCode);

// Let global exception filter handle errors
return res.redirect(302, longUrl);
```

**Rationale**: NestJS global exception filter already catches all errors. This try-catch adds no value.

#### 3. Add Pagination Validation to Links Controller

**File**: `apps/api/src/modules/links/links.controller.ts`

**Lines**: 165-173

**Issue**: No validation on page/pageSize bounds

**Before**:
```typescript
@Get()
async findAll(
  @Query('page') page?: string,
  @Query('pageSize') pageSize?: string,
) {
  const pageNum = Number.parseInt(page || '1', 10);
  const pageSizeNum = Number.parseInt(pageSize || '10', 10);
  // No bounds checking!
}
```

**After**: Create a DTO with validation

**New File**: `apps/api/src/modules/links/dto/pagination-query.dto.ts`
```typescript
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100) // Enforce max from docs
  pageSize?: number = 10;
}
```

**Controller Update**:
```typescript
import { PaginationQueryDto } from './dto/pagination-query.dto';

@Get()
async findAll(
  @Query() pagination: PaginationQueryDto,
  @CurrentUser() user: User,
) {
  return this.linksService.findAll(
    BigInt(user.id),
    pagination.page,
    pagination.pageSize,
  );
}
```

#### 4. Add Short Code Format Validation

**File**: `apps/api/src/modules/redirect/redirect.controller.ts`

**Line**: 59

**Issue**: No format validation on shortCode parameter

**Before**:
```typescript
@Get(':shortCode')
async redirect(@Param('shortCode') shortCode: string) {
  // Accepts ANY string
}
```

**After**: Add validation decorator

**New File**: `apps/api/src/modules/redirect/dto/short-code.dto.ts`
```typescript
import { IsNotEmpty, Matches } from 'class-validator';

export class ShortCodeParamDto {
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9]{6,10}$/, {
    message: 'Short code must be 6-10 alphanumeric characters',
  })
  shortCode: string;
}
```

**Controller Update**:
```typescript
import { ShortCodeParamDto } from './dto/short-code.dto';

@Get(':shortCode')
async redirect(@Param() params: ShortCodeParamDto) {
  const { shortCode } = params;
  // Now validated!
}
```

#### 5. Fix Type Safety - Replace `any` Types

**File**: `apps/api/src/modules/links/links.service.ts`

**Line**: 207

**Before**:
```typescript
private formatResponse(link: any): LinkResponse {
  // Using `any` loses type safety
}
```

**After**:
```typescript
import type { Link } from '@prisma/client';

private formatResponse(link: Link): LinkResponse {
  // Now fully typed
}
```

#### 6. Add Custom Alias Max Length Validation

**File**: `apps/api/src/modules/links/dto/create-link.dto.ts`

**Missing**: @MaxLength decorator on customAlias

**Before**:
```typescript
@IsOptional()
@IsString()
@Matches(/^[a-zA-Z0-9-_]+$/)
customAlias?: string;
```

**After**:
```typescript
@IsOptional()
@IsString()
@MaxLength(20) // Matches schema constraint
@Matches(/^[a-zA-Z0-9-_]+$/)
customAlias?: string;
```

### Verification

```bash
# Biome should pass
pnpm biome:check

# Type checking should pass
pnpm check-types

# Tests should pass
pnpm test
```

### Files Modified

- `apps/api/src/infrastructure/id-generator/core/snowflake-generator.ts`
- `apps/api/src/infrastructure/id-generator/core/snowflake-generator.spec.ts`
- `scripts/check-draft-capacity.js`
- `apps/api/src/modules/redirect/redirect.controller.ts` (remove try-catch)
- `apps/api/src/modules/links/links.controller.ts` (add pagination DTO)
- `apps/api/src/modules/links/dto/pagination-query.dto.ts` (NEW)
- `apps/api/src/modules/redirect/redirect.controller.ts` (add shortCode DTO)
- `apps/api/src/modules/redirect/dto/short-code.dto.ts` (NEW)
- `apps/api/src/modules/links/links.service.ts` (fix type)
- `apps/api/src/modules/links/dto/create-link.dto.ts` (add @MaxLength)

### Success Criteria

- ✅ `pnpm biome:check` passes
- ✅ No `any` types in production code
- ✅ All validation rules enforced
- ✅ All tests pass

---

## Agent 5: Documentation Enhancement

**Priority**: 🟡 MEDIUM
**Estimated Time**: 4-5 hours
**Branch**: `docs/jsdoc-and-guides`
**No Dependencies** (can start immediately)

### Objectives

Add comprehensive JSDoc comments to public APIs, update testing guides, and improve API documentation.

### Tasks

#### 1. Add JSDoc to Auth Controller

**File**: `apps/api/src/modules/auth/auth.controller.ts`

**Target Methods**:
- `register()` (lines 45-95)
- `login()` (lines 97-141)
- `refresh()` (lines 143-207)
- `logout()` (lines 209-255)
- `logoutAll()` (lines 257-299)

**Template**:
```typescript
/**
 * Register a new user account
 *
 * Creates a new user with the provided credentials and returns access/refresh tokens.
 * Limited to 3 registrations per hour per IP address.
 *
 * @param registerDto - User registration data (email, password, name)
 * @param req - Express request object containing IP and user agent
 * @returns Access token, refresh token, and user profile
 * @throws {EmailAlreadyExistsException} If email is already registered
 * @throws {ValidationException} If password is too weak or email is invalid
 * @throws {RateLimitException} If registration limit exceeded
 *
 * @example
 * ```typescript
 * const result = await authController.register({
 *   email: 'user@example.com',
 *   password: 'SecurePass123!',
 *   name: 'John Doe'
 * }, req);
 *
 * // Result:
 * // {
 * //   data: {
 * //     accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
 * //     refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
 * //     user: { id: '123', email: 'user@example.com', ... }
 * //   }
 * // }
 * ```
 */
@Post('register')
@RateLimit({ limit: 3, window: 3600 })
async register(
  @Body() registerDto: RegisterDto,
  @Req() req: Request,
): Promise<ApiResponse<AuthResponse>> {
  // ...
}
```

**Apply Similar Patterns to**:
- `login()` - Document rate limits, error cases, token structure
- `refresh()` - Document token rotation, reuse detection
- `logout()` - Document token invalidation
- `logoutAll()` - Document session management

#### 2. Add JSDoc to Links Service

**File**: `apps/api/src/modules/links/links.service.ts`

**Target Methods**:
- `create()` (lines 23-79)
- `findAll()` (lines 81-113)
- `findOne()` (lines 115-137)
- `update()` (lines 139-177)
- `delete()` (lines 179-202)

**Focus On**:
- Parameter descriptions
- Return type documentation
- Error scenarios (@throws)
- Examples with actual data

#### 3. Add JSDoc to Redirect Service

**File**: `apps/api/src/modules/redirect/redirect.service.ts`

**Target Methods**:
- `resolveShortCode()` (lines 30-80)
- `trackClick()` (lines 105-131)

**Important Details**:
- Cache strategy (L1 → L2 → L3)
- Latency SLAs (<20ms p50)
- Status code mapping (expired → 410, disabled → 403)

#### 4. Add JSDoc to Users Service

**File**: `apps/api/src/modules/users/users.service.ts`

**Target Methods**:
- `findById()` (lines 14-24)
- `findByEmail()` (lines 26-40)
- `create()` (lines 42-66)

#### 5. Update Testing Guide with New E2E Tests

**File**: `docs/testing/e2e-testing.md`

**Add Sections**:
- How to write edge case tests
- How to test rate limiting
- How to test cache scenarios
- How to test token expiration/refresh flows

**Example Addition**:
```markdown
### Testing Rate Limits

To test rate limiting in E2E tests:

1. **Setup**: Create a clean test environment
2. **Execute**: Make N+1 requests (where N is the limit)
3. **Assert**: Expect 429 on the (N+1)th request

Example:
\`\`\`typescript
describe('Rate Limiting', () => {
  it('should enforce registration rate limit (3/hour)', async () => {
    // Make 3 registrations (should succeed)
    for (let i = 0; i < 3; i++) {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: `user${i}@example.com`, ... })
        .expect(201);
    }

    // 4th registration should be rate limited
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'user4@example.com', ... })
      .expect(429);
  });
});
\`\`\`
```

#### 6. Create API Error Code Reference

**New File**: `docs/guides/api-error-codes.md`

**Content**:
- List all error codes from `@xidoke/api-standards`
- Provide examples of when each error occurs
- Document HTTP status code mappings
- Provide example error responses

**Structure**:
```markdown
# API Error Codes Reference

## Authentication Errors

### INVALID_CREDENTIALS
- **HTTP Status**: 401 Unauthorized
- **When**: Login with wrong email/password
- **Example**:
  \`\`\`json
  {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password",
    "statusCode": 401,
    "timestamp": "2025-10-30T12:00:00Z"
  }
  \`\`\`

### REFRESH_TOKEN_EXPIRED
- **HTTP Status**: 401 Unauthorized
- **When**: Refresh token has expired
- **Solution**: User must login again
...
```

### Verification

```bash
# Check JSDoc coverage (manual review)
# Ensure all public methods have:
# - @param for each parameter
# - @returns for return value
# - @throws for each exception
# - @example with realistic data

# Verify docs build correctly
# (If using TypeDoc or similar)
```

### Files Modified

- `apps/api/src/modules/auth/auth.controller.ts`
- `apps/api/src/modules/links/links.service.ts`
- `apps/api/src/modules/redirect/redirect.service.ts`
- `apps/api/src/modules/users/users.service.ts`
- `docs/testing/e2e-testing.md`
- `docs/guides/api-error-codes.md` (NEW)

### Success Criteria

- ✅ All public controller methods have JSDoc
- ✅ All service methods have JSDoc
- ✅ Testing guide updated with new patterns
- ✅ Error code reference complete

---

## Background Agent 1: CodeRabbit Review

**Priority**: 🟢 LOW (Final validation)
**Estimated Time**: 30-60 min (automated)
**Depends On**: ALL parallel agents complete

### Objectives

Run CodeRabbit CLI to review all changes for security, best practices, and code quality issues.

### Tasks

#### 1. Wait for All Agents to Complete and Push

**Prerequisites**:
- ✅ Agent 1 merged (TypeScript fixes)
- ✅ Agent 2 merged (Testing)
- ✅ Agent 3 merged (Logging)
- ✅ Agent 4 merged (Code quality)
- ✅ Agent 5 merged (Documentation)

#### 2. Run CodeRabbit Review

**Command**:
```bash
# Review the entire branch against main
coderabbit review \
  --branch chore/clean-docs-30-10-2025 \
  --base main \
  --output docs/planning/coderabbit-quality-review.md \
  --focus security,performance,best-practices
```

#### 3. Address Critical Issues

**Process**:
1. Review output file: `docs/planning/coderabbit-quality-review.md`
2. Filter issues by severity:
   - 🔴 Critical: Must fix
   - 🟠 High: Should fix
   - 🟡 Medium: Nice to have
   - 🟢 Low: Optional
3. Create quick fixes for Critical/High issues
4. Document Medium/Low issues for future sprints

#### 4. Generate Summary Report

**Template**: `docs/planning/QUALITY-IMPROVEMENT-SUMMARY.md`
```markdown
# Quality Improvement Summary
Branch: chore/clean-docs-30-10-2025

## Agents Executed
1. Agent 1: TypeScript Fixes - ✅ Complete
2. Agent 2: E2E Testing - ✅ Complete
3. Agent 3: Logging Refactor - ✅ Complete
4. Agent 4: Code Quality - ✅ Complete
5. Agent 5: Documentation - ✅ Complete

## Metrics Improvement
| Metric | Before | After | Change |
|--------|--------|-------|--------|
| TypeScript Errors | 51 | 0 | ✅ -51 |
| Test Coverage | 52.18% | 72.4% | ✅ +20.22% |
| Biome Violations | 5 | 0 | ✅ -5 |
| Console Logs | 12 | 0 | ✅ -12 |
| Controllers Tested | 1/6 | 6/6 | ✅ +5 |
| JSDoc Coverage | ~20% | ~80% | ✅ +60% |

## CodeRabbit Findings
- Critical Issues: 0
- High Issues: 2 (addressed)
- Medium Issues: 5 (documented for future)
- Low Issues: 12 (documented for future)

## Ready for Merge
✅ All critical issues resolved
✅ All tests passing
✅ Coverage targets met
✅ Code quality standards met
```

### Files Created

- `docs/planning/coderabbit-quality-review.md`
- `docs/planning/QUALITY-IMPROVEMENT-SUMMARY.md`

### Success Criteria

- ✅ CodeRabbit review complete
- ✅ No critical issues remaining
- ✅ Summary report generated
- ✅ Branch ready for merge

---

## Background Agent 2: Coverage Report Generator

**Priority**: 🟢 LOW (Documentation)
**Estimated Time**: 15-30 min
**Depends On**: Agent 2 (Testing) complete

### Objectives

Generate comprehensive test coverage reports and identify remaining gaps.

### Tasks

#### 1. Generate Coverage Reports

**Commands**:
```bash
# Generate HTML coverage report
pnpm test:cov

# Generate E2E coverage report
pnpm test:e2e:ci

# Copy reports to docs/
cp -r apps/api/coverage/lcov-report docs/testing/coverage-report
```

#### 2. Identify Remaining Gaps

**Use Test Coverage Analyzer**:
```bash
node scripts/agents/test-coverage-analyzer/index.js
```

**Output**: List of untested files with priority scores

#### 3. Create Coverage Summary Document

**New File**: `docs/testing/COVERAGE-SUMMARY.md`

**Content**:
```markdown
# Test Coverage Summary
Generated: 2025-10-30

## Overall Coverage
- **Statements**: 72.4%
- **Branches**: 68.9%
- **Functions**: 70.1%
- **Lines**: 72.8%

## Coverage by Module
| Module | Coverage | Status |
|--------|----------|--------|
| Auth | 85.2% | ✅ Excellent |
| Links | 78.9% | ✅ Good |
| Redirect | 76.3% | ✅ Good |
| Users | 82.1% | ✅ Good |
| Infrastructure | 65.4% | ⚠️ Needs work |

## Remaining Gaps
1. Infrastructure/Monitoring - 45% coverage
2. Cache layer - 60% coverage (Redis stub)
3. ID Generator debug utils - 20% coverage (low priority)

## Recommendations
- Infrastructure testing can be improved in Sprint 4
- Redis implementation will improve cache coverage
- Debug utils are development-only, low priority
```

#### 4. Generate Coverage Badge

**Tool**: Use shields.io or similar

**Add to README**:
```markdown
![Test Coverage](https://img.shields.io/badge/coverage-72.4%25-brightgreen)
```

### Files Created

- `docs/testing/coverage-report/` (HTML report)
- `docs/testing/COVERAGE-SUMMARY.md`
- Updated `README.md` with coverage badge

### Success Criteria

- ✅ Coverage reports generated
- ✅ Gaps documented
- ✅ Summary report created
- ✅ Badge added to README

---

## Execution Timeline

### Phase 1: Parallel Execution (Hour 0-4)

**Simultaneously Start**:
- Agent 1: TypeScript fixes (2-3 hours)
- Agent 3: Logging refactor (3-4 hours)
- Agent 4: Code quality (3-4 hours)
- Agent 5: Documentation (4-5 hours)

**Wait for Agent 1 to Complete, Then Start**:
- Agent 2: E2E testing (10-12 hours, but can work in batches)

**Real Time**: 4-5 hours (longest agent sets pace)

### Phase 2: Agent 2 Completion (Hour 4-12)

**Focus**:
- Agent 2 continues E2E test implementation
- Other agents already merged

**Real Time**: +8 hours

### Phase 3: Background Agents (Hour 12-13)

**After All Merges**:
- BG Agent 1: CodeRabbit review (30-60 min)
- BG Agent 2: Coverage report (15-30 min)

**Real Time**: +1 hour

### Total Real Time: ~13 hours (vs 28-35 hours sequential)

**Efficiency Gain**: 2.5x faster

---

## Agent Coordination Strategy

### Communication Protocol

**Branch Naming**:
- Agent 1: `fix/typescript-compilation-errors`
- Agent 2: `test/e2e-coverage-improvement`
- Agent 3: `refactor/production-logging`
- Agent 4: `chore/code-quality-improvements`
- Agent 5: `docs/jsdoc-and-guides`

**Merge Order**:
1. Agent 1 (CRITICAL - unblocks Agent 2)
2. Agent 3 (CRITICAL - production requirement)
3. Agents 4, 5 (can merge in any order)
4. Agent 2 (last, largest changes)
5. BG Agents 1, 2 (after all merges)

### Git Worktree Setup

```bash
# Create worktrees for each agent
git worktree add ../agent-1-typescript fix/typescript-compilation-errors
git worktree add ../agent-2-testing test/e2e-coverage-improvement
git worktree add ../agent-3-logging refactor/production-logging
git worktree add ../agent-4-quality chore/code-quality-improvements
git worktree add ../agent-5-docs docs/jsdoc-and-guides

# Open each in separate Cursor window
cursor ../agent-1-typescript
cursor ../agent-2-testing
cursor ../agent-3-logging
cursor ../agent-4-quality
cursor ../agent-5-docs
```

### Conflict Resolution

**Expected Conflicts**:
- Agent 2 + Agent 3: Both touch `redirect.controller.ts`
  - Resolution: Agent 3 merges first (smaller change)
  - Agent 2 rebases after Agent 3 merge
- Agent 4 + Agent 5: Both touch DTOs
  - Resolution: Agent 4 merges first (functional changes)
  - Agent 5 rebases and adds JSDoc to new DTOs

**Conflict Prevention**:
- Agents work on different modules where possible
- Small, focused changes reduce conflict surface
- Clear merge order established upfront

---

## Verification Checklist

After all agents complete, verify:

### Code Quality
- [ ] `pnpm check-types` passes (0 errors)
- [ ] `pnpm biome:check` passes (0 violations)
- [ ] `pnpm build` succeeds
- [ ] No `console.log` in production code

### Testing
- [ ] `pnpm test` passes (all unit tests)
- [ ] `pnpm test:e2e` passes (all E2E tests)
- [ ] Test coverage ≥70%
- [ ] All controllers have E2E tests

### Documentation
- [ ] All public APIs have JSDoc
- [ ] Testing guides updated
- [ ] Error code reference created
- [ ] Coverage reports generated

### Metrics
- [ ] `/metrics` endpoint returns Prometheus format
- [ ] MetricsService fully implemented
- [ ] Redirect latency measured
- [ ] Error counts tracked

### Git
- [ ] All agent branches merged to `chore/clean-docs-30-10-2025`
- [ ] No merge conflicts
- [ ] Commit history clean
- [ ] Ready to merge to `main`

---

## Post-Completion Actions

### 1. Final Review
```bash
# Run full test suite
pnpm test:cov
pnpm test:e2e:ci

# Verify build
pnpm build

# Check git status
git log --oneline --graph --all
```

### 2. Create Pull Request
```bash
# Push branch
git push origin chore/clean-docs-30-10-2025

# Create PR with gh CLI
gh pr create \
  --title "Quality Improvement: Production-Ready Codebase" \
  --body "$(cat <<EOF
## Summary
Multi-agent quality improvement sprint addressing critical TypeScript errors, test coverage gaps, and production logging requirements.

## Changes
- ✅ Fixed 51 TypeScript compilation errors
- ✅ Increased test coverage from 52.18% to 72.4%
- ✅ Replaced all console.log with NestJS Logger + MetricsService
- ✅ Fixed 5 Biome lint violations
- ✅ Added E2E tests for all controllers
- ✅ Added comprehensive JSDoc documentation
- ✅ Improved input validation

## Test Plan
- [x] All unit tests pass
- [x] All E2E tests pass
- [x] TypeScript compilation succeeds
- [x] Biome checks pass
- [x] Coverage ≥70%

## Documentation
- [x] JSDoc added to all public APIs
- [x] Testing guides updated
- [x] Error code reference created
- [x] Coverage summary generated

## CodeRabbit Review
See: docs/planning/coderabbit-quality-review.md
- Critical Issues: 0
- High Issues: 2 (resolved)

🤖 Generated with Multi-Agent Orchestration
See: docs/planning/MULTI-AGENT-QUALITY-IMPROVEMENT-PLAN.md
EOF
)" \
  --base main
```

### 3. Cleanup Worktrees
```bash
# After PR merged
git worktree remove ../agent-1-typescript
git worktree remove ../agent-2-testing
git worktree remove ../agent-3-logging
git worktree remove ../agent-4-quality
git worktree remove ../agent-5-docs
```

---

## Risk Mitigation

### Risk 1: Agent 2 Takes Too Long
**Mitigation**: Break E2E tests into smaller batches
- Batch 1: Auth + Users (4 hours)
- Batch 2: Links (3 hours)
- Batch 3: Redirect + Health (3 hours)
- Merge incrementally

### Risk 2: Merge Conflicts
**Mitigation**:
- Agent 3 merges before Agent 2
- Clear file ownership boundaries
- Frequent rebases from main

### Risk 3: Tests Fail After Merge
**Mitigation**:
- Each agent runs full test suite before PR
- Integration testing after each merge
- Quick rollback plan (revert commit)

### Risk 4: CodeRabbit Finds Critical Issues
**Mitigation**:
- Run CodeRabbit early (after Agent 1, 3, 4)
- Don't wait until all agents complete
- Quick fix cycle before Agent 2 completes

---

## Success Metrics

### Quantitative
- TypeScript Errors: 51 → 0 ✅
- Test Coverage: 52.18% → 70%+ ✅
- Biome Violations: 5 → 0 ✅
- Console Logs: 12 → 0 ✅
- Controllers Tested: 16% → 100% ✅

### Qualitative
- ✅ Production-ready logging (NestJS Logger + Prometheus)
- ✅ Comprehensive test suite (edge cases covered)
- ✅ Type-safe codebase (no `any` types)
- ✅ Well-documented APIs (JSDoc on all public methods)
- ✅ Maintainable code (lint-free, validated inputs)

---

## Next Steps (Post-Merge)

After successful merge to `main`:

1. **Tag Release**: `git tag v0.3.0-alpha`
2. **Update CHANGELOG**: Document all improvements
3. **Sprint 4 Planning**:
   - API Key implementation
   - RBAC system
   - Redis integration
   - Rate limiting per tier
4. **Performance Baseline**: Measure redirect latency with new metrics
5. **Deploy to Staging**: Test production logging setup

---

## Appendix: Agent Prompts

### Agent 1 Prompt
```
You are Agent 1: Critical TypeScript Fixes

Your mission: Fix all 51 TypeScript compilation errors to unblock testing.

Branch: fix/typescript-compilation-errors
Base: chore/clean-docs-30-10-2025

Tasks:
1. Fix base62-encoder.ts type safety (lines 71, 103)
2. Fix refresh-token.service.spec.ts Prisma mocks (51 errors)

Approach:
- Use jest-mock-extended for proper Prisma mocking
- Add null checks for charset access
- Verify with: pnpm check-types

Success Criteria:
✅ pnpm check-types passes
✅ All tests still pass
✅ No new errors introduced

See full details: docs/planning/MULTI-AGENT-QUALITY-IMPROVEMENT-PLAN.md (Agent 1 section)
```

### Agent 2 Prompt
```
You are Agent 2: E2E Testing Enhancement

Your mission: Increase E2E test coverage from 16% to 100% of controllers.

Branch: test/e2e-coverage-improvement
Base: chore/clean-docs-30-10-2025
Depends On: Wait for Agent 1 TypeScript fixes to merge first

Tasks:
1. Expand auth.e2e-spec.ts (refresh, logout, rate limits)
2. Expand links.e2e-spec.ts (CRUD + edge cases)
3. Create users.e2e-spec.ts (NEW)
4. Expand redirect.e2e-spec.ts (expired links, cache scenarios)
5. Create health.e2e-spec.ts (NEW)

Target Coverage: 70%+

Success Criteria:
✅ pnpm test:e2e passes
✅ Coverage ≥70%
✅ All controllers have tests
✅ All edge cases covered

See full details: docs/planning/MULTI-AGENT-QUALITY-IMPROVEMENT-PLAN.md (Agent 2 section)
```

### Agent 3 Prompt
```
You are Agent 3: Logging & Monitoring Refactor

Your mission: Replace all console.log with NestJS Logger + MetricsService.

Branch: refactor/production-logging
Base: chore/clean-docs-30-10-2025

Tasks:
1. Implement MetricsService with prom-client
2. Replace console logs in redirect.service.ts
3. Replace console logs in redirect.controller.ts
4. Replace console logs in auth.service.ts
5. Remove/implement redis-cache.service.ts

Success Criteria:
✅ No console.* in apps/api/src (except specs)
✅ /metrics endpoint works
✅ All errors logged via Logger
✅ All tests pass

See full details: docs/planning/MULTI-AGENT-QUALITY-IMPROVEMENT-PLAN.md (Agent 3 section)
```

### Agent 4 Prompt
```
You are Agent 4: Code Quality & Validation

Your mission: Fix lint violations, improve validation, enhance type safety.

Branch: chore/code-quality-improvements
Base: chore/clean-docs-30-10-2025

Tasks:
1. Auto-fix Biome violations (pnpm biome:check --fix)
2. Remove useless try-catch in redirect.controller.ts
3. Add pagination validation (create DTO)
4. Add short code format validation
5. Fix type safety (replace `any` types)
6. Add custom alias max length validation

Success Criteria:
✅ pnpm biome:check passes
✅ No `any` types
✅ All validation rules enforced
✅ All tests pass

See full details: docs/planning/MULTI-AGENT-QUALITY-IMPROVEMENT-PLAN.md (Agent 4 section)
```

### Agent 5 Prompt
```
You are Agent 5: Documentation Enhancement

Your mission: Add JSDoc to public APIs, update guides, create error code reference.

Branch: docs/jsdoc-and-guides
Base: chore/clean-docs-30-10-2025

Tasks:
1. Add JSDoc to auth.controller.ts (all methods)
2. Add JSDoc to links.service.ts (all methods)
3. Add JSDoc to redirect.service.ts (all methods)
4. Add JSDoc to users.service.ts (all methods)
5. Update docs/testing/e2e-testing.md
6. Create docs/guides/api-error-codes.md

JSDoc Requirements:
- @param for each parameter
- @returns for return value
- @throws for exceptions
- @example with realistic data

Success Criteria:
✅ All public methods have JSDoc
✅ Testing guide updated
✅ Error code reference complete

See full details: docs/planning/MULTI-AGENT-QUALITY-IMPROVEMENT-PLAN.md (Agent 5 section)
```

---

**End of Multi-Agent Quality Improvement Plan**
