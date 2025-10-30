# Testing Guide

> Comprehensive testing strategy for the URL shortener monorepo

**Last Updated**: 2025-10-30
**Sprint**: Sprint 3 (70% Complete)
**Current Coverage**: 52.18% overall, 290 tests passing

---

## Quick Start

```bash
# Run all tests (unit + E2E)
pnpm test

# Unit tests only
pnpm test

# E2E tests only
pnpm test:e2e

# Coverage report
pnpm test:cov

# Watch mode
pnpm test:watch
```

---

## Testing Philosophy

### Three-Tier Testing Strategy

```
┌─────────────────────────────────────────┐
│  E2E Tests (20%)                        │  ← User flows, API contracts
│  - Full application context             │
│  - Database integration                 │
│  - Authentication flows                 │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  Integration Tests (30%)                │  ← Component interactions
│  - Service + Repository + Database      │
│  - Cache invalidation                   │
│  - External service mocks               │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  Unit Tests (50%)                       │  ← Business logic, utilities
│  - Pure functions                       │
│  - Service methods (mocked deps)        │
│  - Utilities and helpers                │
└─────────────────────────────────────────┘
```

**Coverage Targets** (see [docs/testing/coverage-requirements.md](../testing/coverage-requirements.md)):
- **Overall**: 80%+ by Week 8
- **Services**: 80%+ (business logic critical)
- **Controllers**: 60%+ (mostly integration tested)
- **Utilities**: 90%+ (pure functions, easy to test)

---

## Test Organization

### File Structure

```
apps/api/
├── src/
│   ├── modules/
│   │   └── users/
│   │       ├── users.service.ts
│   │       ├── users.service.spec.ts      # Unit tests (co-located)
│   │       ├── users.controller.ts
│   │       └── users.repository.ts
│   │
│   └── infrastructure/
│       └── id-generator/
│           ├── snowflake.service.ts
│           └── snowflake.service.spec.ts
│
└── test/
    ├── jest-e2e.json                      # E2E Jest config
    ├── users.e2e-spec.ts                  # E2E tests
    ├── auth.e2e-spec.ts
    ├── links.e2e-spec.ts
    ├── redirect.e2e-spec.ts
    ├── integration.e2e-spec.ts
    └── app.e2e-spec.ts
```

**Naming Conventions**:
- Unit tests: `*.spec.ts` (co-located with source)
- E2E tests: `*.e2e-spec.ts` (in `test/` directory)

---

## Unit Testing

### Guidelines

**What to Unit Test**:
- ✅ Service methods with business logic
- ✅ Pure utility functions
- ✅ Data transformations (DTOs, serializers)
- ✅ ID generators (Snowflake, Base62)
- ✅ Custom decorators and guards logic

**What NOT to Unit Test**:
- ❌ DTOs with only decorators (no logic)
- ❌ Simple getters/setters
- ❌ NestJS modules (just DI wiring)
- ❌ Trivial pass-through methods

### Example: Service Unit Test

```typescript
// users.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { UsersRepository } from './users.repository';

describe('UsersService', () => {
  let service: UsersService;
  let repository: jest.Mocked<UsersRepository>;

  beforeEach(async () => {
    const mockRepository = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: UsersRepository,
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    repository = module.get(UsersRepository);
  });

  describe('create', () => {
    it('should create a user with hashed password', async () => {
      const dto = { email: 'test@example.com', password: 'Password123!' };
      const expectedUser = { id: 1n, email: dto.email, tier: 'FREE' };

      repository.create.mockResolvedValue(expectedUser);

      const result = await service.create(dto);

      expect(result).toEqual(expectedUser);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: dto.email,
          password: expect.not.stringContaining(dto.password), // hashed
        })
      );
    });

    it('should throw ConflictException if email exists', async () => {
      repository.findByEmail.mockResolvedValue({ id: 1n } as any);

      await expect(service.create({ email: 'exists@example.com', password: 'Pass123!' }))
        .rejects
        .toThrow('Email already registered');
    });
  });
});
```

**Key Patterns**:
- Mock all dependencies (repositories, external services)
- Test success paths AND error paths
- Use `expect.objectContaining()` for partial matches
- Verify method calls with `.toHaveBeenCalledWith()`

**See**: [docs/testing/unit-testing.md](../testing/unit-testing.md)

---

## E2E Testing

### Guidelines

**What to E2E Test**:
- ✅ Authentication flows (register → login → refresh)
- ✅ Authorization policies (tier-based access)
- ✅ Critical paths (link creation → redirect)
- ✅ Error responses (404, 401, 403, 422)
- ✅ Rate limiting behavior
- ✅ Idempotency (duplicate requests)

**E2E Test Structure**:

```typescript
// auth.e2e-spec.ts
import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';

describe('Auth Endpoints (E2E)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/v1/auth/register', () => {
    it('should register a new user', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({
          email: 'newuser@example.com',
          password: 'Password123!',
          name: 'Test User',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('accessToken');
          expect(res.body).toHaveProperty('refreshToken');
          expect(res.body.user).toHaveProperty('id');
          expect(res.body.user.email).toBe('newuser@example.com');
        });
    });

    it('should reject weak passwords', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({
          email: 'test@example.com',
          password: '12345',
        })
        .expect(422)
        .expect((res) => {
          expect(res.body.error).toMatchObject({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('password'),
          });
        });
    });
  });
});
```

**Key Patterns**:
- Use `request(app.getHttpServer())` for HTTP calls
- Test full request → response cycle
- Verify HTTP status codes AND response bodies
- Test authentication (attach JWT tokens)
- Clean up test data between runs

**See**: [docs/testing/e2e-testing.md](../testing/e2e-testing.md)

---

## Test Commands Reference

### Unit Tests

```bash
# Run all unit tests
pnpm test

# Watch mode (re-run on file changes)
pnpm test:watch

# Debug mode (attach debugger)
pnpm test:debug

# Coverage report
pnpm test:cov
```

### E2E Tests

```bash
# Run all E2E tests
pnpm test:e2e

# Fast E2E tests only (<1s each)
pnpm test:e2e:fast

# Slow E2E tests (auth, links - database heavy)
pnpm test:e2e:slow

# Integration E2E tests (full flows)
pnpm test:e2e:integration

# Watch mode (specific tests)
pnpm test:e2e:watch

# CI mode (with coverage, parallel workers)
pnpm test:e2e:ci
```

**Performance Tips**:
- Use `test:e2e:fast` during development (redirect, users, app tests)
- Use `test:e2e:slow` before commits (auth, links with DB setup)
- Use `test:e2e:ci` in CI/CD pipelines (max workers, coverage)

---

## Database Testing

### Test Database Setup

E2E tests use a **separate test database** to avoid polluting dev data:

```env
# .env.test
DATABASE_URL="postgresql://user:pass@localhost:5432/url_shortener_test"
```

### Seed Data

Before running E2E tests, seed the test database:

```bash
# Seed test database
NODE_ENV=test pnpm --filter=@xidoke/database db:seed
```

**Test Users** (from seed script):

| Email | Password | Tier | Purpose |
|-------|----------|------|---------|
| free@example.com | Password123! | FREE | Test FREE tier limits |
| paid@example.com | Password123! | PAID | Test analytics access |
| enterprise@example.com | Password123! | ENTERPRISE | Test all features |

### Database Cleanup

E2E tests should clean up after themselves:

```typescript
afterEach(async () => {
  // Clean up created links
  await prisma.link.deleteMany({
    where: { userId: testUserId },
  });
});
```

---

## Mocking Best Practices

### When to Mock

**Mock**:
- ✅ External APIs (Stripe, SendGrid, etc.)
- ✅ Time-dependent behavior (`Date.now()`, `setTimeout`)
- ✅ File system operations
- ✅ Redis (in unit tests, use real Redis in E2E)
- ✅ Slow operations (network calls, heavy computations)

**Don't Mock**:
- ❌ Database (use test database for E2E)
- ❌ Prisma (test real queries, catch migration issues)
- ❌ Simple utilities (test real implementations)

### Mock Examples

**Mock External Service**:
```typescript
// Mock Stripe
const mockStripeService = {
  createCustomer: jest.fn().mockResolvedValue({ id: 'cus_123' }),
  createSubscription: jest.fn().mockResolvedValue({ id: 'sub_456' }),
};
```

**Mock Time**:
```typescript
beforeAll(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2025-01-01T00:00:00Z'));
});

afterAll(() => {
  jest.useRealTimers();
});
```

**Mock Redis**:
```typescript
const mockRedis = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
};
```

---

## Coverage Requirements

**Target Coverage** (12-week goal):

| Area | Current | Target | Priority |
|------|---------|--------|----------|
| **Overall** | 52% | 80%+ | High |
| **Services** | 96%+ | 80%+ | ✅ Met |
| **Controllers** | 0% | 60%+ | High |
| **Repositories** | 95%+ | 80%+ | ✅ Met |
| **Utilities** | 100% | 90%+ | ✅ Met |
| **DTOs** | 0% | 20%+ | Low |

**Why DTOs have low coverage**: DTOs are mostly decorators (`@IsString()`, `@IsEmail()`), tested implicitly via E2E tests. Unit testing decorators adds little value.

**Priority Areas for Improvement**:
1. Controllers (currently 0% - add E2E tests)
2. Auth module edge cases
3. Error handling paths
4. Rate limiting edge cases

**See**: [docs/testing/coverage-requirements.md](../testing/coverage-requirements.md)

---

## Testing Checklist

### Before Committing

- [ ] All unit tests passing (`pnpm test`)
- [ ] All E2E tests passing (`pnpm test:e2e`)
- [ ] Coverage not decreased (check `pnpm test:cov`)
- [ ] New features have tests (80%+ coverage)
- [ ] Edge cases tested (errors, edge inputs)

### Before Releasing

- [ ] Full test suite passing (`pnpm test && pnpm test:e2e:ci`)
- [ ] Coverage targets met (80%+ services, 60%+ controllers)
- [ ] Performance tests run (redirect <20ms p50)
- [ ] Load testing completed (target QPS achieved)
- [ ] Security tests passed (auth, authorization, rate limiting)

---

## CI/CD Integration

### GitHub Actions Workflow

```yaml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v2
        with:
          version: 8

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install

      - name: Generate Prisma Client
        run: pnpm --filter=@xidoke/database db:generate

      - name: Run migrations
        run: pnpm --filter=@xidoke/database db:migrate:deploy
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test

      - name: Seed database
        run: pnpm --filter=@xidoke/database db:seed
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test

      - name: Run unit tests
        run: pnpm test:cov

      - name: Run E2E tests
        run: pnpm test:e2e:ci
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test
          REDIS_HOST: localhost
          REDIS_PORT: 6379

      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./apps/api/coverage/lcov.info
```

---

## Common Issues & Solutions

### Issue: Tests Pass Locally, Fail in CI

**Symptom**: Tests work on local machine but fail in GitHub Actions

**Causes**:
- Database not seeded
- Environment variables missing
- Race conditions (timing issues)
- Hardcoded localhost URLs

**Solutions**:
```bash
# Ensure CI has all env vars
env:
  DATABASE_URL: postgresql://...
  REDIS_HOST: localhost
  JWT_SECRET: test-secret

# Add database seeding step
pnpm --filter=@xidoke/database db:seed

# Use --runInBand for sequential tests (avoid race conditions)
pnpm test:e2e --runInBand
```

### Issue: Flaky E2E Tests

**Symptom**: Tests sometimes pass, sometimes fail

**Causes**:
- Timing issues (async operations)
- Shared state between tests
- Database cleanup not working

**Solutions**:
```typescript
// Add proper waits
await new Promise((resolve) => setTimeout(resolve, 100));

// Isolate test data (unique emails, IDs)
const testEmail = `test-${Date.now()}@example.com`;

// Clean up between tests
afterEach(async () => {
  await cleanupTestData();
});
```

### Issue: Slow Test Suite

**Symptom**: Tests take >30 seconds to run

**Solutions**:
```bash
# Run fast tests during development
pnpm test:e2e:fast

# Use parallel workers in CI
pnpm test:e2e:ci  # Uses --maxWorkers=4

# Mock slow operations (external APIs, file I/O)
jest.mock('@xidoke/external-service');
```

---

## Further Reading

- [Unit Testing Guidelines](../testing/unit-testing.md) - Detailed unit testing patterns
- [E2E Testing Guidelines](../testing/e2e-testing.md) - E2E testing best practices
- [Coverage Requirements](../testing/coverage-requirements.md) - Coverage targets and tracking
- [Testing Domain README](../testing/README.md) - Testing documentation hub

---

## Maintenance

**Update Triggers**:
- New test patterns emerge → Update guidelines
- Coverage targets change → Update requirements doc
- New test commands added → Update reference section
- Test infrastructure changes → Update CI/CD section

**Responsible**: Development Team
**Freshness Requirement**: Update within 7 days of test strategy changes
**Integration**: Referenced by CLAUDE.md, INDEX.md, development.md

---

**Last Updated**: 2025-10-30
**Status**: ✅ Comprehensive - Covers unit, E2E, coverage, CI/CD
**Next Review**: Sprint 4 (after API key testing implementation)
