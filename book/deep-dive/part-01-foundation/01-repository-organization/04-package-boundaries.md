# 1.4 Package Boundaries: The Architecture That Scales

## The Problem: The `common/` Directory Trap

Three weeks into the project, our repository structure looked like this:

```
url-shortener/
├── apps/api/src/
│   ├── common/                    # ⚠️ The problem child
│   │   ├── decorators/
│   │   │   └── user.decorator.ts
│   │   ├── guards/
│   │   │   ├── auth.guard.ts
│   │   │   └── rate-limit.guard.ts
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   └── interceptors/
│   │       └── transform.interceptor.ts
│   ├── modules/
│   └── main.ts
│
└── packages/
    ├── auth/                      # ⚠️ Duplicate functionality!
    ├── rate-limit/
    └── api-standards/
```

**The critical mistake**: We had **two implementations** of the same features.

### The Duplication Problem

Here's what happened. During initial development, I created placeholder guards in `common/`:

```typescript
// apps/api/src/common/guards/auth.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    console.log('Auth check (placeholder)');
    return true;  // ⚠️ ALWAYS returns true!
  }
}
```

This let me build the API structure while planning the real auth system. Later, I created the production package:

```typescript
// packages/auth/src/guards/auth.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    try {
      const payload = await this.jwtService.verifyAsync(token);
      request.user = payload;
      return true;
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
```

**The problem**: Both files are named `auth.guard.ts` and export `AuthGuard`. IDE autocomplete suggested **both**:

```typescript
import { AuthGuard } from './common/guards/auth.guard';      // ❌ Placeholder
import { AuthGuard } from '@xidoke/auth';                    // ✅ Real implementation
```

I deployed to staging with the placeholder guard. **Every endpoint was unprotected** for 4 hours before I noticed.

### The Circular Dependency Problem

We also created accidental circular dependencies:

```
@xidoke/auth  →  @xidoke/database  →  @xidoke/auth
```

**How it happened:**

```typescript
// packages/auth/src/services/token.service.ts
import { PrismaService } from '@xidoke/database';  // Auth needs database

// packages/database/seeds/seed.ts
import { PasswordService } from '@xidoke/auth';    // Seed needs to hash passwords
```

**Result**: TypeScript compilation worked, but at runtime:

```
Error: Circular dependency detected:
@xidoke/auth -> @xidoke/database -> @xidoke/auth
```

The Node.js module system loaded `@xidoke/auth` before its dependencies were ready, causing `undefined` imports.

### The "Everything is Public" Problem

Early packages exported **everything**:

```typescript
// packages/auth/src/index.ts (BAD VERSION)
export * from './guards/auth.guard';
export * from './services/token.service';
export * from './services/password.service';
export * from './utils/bcrypt-wrapper';           // ❌ Internal utility!
export * from './utils/jwt-debugger';             // ❌ Debug tool!
export * from './strategies/jwt.strategy';
```

Developers in the API started using internal utilities:

```typescript
// apps/api/src/modules/users/users.service.ts
import { bcryptWrapper } from '@xidoke/auth';     // ❌ Using internal API!

async hashPassword(password: string) {
  return bcryptWrapper.hash(password, 10);
}
```

When I refactored `bcrypt-wrapper` to be part of `PasswordService`, the API broke:

```
Error: Module '@xidoke/auth' has no exported member 'bcryptWrapper'
```

## The Solution: Strict Package Boundaries

We solved this with **ADR 004: Complete Elimination of `common/` Directory**. The solution had three parts:

### 1. Apps vs Packages: Clear Roles

**Apps** are **executables**:
- Purpose: Deployable services (API server, background worker, admin dashboard)
- Entry point: `main.ts` or similar
- Exports: **Nothing** (apps are leaf nodes)
- Dependencies: Can depend on packages and external libraries
- Examples: `@xidoke/url-shortener-api`, `@xidoke/url-shortener-worker`

**Packages** are **libraries**:
- Purpose: Shared, reusable code
- Entry point: `src/index.ts` with explicit exports
- Exports: **Public API only** via barrel exports
- Dependencies: Can depend on other packages (with care)
- Examples: `@xidoke/auth`, `@xidoke/database`, `@xidoke/types`

### 2. Dependency Direction: Acyclic Graph

We enforce a **directed acyclic graph (DAG)** of dependencies:

```
┌─────────────────┐
│      Apps       │  ← Can depend on anything below
│  (api, worker)  │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  Domain Packages │  ← Can depend on foundation packages
│  (auth, links)  │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│Foundation Packages│  ← Can depend on each other (carefully)
│ (database, types)│
└─────────────────┘
```

**Rules enforced by package.json:**

```json
// ✅ ALLOWED: App depends on package
{
  "name": "@xidoke/url-shortener-api",
  "dependencies": {
    "@xidoke/auth": "workspace:*",
    "@xidoke/database": "workspace:*"
  }
}
```

```json
// ✅ ALLOWED: Package depends on foundation package
{
  "name": "@xidoke/auth",
  "dependencies": {
    "@xidoke/database": "workspace:*",
    "@xidoke/types": "workspace:*"
  }
}
```

```json
// ❌ FORBIDDEN: Package depends on app
{
  "name": "@xidoke/auth",
  "dependencies": {
    "@xidoke/url-shortener-api": "workspace:*"  // Circular dependency!
  }
}
```

```json
// ❌ FORBIDDEN: Circular between packages
// @xidoke/auth depends on @xidoke/database
{
  "name": "@xidoke/database",
  "dependencies": {
    "@xidoke/auth": "workspace:*"  // Creates cycle!
  }
}
```

### 3. Explicit Public APIs: Information Hiding

Each package defines **exactly what's public** in `src/index.ts`:

```typescript
// packages/auth/src/index.ts

// ========================================
// PUBLIC API - Stable interface
// ========================================

// Module
export * from './auth.module';
export * from './casl/ability.factory';

// CASL - Authorization
export * from './casl/casl-types';
export * from './casl/policy-handler';
export * from './decorators/check-policies.decorator';

// Decorators
export * from './decorators/current-user.decorator';
export * from './decorators/public.decorator';
export * from './decorators/roles.decorator';

// Guards
export * from './guards/auth.guard';
export * from './guards/policies.guard';
export * from './guards/roles.guard';

// Interfaces
export * from './interfaces/jwt-payload.interface';

// Services
export * from './services/password.service';
export * from './services/token.service';

// Strategies
export * from './strategies/jwt.strategy';

// ========================================
// INTERNAL - Not exported
// ========================================
// - ./utils/bcrypt-wrapper.ts
// - ./utils/jwt-debugger.ts
// - ./services/refresh-token-internal.service.ts
```

**Pattern**: Group exports by **category** (Guards, Decorators, Services), not by file structure.

**Benefit**: We can refactor anything **not in index.ts** without breaking consumers.

## Implementation: The Migration

### Phase 1: Audit the `common/` Directory

First, I cataloged everything in `common/`:

```bash
$ find apps/api/src/common -type f -name '*.ts'
apps/api/src/common/decorators/user.decorator.ts
apps/api/src/common/filters/http-exception.filter.ts
apps/api/src/common/guards/auth.guard.ts
apps/api/src/common/guards/rate-limit.guard.ts
apps/api/src/common/interceptors/logging.interceptor.ts
apps/api/src/common/interceptors/transform.interceptor.ts
apps/api/src/common/pipes/validation.pipe.ts
```

Then I categorized each file:

| File | Category | Action |
|------|----------|--------|
| `user.decorator.ts` | Duplicate | Delete (use `@xidoke/auth`) |
| `auth.guard.ts` | Placeholder | Delete (use `@xidoke/auth`) |
| `rate-limit.guard.ts` | Placeholder | Delete (use `@xidoke/rate-limit`) |
| `http-exception.filter.ts` | Duplicate | Delete (use `@xidoke/api-standards`) |
| `transform.interceptor.ts` | Duplicate | Delete (use `@xidoke/api-standards`) |
| `validation.pipe.ts` | Unused | Delete (use NestJS built-in) |
| `logging.interceptor.ts` | App-specific | Move to `infrastructure/monitoring/` |

**Only one file was kept**: `logging.interceptor.ts`, because it's **observability infrastructure**, not shared business logic.

### Phase 2: Move App-Specific Code

```bash
# Create infrastructure directory
mkdir -p apps/api/src/infrastructure/monitoring

# Move logging interceptor
mv apps/api/src/common/interceptors/logging.interceptor.ts \
   apps/api/src/infrastructure/monitoring/logging.interceptor.ts
```

**Why infrastructure?** The logging interceptor is **specific to the API**:

```typescript
// apps/api/src/infrastructure/monitoring/logging.interceptor.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const method = req.method;
    const url = req.url;
    const now = Date.now();

    return next.handle().pipe(
      tap(() => {
        const responseTime = Date.now() - now;
        console.log(`${method} ${url} ${responseTime}ms`);
      }),
    );
  }
}
```

This logs **HTTP requests**, which only makes sense in the API app. A background worker wouldn't use this. Therefore: `infrastructure/`, not a package.

### Phase 3: Delete Redundant Code

```bash
# Delete the entire common directory
rm -rf apps/api/src/common/
```

### Phase 4: Update Imports

**Before:**

```typescript
// apps/api/src/main.ts
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
```

**After:**

```typescript
// apps/api/src/main.ts
import { LoggingInterceptor } from './infrastructure/monitoring/logging.interceptor';
import { ProblemDetailsFilter } from '@xidoke/api-standards';
```

**Before:**

```typescript
// apps/api/src/modules/links/links.controller.ts
import { AuthGuard } from '../common/guards/auth.guard';  // ❌ Placeholder!
import { CurrentUser } from '../common/decorators/user.decorator';
```

**After:**

```typescript
// apps/api/src/modules/links/links.controller.ts
import { AuthGuard, CurrentUser } from '@xidoke/auth';  // ✅ Real implementation
```

### Phase 5: Verify Everything Still Works

```bash
# Type checking
$ pnpm check-types
✓ @xidoke/types (2.1s)
✓ @xidoke/database (3.5s)
✓ @xidoke/auth (4.2s)
✓ @xidoke/url-shortener-api (5.8s)

# Unit tests
$ pnpm test
✓ 127 tests passed

# E2E tests
$ pnpm test:e2e
✓ 15 tests passed

# Build
$ pnpm build
✓ Built in 12.3s
```

All green! The migration was **zero-downtime** because we tested thoroughly.

## Fixing Circular Dependencies

### Debugging the Cycle

When we first hit the circular dependency, the error was cryptic:

```
Error: Cannot read properties of undefined (reading 'hash')
  at PasswordService.hashPassword (password.service.ts:15)
  at seed.ts:42
```

**Root cause**: `@xidoke/database`'s seed script imported `PasswordService` from `@xidoke/auth`, but `@xidoke/auth` imported `PrismaService` from `@xidoke/database`.

```
@xidoke/database (seed.ts)
    ↓ imports PasswordService
@xidoke/auth (password.service.ts)
    ↓ imports PrismaService
@xidoke/database (prisma.service.ts)
    ↑ circular!
```

**Diagram:**

```
┌──────────────────┐
│  @xidoke/auth    │←──┐
│  PasswordService │   │
└────────┬─────────┘   │
         │             │
         │ imports     │ imports
         │             │
         ↓             │
┌──────────────────┐   │
│ @xidoke/database │   │
│  PrismaService   │   │
│  seed.ts         │───┘
└──────────────────┘
```

### The Fix: Extract Shared Code

We created `@xidoke/types` as a **foundation package**:

```typescript
// packages/types/src/utils/hash.ts
import bcrypt from 'bcrypt';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
```

Now both packages depend on `@xidoke/types` (no cycle):

```typescript
// packages/auth/src/services/password.service.ts
import { hashPassword, comparePassword } from '@xidoke/types';

@Injectable()
export class PasswordService {
  async hash(password: string): Promise<string> {
    return hashPassword(password);
  }

  async verify(password: string, hash: string): Promise<boolean> {
    return comparePassword(password, hash);
  }
}
```

```typescript
// packages/database/seeds/seed.ts
import { hashPassword } from '@xidoke/types';

async function createUser() {
  await prisma.user.create({
    data: {
      email: 'admin@example.com',
      passwordHash: await hashPassword('password123'),
    },
  });
}
```

**New dependency graph** (acyclic):

```
┌──────────────────┐
│  @xidoke/auth    │
└────────┬─────────┘
         │
         ↓
┌──────────────────┐
│  @xidoke/types   │  ← Foundation package
└────────┬─────────┘
         ↑
         │
┌──────────────────┐
│ @xidoke/database │
└──────────────────┘
```

### Rule: Foundation Packages

**Pattern**: If two packages need each other, extract the shared code to a **foundation package**.

**Foundation packages**:
- `@xidoke/types` - Shared types and pure utilities
- `@xidoke/constants` - Configuration constants
- `@xidoke/utils` - Stateless helper functions

**Domain packages** depend on foundation packages but **never on each other**.

## Advanced: Sub-Path Exports

The `@xidoke/types` package uses **sub-path exports** for better organization:

```json
// packages/types/package.json
{
  "name": "@xidoke/types",
  "exports": {
    ".": "./src/index.ts",
    "./types": "./src/types/index.ts",
    "./constants": "./src/constants/index.ts",
    "./utils": "./src/utils/index.ts"
  }
}
```

**Usage:**

```typescript
// Import everything
import { User, UserTier, hashPassword } from '@xidoke/types';

// Or import from sub-paths
import type { User } from '@xidoke/types/types';
import { RATE_LIMITS } from '@xidoke/types/constants';
import { hashPassword } from '@xidoke/types/utils';
```

**Benefit**: Consumers can import **only what they need**, potentially reducing bundle size (though Node.js doesn't tree-shake, this helps with clarity).

## Naming Conventions: Consistency Matters

### Package Names

**Pattern**: `@{org}/{domain}`

| Package | Name | Why |
|---------|------|-----|
| Authentication | `@xidoke/auth` | Short, clear domain |
| Database | `@xidoke/database` | Not `db` (too abbreviated) |
| Types | `@xidoke/types` | Not `shared-types` (verbose) |
| API Standards | `@xidoke/api-standards` | Hyphenated for multi-word |
| Rate Limiting | `@xidoke/rate-limit` | Not `rateLimit` (use hyphens) |

**Rules**:
- **Lowercase** with **hyphens** (not camelCase or snake_case)
- **Singular** form (`auth`, not `auths`)
- **Domain-focused** (what it does, not how)
- **Concise** but not cryptic

### App Names

**Pattern**: `@{org}/{app-name}`

| App | Name | Why |
|-----|------|-----|
| API Server | `@xidoke/url-shortener-api` | Specific, descriptive |
| Background Worker | `@xidoke/url-shortener-worker` | Clear purpose |
| Admin Dashboard | `@xidoke/url-shortener-admin` | Distinct from API |

## Testing Package Boundaries

### Unit Testing Packages

Each package has its own test suite:

```bash
# Test auth package in isolation
$ pnpm --filter @xidoke/auth test

# Test with coverage
$ pnpm --filter @xidoke/auth test:cov
```

**Example test:**

```typescript
// packages/auth/src/services/password.service.spec.ts
import { Test } from '@nestjs/testing';
import { PasswordService } from './password.service';

describe('PasswordService', () => {
  let service: PasswordService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [PasswordService],
    }).compile();

    service = module.get<PasswordService>(PasswordService);
  });

  it('should hash passwords', async () => {
    const hash = await service.hash('password123');
    expect(hash).not.toBe('password123');
    expect(hash).toMatch(/^\$2[aby]\$/);  // bcrypt format
  });

  it('should verify passwords', async () => {
    const hash = await service.hash('password123');
    expect(await service.verify('password123', hash)).toBe(true);
    expect(await service.verify('wrong', hash)).toBe(false);
  });
});
```

### Integration Testing App + Packages

E2E tests verify the **integration**:

```typescript
// apps/api/test/auth.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Auth (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],  // Includes all packages
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/auth/login (POST)', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'password' })
      .expect(200)
      .expect((res) => {
        expect(res.body.accessToken).toBeDefined();
      });
  });
});
```

### Detecting Circular Dependencies

We added a script to detect cycles:

```bash
# Install madge (dependency analyzer)
pnpm add -D madge

# Check for cycles
$ madge --circular --extensions ts apps/api/src
✓ No circular dependencies found
```

**Integrated into CI:**

```yaml
# .github/workflows/ci.yml
- name: Check for circular dependencies
  run: pnpm madge --circular --extensions ts apps/api/src
```

## Performance Implications

### Build Performance

**Before** (with `common/`):
- TurboRepo couldn't cache effectively
- Changing `common/` rebuilt the entire API
- Build time: ~45s

**After** (with packages):
- TurboRepo caches package builds independently
- Changing `@xidoke/auth` only rebuilds `@xidoke/auth` and `@xidoke/url-shortener-api`
- Build time: ~15s (cache hit), ~30s (cache miss)

**Benchmark:**

```bash
# First build (cold cache)
$ time pnpm build
pnpm build  18.23s user 3.45s system 124% cpu 28.973 total

# Second build (warm cache)
$ time pnpm build
✓ @xidoke/types (CACHED)
✓ @xidoke/database (CACHED)
✓ @xidoke/auth (CACHED)
✓ @xidoke/url-shortener-api (CACHED)
pnpm build  0.82s user 0.31s system 98% cpu 1.142 total
```

**~25x faster** with caching!

### Runtime Performance

**No overhead** - workspace packages are just TypeScript imports, compiled to the same JavaScript as inline code.

## Mistakes and Lessons

### Mistake 1: Too Many Packages

Initially, I created packages too eagerly:
- `@xidoke/string-utils` (used once)
- `@xidoke/date-helpers` (three functions)
- `@xidoke/http-utils` (wrapper around fetch)

**Problem**: Maintenance overhead. Each package needs:
- `package.json`
- `tsconfig.json`
- Test setup
- Documentation

**Lesson**: Only create a package when:
1. ✅ Code is used by **2+ apps** (or will be soon)
2. ✅ Code represents a **bounded domain** with clear responsibility
3. ✅ Code **might be open-sourced** later

Otherwise, inline it or use a library.

### Mistake 2: Unclear Package Purpose

We created `@xidoke/common` as a "catch-all":

```
packages/common/
├── utils/
│   ├── string-helpers.ts
│   ├── array-helpers.ts
│   └── object-helpers.ts
├── validators/
└── formatters/
```

**Problem**: It became a dumping ground. Developers didn't know **when to use it** vs creating new packages.

**Lesson**: Every package must have a **clear, single purpose**. If you can't describe it in one sentence, split it.

**Fix**: We split `@xidoke/common` into:
- `@xidoke/types` - TypeScript types and interfaces
- `@xidoke/constants` - Configuration constants
- Inline utilities - Most "helpers" were only used once, so we inlined them

### Mistake 3: Exporting Internal Types

We exposed internal types:

```typescript
// packages/auth/src/index.ts
export * from './services/token.service';
export * from './services/refresh-token.service';
export * from './utils/bcrypt-wrapper';
export type { InternalJwtPayload } from './interfaces/internal-jwt-payload';  // ❌
```

App code started depending on `InternalJwtPayload`:

```typescript
// apps/api/src/modules/auth/auth.service.ts
import type { InternalJwtPayload } from '@xidoke/auth';

async validateToken(token: string): Promise<InternalJwtPayload> {
  // ...
}
```

When we refactored the internal JWT structure, the API broke.

**Lesson**: Only export **stable, public interfaces**. Prefix internal types with `Internal` and **don't export them**.

## Guidelines Summary

### When to Create a Package

✅ **Do create a package when:**
- Code will be used by **multiple apps** (API, worker, admin)
- Code represents a **distinct domain** with clear boundaries
- Code needs to be **tested independently** from app logic
- Code **might be open-sourced** or versioned separately

❌ **Don't create a package when:**
- Code is only used in **one place** (inline it or keep in app)
- Code is **app-specific infrastructure** (database connection, health checks)
- Code is a **simple utility** (use lodash or inline it)

### Package Structure Template

```
packages/example/
├── src/
│   ├── index.ts                    # Public API (barrel exports)
│   ├── example.module.ts           # NestJS module (if applicable)
│   │
│   ├── guards/                     # Public features
│   │   └── example.guard.ts
│   ├── decorators/
│   │   └── example.decorator.ts
│   ├── services/
│   │   ├── example.service.ts      # Public service
│   │   └── internal.service.ts     # NOT exported
│   │
│   ├── utils/                      # Internal utilities
│   │   └── helpers.ts              # NOT exported
│   │
│   └── interfaces/
│       ├── public.interface.ts     # Exported
│       └── internal.interface.ts   # NOT exported
│
├── package.json
├── tsconfig.json
└── README.md
```

### Dependency Rules

```
Apps      →  Domain Packages   →  Foundation Packages
                   ↓
              (Can depend on foundation,
               but NOT each other)
```

**Examples:**

| From | To | Allowed? |
|------|-----|----------|
| `@xidoke/url-shortener-api` | `@xidoke/auth` | ✅ App → Package |
| `@xidoke/auth` | `@xidoke/types` | ✅ Domain → Foundation |
| `@xidoke/auth` | `@xidoke/database` | ⚠️ Domain → Domain (risky, may create cycle) |
| `@xidoke/database` | `@xidoke/auth` | ❌ Creates circular dependency! |
| `@xidoke/auth` | `@xidoke/url-shortener-api` | ❌ Package → App (forbidden) |

### Public API Design

```typescript
// ✅ Good: Explicit, organized exports
// packages/auth/src/index.ts

// Guards
export * from './guards/auth.guard';
export * from './guards/roles.guard';

// Decorators
export * from './decorators/current-user.decorator';
export * from './decorators/public.decorator';

// Services (only public ones!)
export * from './services/password.service';
export * from './services/token.service';
// NOTE: internal.service.ts is NOT exported
```

```typescript
// ❌ Bad: Export everything
export * from './guards';
export * from './decorators';
export * from './services';     // Exposes internal services!
export * from './utils';        // Exposes internal utilities!
```

## Summary: The Architecture That Scales

Package boundaries solved **three critical problems**:

1. **Duplication** - Eliminated `common/` directory and placeholder code
2. **Reusability** - Packages work across all apps (API, worker, admin)
3. **Coupling** - Enforced acyclic dependency graph prevents spaghetti

**Key patterns we established:**

- **No `common/` directories** - All shared code lives in workspace packages
- **Clear app vs package distinction** - Apps are deployable, packages are libraries
- **Dependency direction rules** - Apps → Packages → Foundation (acyclic graph)
- **Explicit public APIs** - Only export stable, public interfaces via `index.ts`
- **Foundation packages for shared code** - Extract utilities to break circular dependencies

**Results:**

- ✅ Build time: 45s → 15s (cached)
- ✅ No circular dependencies (enforced by CI)
- ✅ 100% test coverage on packages
- ✅ Zero-downtime migration from `common/` to packages
- ✅ Easy to add new apps (just depend on existing packages)

**Next:** We'll explore database architecture and why we chose Prisma with Snowflake IDs.
