# Unit Testing Guidelines

> Patterns and best practices for writing unit tests in the URL shortener monorepo

**Last Updated**: 2025-10-30
**Coverage Target**: 80%+ for services, 90%+ for utilities

---

## Overview

Unit tests focus on testing individual components in isolation with all dependencies mocked. They should be:
- **Fast** (<10ms per test)
- **Isolated** (no external dependencies like database, Redis, file system)
- **Deterministic** (same input → same output, every time)
- **Focused** (test one behavior per test case)

---

## What to Unit Test

### ✅ DO Unit Test

**1. Service Business Logic**
```typescript
// users.service.ts
class UsersService {
  async create(dto: CreateUserDto): Promise<User> {
    // ✅ Test this: validation, password hashing, error handling
    if (await this.findByEmail(dto.email)) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await this.passwordService.hash(dto.password);
    return this.repository.create({ ...dto, password: hashedPassword });
  }
}
```

**2. Pure Utility Functions**
```typescript
// base62-encoder.ts
export function encodeBase62(num: bigint): string {
  // ✅ Test this: mathematical transformations, edge cases
  if (num === 0n) return '0';
  // ... encoding logic
}
```

**3. Data Transformations**
```typescript
// user.serializer.ts
export function serializeUser(user: User): UserResponse {
  // ✅ Test this: field mapping, computed properties
  return {
    id: user.id.toString(),
    email: user.email,
    tier: user.tier,
    createdAt: user.createdAt.toISOString(),
  };
}
```

**4. Custom Validators**
```typescript
// is-strong-password.validator.ts
export function isStrongPassword(password: string): boolean {
  // ✅ Test this: validation logic, regex patterns
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/.test(password);
}
```

**5. Guards and Decorators Logic**
```typescript
// auth.guard.ts
export class AuthGuard {
  canActivate(context: ExecutionContext): boolean {
    // ✅ Test this: JWT validation, permission checks
    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);
    return this.jwtService.verify(token);
  }
}
```

### ❌ DON'T Unit Test

**1. DTOs with Only Decorators**
```typescript
// create-user.dto.ts
export class CreateUserDto {
  @IsEmail()
  email: string;  // ❌ Don't unit test - tested via E2E

  @IsStrongPassword()
  password: string;  // ❌ Don't unit test - tested via E2E
}
```

**2. Simple Getters/Setters**
```typescript
class User {
  getId(): bigint {
    return this.id;  // ❌ Don't unit test - trivial
  }
}
```

**3. NestJS Modules**
```typescript
@Module({
  imports: [DatabaseModule],
  providers: [UsersService, UsersRepository],
  exports: [UsersService],
})
export class UsersModule {}  // ❌ Don't unit test - just DI wiring
```

**4. Framework Behavior**
```typescript
// ❌ Don't test that Prisma works, NestJS works, etc.
// Trust the frameworks, test YOUR code
```

---

## Unit Test Structure

### File Naming and Location

**Co-locate tests with source files**:
```
src/modules/users/
├── users.service.ts
├── users.service.spec.ts       # ← Unit test for service
├── users.repository.ts
├── users.repository.spec.ts    # ← Unit test for repository
└── users.controller.ts         # ← Tested via E2E, not unit
```

**Naming convention**: `*.spec.ts`

### Test Template

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { ServiceUnderTest } from './service-under-test';
import { DependencyService } from './dependency.service';

describe('ServiceUnderTest', () => {
  let service: ServiceUnderTest;
  let dependency: jest.Mocked<DependencyService>;

  beforeEach(async () => {
    // Arrange: Create mocks
    const mockDependency = {
      method1: jest.fn(),
      method2: jest.fn(),
    };

    // Arrange: Set up testing module
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServiceUnderTest,
        {
          provide: DependencyService,
          useValue: mockDependency,
        },
      ],
    }).compile();

    service = module.get<ServiceUnderTest>(ServiceUnderTest);
    dependency = module.get(DependencyService);
  });

  describe('methodName', () => {
    it('should do X when Y happens', async () => {
      // Arrange: Set up test data
      const input = { foo: 'bar' };
      const expectedOutput = { result: 'success' };
      dependency.method1.mockResolvedValue(expectedOutput);

      // Act: Execute the method
      const result = await service.methodName(input);

      // Assert: Verify behavior
      expect(result).toEqual(expectedOutput);
      expect(dependency.method1).toHaveBeenCalledWith(input);
    });

    it('should throw error when Z happens', async () => {
      // Arrange: Set up error condition
      dependency.method1.mockRejectedValue(new Error('Something failed'));

      // Act & Assert: Verify error handling
      await expect(service.methodName({ foo: 'bar' }))
        .rejects
        .toThrow('Something failed');
    });
  });
});
```

---

## Mocking Patterns

### Mocking Services

```typescript
describe('UsersService', () => {
  let service: UsersService;
  let repository: jest.Mocked<UsersRepository>;
  let passwordService: jest.Mocked<PasswordService>;

  beforeEach(async () => {
    const mockRepository = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    const mockPasswordService = {
      hash: jest.fn(),
      compare: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: mockRepository },
        { provide: PasswordService, useValue: mockPasswordService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    repository = module.get(UsersRepository);
    passwordService = module.get(PasswordService);
  });

  it('should hash password before storing', async () => {
    const dto = { email: 'test@example.com', password: 'Plain123!' };
    const hashedPassword = '$2b$10$..hashed..';

    passwordService.hash.mockResolvedValue(hashedPassword);
    repository.create.mockResolvedValue({ id: 1n, ...dto });

    await service.create(dto);

    expect(passwordService.hash).toHaveBeenCalledWith(dto.password);
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        password: hashedPassword,
      })
    );
  });
});
```

### Mocking External APIs

```typescript
// Mock Stripe API
jest.mock('@stripe/stripe-js', () => ({
  Stripe: jest.fn().mockImplementation(() => ({
    customers: {
      create: jest.fn().mockResolvedValue({ id: 'cus_123' }),
    },
    subscriptions: {
      create: jest.fn().mockResolvedValue({ id: 'sub_456' }),
    },
  })),
}));
```

### Mocking Time

```typescript
describe('TokenService', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-01-01T00:00:00Z'));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('should generate token with correct expiration', () => {
    const token = service.generateToken({ userId: 1n });
    const decoded = jwt.decode(token);

    expect(decoded.exp).toBe(
      Math.floor(new Date('2025-01-01T01:00:00Z').getTime() / 1000)
    );
  });
});
```

### Mocking Redis

```typescript
describe('CacheService', () => {
  let service: CacheService;
  let redis: jest.Mocked<Redis>;

  beforeEach(() => {
    const mockRedis = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      setex: jest.fn(),
    };

    service = new CacheService(mockRedis as any);
    redis = mockRedis as any;
  });

  it('should return cached value if exists', async () => {
    redis.get.mockResolvedValue('cached-value');

    const result = await service.get('key');

    expect(result).toBe('cached-value');
    expect(redis.get).toHaveBeenCalledWith('key');
  });
});
```

---

## Testing Patterns

### AAA Pattern (Arrange-Act-Assert)

```typescript
it('should calculate total price correctly', () => {
  // Arrange: Set up test data
  const items = [
    { price: 10, quantity: 2 },
    { price: 5, quantity: 3 },
  ];

  // Act: Execute the method
  const total = calculateTotal(items);

  // Assert: Verify the result
  expect(total).toBe(35);  // (10 * 2) + (5 * 3)
});
```

### Test Success AND Error Paths

```typescript
describe('create', () => {
  it('should create user successfully', async () => {
    // Happy path
    const dto = { email: 'new@example.com', password: 'Pass123!' };
    repository.findByEmail.mockResolvedValue(null);  // Email doesn't exist
    repository.create.mockResolvedValue({ id: 1n, ...dto });

    const result = await service.create(dto);

    expect(result).toHaveProperty('id');
    expect(result.email).toBe(dto.email);
  });

  it('should throw ConflictException if email exists', async () => {
    // Error path
    const dto = { email: 'exists@example.com', password: 'Pass123!' };
    repository.findByEmail.mockResolvedValue({ id: 1n } as User);

    await expect(service.create(dto))
      .rejects
      .toThrow(ConflictException);
  });
});
```

### Parameterized Tests

```typescript
describe('isStrongPassword', () => {
  it.each([
    ['Pass123!', true],
    ['password', false],  // No uppercase, number, special
    ['PASSWORD', false],  // No lowercase, number, special
    ['Pass1234', false],  // No special char
    ['Pass!@#', false],   // No number
    ['Pa1!', false],      // Too short
  ])('isStrongPassword("%s") should return %p', (password, expected) => {
    expect(isStrongPassword(password)).toBe(expected);
  });
});
```

### Testing Async Code

```typescript
it('should wait for async operation', async () => {
  // ✅ Use async/await
  const result = await service.asyncMethod();
  expect(result).toBe('done');
});

it('should handle async errors', async () => {
  // ✅ Use async/await with rejects
  await expect(service.failingAsyncMethod())
    .rejects
    .toThrow('Error message');
});

it('should timeout after 5 seconds', async () => {
  // ✅ Add timeout for slow tests
  jest.setTimeout(5000);
  await service.slowOperation();
}, 5000);
```

---

## Common Testing Scenarios

### Testing Services with Repositories

```typescript
describe('LinksService', () => {
  let service: LinksService;
  let repository: jest.Mocked<LinksRepository>;
  let idGenerator: jest.Mocked<SnowflakeService>;

  beforeEach(async () => {
    const mockRepository = {
      findByShortCode: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };

    const mockIdGenerator = {
      generate: jest.fn(),
      encodeBase62: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        LinksService,
        { provide: LinksRepository, useValue: mockRepository },
        { provide: SnowflakeService, useValue: mockIdGenerator },
      ],
    }).compile();

    service = module.get<LinksService>(LinksService);
    repository = module.get(LinksRepository);
    idGenerator = module.get(SnowflakeService);
  });

  it('should create link with generated short code', async () => {
    const dto = { longUrl: 'https://example.com', userId: 1n };
    const snowflakeId = 123456789n;
    const shortCode = 'abc123';

    idGenerator.generate.mockReturnValue(snowflakeId);
    idGenerator.encodeBase62.mockReturnValue(shortCode);
    repository.findByShortCode.mockResolvedValue(null);
    repository.create.mockResolvedValue({
      id: snowflakeId,
      shortCode,
      longUrl: dto.longUrl,
      userId: dto.userId,
    } as Link);

    const result = await service.create(dto);

    expect(idGenerator.generate).toHaveBeenCalled();
    expect(idGenerator.encodeBase62).toHaveBeenCalledWith(snowflakeId);
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        id: snowflakeId,
        shortCode,
        longUrl: dto.longUrl,
      })
    );
  });
});
```

### Testing Guards

```typescript
describe('AuthGuard', () => {
  let guard: AuthGuard;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(() => {
    jwtService = {
      verify: jest.fn(),
    } as any;

    guard = new AuthGuard(jwtService);
  });

  it('should allow access with valid token', () => {
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { authorization: 'Bearer valid-token' },
        }),
      }),
    } as ExecutionContext;

    jwtService.verify.mockReturnValue({ userId: 1n, tier: 'PAID' });

    expect(guard.canActivate(context)).toBe(true);
    expect(jwtService.verify).toHaveBeenCalledWith('valid-token');
  });

  it('should deny access without token', () => {
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: {} }),
      }),
    } as ExecutionContext;

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });
});
```

### Testing Utilities

```typescript
// base62-encoder.spec.ts
describe('Base62 Encoder', () => {
  describe('encodeBase62', () => {
    it('should encode 0 as "0"', () => {
      expect(encodeBase62(0n)).toBe('0');
    });

    it('should encode positive numbers correctly', () => {
      expect(encodeBase62(62n)).toBe('10');
      expect(encodeBase62(3844n)).toBe('100');
    });

    it('should handle large Snowflake IDs', () => {
      const snowflakeId = 1234567890123456789n;
      const encoded = encodeBase62(snowflakeId);

      expect(encoded).toMatch(/^[0-9A-Za-z]+$/);
      expect(encoded.length).toBeLessThanOrEqual(11);
    });
  });

  describe('decodeBase62', () => {
    it('should decode "0" as 0', () => {
      expect(decodeBase62('0')).toBe(0n);
    });

    it('should decode encoded values correctly', () => {
      const original = 123456789n;
      const encoded = encodeBase62(original);
      const decoded = decodeBase62(encoded);

      expect(decoded).toBe(original);
    });
  });
});
```

---

## Best Practices

### 1. Use Descriptive Test Names

```typescript
// ❌ Bad: Unclear what's being tested
it('should work', () => { });

// ✅ Good: Clear behavior description
it('should throw ConflictException when email already exists', () => { });
```

### 2. One Assertion Per Test (When Possible)

```typescript
// ❌ Bad: Testing multiple behaviors
it('should create user and send welcome email', async () => {
  const user = await service.create(dto);
  expect(user).toHaveProperty('id');
  expect(emailService.send).toHaveBeenCalled();  // Two behaviors!
});

// ✅ Good: Separate tests
it('should create user with generated ID', async () => {
  const user = await service.create(dto);
  expect(user).toHaveProperty('id');
});

it('should send welcome email after user creation', async () => {
  await service.create(dto);
  expect(emailService.send).toHaveBeenCalledWith(
    expect.objectContaining({ to: dto.email })
  );
});
```

### 3. Keep Tests Fast

```typescript
// ✅ Good: Fast tests (<10ms)
it('should validate email format', () => {
  expect(isValidEmail('test@example.com')).toBe(true);
  expect(isValidEmail('invalid')).toBe(false);
});

// ❌ Bad: Slow tests (avoid in unit tests)
it('should connect to database', async () => {
  await prisma.$connect();  // Slow! Use E2E test instead
});
```

### 4. Avoid Test Interdependence

```typescript
// ❌ Bad: Tests depend on each other
describe('UsersService', () => {
  let createdUser;

  it('should create user', async () => {
    createdUser = await service.create(dto);  // Set shared state
  });

  it('should find created user', async () => {
    const found = await service.findById(createdUser.id);  // Depends on previous test
  });
});

// ✅ Good: Independent tests
describe('UsersService', () => {
  it('should create user', async () => {
    const user = await service.create(dto);
    expect(user).toHaveProperty('id');
  });

  it('should find user by ID', async () => {
    repository.findById.mockResolvedValue({ id: 1n } as User);
    const found = await service.findById(1n);
    expect(found).toHaveProperty('id');
  });
});
```

### 5. Use `beforeEach` for Setup, `afterEach` for Cleanup

```typescript
describe('CacheService', () => {
  let service: CacheService;
  let redis: jest.Mocked<Redis>;

  beforeEach(() => {
    // Fresh setup for each test
    redis = createMockRedis();
    service = new CacheService(redis);
  });

  afterEach(() => {
    // Clean up after each test
    jest.clearAllMocks();
  });

  it('test 1', () => { });
  it('test 2', () => { });
});
```

---

## Common Pitfalls

### 1. Testing Implementation Details

```typescript
// ❌ Bad: Testing private methods or internal state
expect(service['privateMethod']()).toBe('value');
expect(service['internalState']).toBe(true);

// ✅ Good: Test public API behavior
const result = await service.publicMethod();
expect(result).toBe('expected output');
```

### 2. Over-Mocking

```typescript
// ❌ Bad: Mocking everything including simple utilities
jest.mock('./simple-utility');  // Don't mock if no external dependencies

// ✅ Good: Use real utility, mock external dependencies only
jest.mock('@stripe/stripe-js');  // External API
jest.mock('ioredis');            // External service
// Don't mock internal utilities unless they're slow
```

### 3. Not Testing Error Paths

```typescript
// ❌ Bad: Only testing happy path
it('should create user', async () => {
  const user = await service.create(dto);
  expect(user).toHaveProperty('id');
});

// ✅ Good: Test both success and errors
it('should create user successfully', async () => { });
it('should throw ConflictException if email exists', async () => { });
it('should throw ValidationException if password weak', async () => { });
```

### 4. Hardcoding Test Data

```typescript
// ❌ Bad: Hardcoded IDs can collide
const userId = 1;

// ✅ Good: Generate unique IDs
const userId = Date.now();
// or
const userId = Math.floor(Math.random() * 1000000);
```

---

## Running Unit Tests

```bash
# Run all unit tests
pnpm test

# Watch mode (re-run on file changes)
pnpm test:watch

# Coverage report
pnpm test:cov

# Debug mode
pnpm test:debug

# Run specific test file
pnpm test users.service.spec.ts

# Run tests matching pattern
pnpm test --testNamePattern="should create"
```

---

## Coverage Goals

**Target**: 80%+ for services, 90%+ for utilities

**Current Status** (2025-10-30):
- Services: 96%+ ✅
- Utilities: 100% ✅
- Overall: 52% (needs controller E2E tests)

**How to Check Coverage**:
```bash
pnpm test:cov

# View detailed HTML report
open apps/api/coverage/lcov-report/index.html
```

---

## Further Reading

- [Testing Guide](../guides/testing.md) - Main testing strategy
- [E2E Testing Guidelines](./e2e-testing.md) - End-to-end testing patterns
- [Coverage Requirements](./coverage-requirements.md) - Coverage targets and tracking
- [Jest Documentation](https://jestjs.io/docs/getting-started) - Official Jest docs

---

**Last Updated**: 2025-10-30
**Status**: ✅ Comprehensive - Covers patterns, mocking, best practices
**Next Review**: Sprint 4 (after new unit tests added)
