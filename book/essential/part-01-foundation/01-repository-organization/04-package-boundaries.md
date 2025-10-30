# 1.4 Package Boundaries

## The Problem: Shared Code Chaos

After setting up pnpm workspaces and TurboRepo, we could create packages. But **where should code live?** This question led to confusion:

```
Should this go in apps/api/src/?
Or packages/auth/?
What about a common/ folder?
```

We made several mistakes early on:

**Mistake 1: Creating a `common/` directory in the API**

```typescript
// apps/api/src/common/guards/auth.guard.ts
@Injectable()
export class AuthGuard {
  canActivate() {
    return true;  // Placeholder!
  }
}
```

This seemed convenient at first. But then we also built a real auth package:

```typescript
// packages/auth/src/guards/auth.guard.ts
@Injectable()
export class AuthGuard {
  canActivate(context: ExecutionContext) {
    // Real JWT validation...
  }
}
```

**Problem**: Now we have **two** `AuthGuard` classes! Which one should we use? The placeholder breaks in production, but it's tempting to use because the import path is shorter.

**Mistake 2: No clear dependency rules**

We allowed packages to depend on app code:

```typescript
// ❌ packages/auth/src/something.ts
import { SomeHelper } from '@xidoke/url-shortener-api';
```

This creates **circular dependencies** and makes packages impossible to reuse. If another app needs `@xidoke/auth`, it would be forced to install the entire API!

**Mistake 3: Exporting everything**

Some packages exported internal implementation details:

```typescript
// packages/auth/src/index.ts
export * from './guards/auth.guard';
export * from './services/token.service';
export * from './services/internal-hash-helper';  // ❌ Internal detail!
export * from './utils/debug-logger';              // ❌ Not meant for public use!
```

Apps started depending on these internal details. When we refactored, everything broke.

## The Solution: Clear Boundaries

We adopted **strict package boundaries** based on three principles:

### 1. Apps vs Packages

**Apps** are **deployable**:
- They have a `main.ts` entry point
- They create executables (API server, worker, admin dashboard)
- They depend on packages but export nothing
- Example: `@xidoke/url-shortener-api`

**Packages** are **shared libraries**:
- They export reusable code via `index.ts`
- They can't run standalone
- They have clear, focused responsibilities
- Examples: `@xidoke/auth`, `@xidoke/database`, `@xidoke/types`

### 2. Dependency Direction Rules

```
┌─────────┐
│  Apps   │  ← Deployable applications
└────┬────┘
     │ depends on
     ↓
┌─────────┐
│Packages │  ← Shared libraries
└─────────┘
```

**Rules:**
- **Apps can depend on packages** ✅
- **Packages can depend on other packages** ✅
- **Packages cannot depend on apps** ❌
- **Apps cannot share code between each other** ❌ (use packages instead)

### 3. Explicit Public APIs

Every package must define a clear public API in `index.ts`:

```typescript
// packages/auth/src/index.ts

// ✅ Public API - Safe to use
export * from './auth.module';
export * from './guards/auth.guard';
export * from './decorators/current-user.decorator';

// ❌ Internal details - NOT exported
// - ./services/internal-hash-helper.ts
// - ./utils/debug-logger.ts
```

**Benefit**: We can refactor internals without breaking apps.

## Implementation

### Step 1: Eliminate `common/` Directory

Following [ADR 004](../../../../docs/decisions/004-common-directory-elimination.md), we **completely removed** the `apps/api/src/common/` directory.

**Before:**
```
apps/api/src/
├── common/          ❌ Confusing!
│   ├── guards/
│   ├── decorators/
│   └── filters/
├── infrastructure/
└── modules/
```

**After:**
```
apps/api/src/
├── infrastructure/  ✅ App-specific infrastructure
└── modules/         ✅ Feature modules
```

All shared code moved to workspace packages:

| Old Location | New Location |
|-------------|-------------|
| `common/guards/auth.guard.ts` | `packages/auth/` |
| `common/decorators/user.decorator.ts` | `packages/auth/` |
| `common/filters/http-exception.filter.ts` | `packages/api-standards/` |

### Step 2: Naming Convention

We adopted a **consistent naming pattern**:

**Packages:**
- Prefix: `@xidoke/`
- Format: `@xidoke/{domain}` (singular, lowercase)
- Examples:
  - `@xidoke/auth` (not `@xidoke/authentication`)
  - `@xidoke/database` (not `@xidoke/db`)
  - `@xidoke/types` (not `@xidoke/shared-types`)

**Apps:**
- Prefix: `@xidoke/`
- Format: `@xidoke/{app-name}`
- Examples:
  - `@xidoke/url-shortener-api`
  - `@xidoke/url-shortener-worker` (future)

### Step 3: Define Public APIs

Each package gets a clean `index.ts`:

```typescript
// packages/auth/src/index.ts
// Organized by category for clarity

// Module
export * from './auth.module';

// Guards
export * from './guards/auth.guard';
export * from './guards/roles.guard';
export * from './guards/policies.guard';

// Decorators
export * from './decorators/current-user.decorator';
export * from './decorators/public.decorator';
export * from './decorators/roles.decorator';

// Services (only public ones)
export * from './services/password.service';
export * from './services/token.service';

// Strategies
export * from './strategies/jwt.strategy';

// Interfaces
export * from './interfaces/jwt-payload.interface';
```

**Pattern**: Export by **category** (guards, decorators, services), **not** by file structure.

### Step 4: Enforce Dependency Rules

In `package.json`, we ensure correct dependencies:

```json
// ✅ packages/auth/package.json
{
  "name": "@xidoke/auth",
  "dependencies": {
    "@xidoke/database": "workspace:*",  // ✅ Package → Package
    "@xidoke/types": "workspace:*",     // ✅ Package → Package
    "@nestjs/common": "^11.1.7"         // ✅ External dependency
  }
}
```

```json
// ✅ apps/api/package.json
{
  "name": "@xidoke/url-shortener-api",
  "dependencies": {
    "@xidoke/auth": "workspace:*",         // ✅ App → Package
    "@xidoke/database": "workspace:*",     // ✅ App → Package
    "@xidoke/api-standards": "workspace:*" // ✅ App → Package
  }
}
```

```json
// ❌ NEVER do this
{
  "name": "@xidoke/auth",
  "dependencies": {
    "@xidoke/url-shortener-api": "workspace:*"  // ❌ Package → App (circular!)
  }
}
```

### Step 5: Use Packages in App Code

Now app code has **clear, single-source imports**:

```typescript
// apps/api/src/modules/links/links.controller.ts
import { AuthGuard, CurrentUser, Roles } from '@xidoke/auth';
import { RateLimit } from '@xidoke/rate-limit';
import { ApiResponse } from '@xidoke/api-standards';

@UseGuards(AuthGuard)
@Controller('links')
export class LinksController {
  @Roles('PAID', 'ENTERPRISE')
  @RateLimit({ limit: 1000, window: 3600 })
  @Post()
  async createLink(@CurrentUser() user: User) {
    return ApiResponse.success(data);
  }
}
```

**Benefits:**
- One clear source for each feature
- Type-safe imports
- Auto-complete works perfectly
- Easy to test (mock packages)

## Mistakes We Made

### Mistake 1: Unclear "when to create a package"

Early on, we created packages too eagerly. We had:
- `@xidoke/string-utils` (used only once)
- `@xidoke/helpers` (dumping ground)

**Lesson**: Only create a package when:
- ✅ Code is used by **multiple apps** (or will be)
- ✅ Code represents a **distinct domain** (auth, database, rate-limiting)
- ✅ Code needs **independent testing**

Otherwise, keep it in the app's `infrastructure/` or `modules/`.

### Mistake 2: Circular dependencies

We created a circular dependency:
```
@xidoke/auth → @xidoke/database → @xidoke/auth
```

**Why it happened:**
- `@xidoke/auth` imported Prisma types from `@xidoke/database`
- `@xidoke/database` imported auth decorators from `@xidoke/auth`

**Fix**: Extract shared types to `@xidoke/types`:
```
@xidoke/auth → @xidoke/types ← @xidoke/database
```

**Rule**: If two packages need each other, they probably need a third package for shared types.

### Mistake 3: Leaking internal APIs

We exported internal utilities:

```typescript
// packages/auth/src/index.ts
export * from './utils/bcrypt-wrapper';  // ❌ Internal detail!
```

Then app code started using it directly:

```typescript
// apps/api/src/somewhere.ts
import { bcryptWrapper } from '@xidoke/auth';
```

When we refactored to use `PasswordService`, everything broke.

**Fix**: Only export **high-level interfaces**, not implementation details.

## Guidelines Going Forward

### When to create a package:

✅ **Create a package when:**
- Code will be used by multiple apps (API, worker, admin)
- Code represents a bounded domain (auth, caching, logging)
- Code needs to be tested independently
- Code might be open-sourced later

❌ **Don't create a package when:**
- Code is app-specific infrastructure (database connection setup)
- Code is only used in one place
- Code is a simple utility (inline it or use a library)

### Package structure:

Every package should have:
```
packages/example/
├── src/
│   ├── index.ts           # Public API (barrel exports)
│   ├── example.module.ts  # NestJS module (if applicable)
│   ├── guards/            # Feature code...
│   ├── services/
│   └── utils/             # Internal utilities (not exported)
├── package.json
└── tsconfig.json
```

### Dependency rules:

```
Apps     →  Packages  (✅ Always allowed)
Packages →  Packages  (✅ Allowed with care)
Packages →  Apps      (❌ Never allowed)
Apps     →  Apps      (❌ Never allowed - use packages)
```

### Public API design:

```typescript
// ✅ Good: Organized exports by category
export * from './guards/auth.guard';
export * from './guards/roles.guard';
export * from './decorators/current-user.decorator';

// ❌ Bad: Export everything
export * from './guards';
export * from './decorators';
export * from './services';
export * from './utils';  // Exposes internals!
```

## Summary

**Package boundaries solve three critical problems:**

1. **Eliminate duplication** - One clear source for each feature
2. **Enable reusability** - Packages work across all apps
3. **Prevent coupling** - Clear dependency rules avoid spaghetti code

**Key decisions:**
- **No `common/` directories** - All shared code lives in packages
- **Naming convention** - `@xidoke/{domain}` for packages
- **Dependency direction** - Apps depend on packages, never the reverse
- **Explicit public APIs** - Only export what's meant to be used

With these boundaries in place, our monorepo scales cleanly. Adding new apps is trivial - just depend on existing packages. Refactoring packages is safe - internal changes don't break apps.

**Next:** We'll dive into database architecture and why we chose Prisma with Snowflake IDs.
