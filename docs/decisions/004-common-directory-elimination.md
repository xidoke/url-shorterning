# ADR 004: Elimination of `common/` Directory in favor of Workspace Packages

**Status:** Accepted
**Date:** 2025-10-26
**Deciders:** Development Team
**Related:** [ADR 001: Monorepo](./001-monorepo.md)

---

## Context

During Sprint 1, we created a `apps/api/src/common/` directory containing shared utilities (guards, decorators, filters, interceptors, pipes). However, we also created dedicated workspace packages (`@xidoke/auth`, `@xidoke/rate-limit`, `@xidoke/api-standards`) with production-ready implementations.

This led to **duplication and confusion**:
- Placeholder code in `common/` vs production code in packages
- Developers unsure which to use
- Risk of divergence between implementations
- Maintenance overhead for dead code

**Files in `common/` directory:**
```
apps/api/src/common/
├── decorators/
│   └── user.decorator.ts        # Placeholder CurrentUser decorator
├── filters/
│   └── http-exception.filter.ts # Duplicate of @xidoke/api-standards
├── guards/
│   ├── auth.guard.ts             # Placeholder AuthGuard (always returns true)
│   └── rate-limit.guard.ts       # Placeholder RateLimitGuard (always returns true)
├── interceptors/
│   ├── logging.interceptor.ts    # App-specific HTTP logging
│   └── transform.interceptor.ts  # Duplicate of @xidoke/api-standards
└── pipes/
    └── validation.pipe.ts        # Unused, NestJS built-in is better
```

**Options Considered:**
1. **Keep both** - `common/` and workspace packages
2. **Merge into single package** - Create `@xidoke/common`
3. **Complete elimination** - Remove `common/`, enforce workspace packages
4. **Selective migration** - Move some to packages, keep app-specific in `common/`

---

## Decision

We chose **Option 3: Complete Elimination** of the `common/` directory.

All shared logic must live in workspace packages:
- **Auth & Authorization** → `@xidoke/auth`
- **Rate Limiting** → `@xidoke/rate-limit`
- **API Standards** → `@xidoke/api-standards`
- **Validation** → Use NestJS built-in `ValidationPipe`
- **App-specific infrastructure** → Move to `apps/api/src/infrastructure/`

---

## Rationale

### Why Complete Elimination?

#### 1. **Eliminates Duplication**

**Before:**
```typescript
// Option A: Use placeholder from common/
import { AuthGuard } from './common/guards/auth.guard';  // Always returns true!

// Option B: Use real implementation from package
import { AuthGuard } from '@xidoke/auth';  // JWT-based, production-ready
```

**After:**
```typescript
// Only one option - clear and correct
import { AuthGuard } from '@xidoke/auth';
```

#### 2. **Enforces Best Practices**

- **Single source of truth**: All shared code in packages
- **Reusability**: Packages can be used in workers, admin dashboard, etc.
- **Type safety**: Explicit exports, no internal access
- **Testing**: Test packages in isolation

#### 3. **Clearer Project Structure**

**Before (confusing):**
```
apps/api/src/
├── common/           # What goes here vs packages?
│   ├── guards/       # Is this production-ready?
│   └── decorators/   # Should I use this or @xidoke/auth?
├── infrastructure/
└── modules/
```

**After (clear):**
```
apps/api/src/
├── infrastructure/   # Infrastructure concerns (database, cache, monitoring)
└── modules/          # Feature modules (links, redirect, users)
```

#### 4. **Better Than Alternatives**

**Option 1 (Keep both):**
- ❌ Confusion: Which to use?
- ❌ Drift: Implementations diverge over time
- ❌ Maintenance: Update two places

**Option 2 (Merge into @xidoke/common):**
- ❌ Becomes monolithic
- ❌ All apps depend on everything
- ❌ Violates single responsibility principle

**Option 4 (Selective migration):**
- ❌ Still has confusion about boundaries
- ❌ What's "app-specific" vs "shared"?
- ❌ Arbitrary decisions

---

## Implementation

### Migration Steps

#### Step 1: Identify Redundant Files
- `user.decorator.ts` → Redundant, use `@xidoke/auth` `CurrentUser`
- `auth.guard.ts` → Placeholder, use `@xidoke/auth` `AuthGuard`
- `rate-limit.guard.ts` → Placeholder, use `@xidoke/rate-limit` `RateLimitGuard`
- `http-exception.filter.ts` → Duplicate, use `@xidoke/api-standards`
- `transform.interceptor.ts` → Duplicate, use `@xidoke/api-standards`
- `validation.pipe.ts` → Unused, use NestJS built-in

#### Step 2: Move App-Specific Code
- `logging.interceptor.ts` → `infrastructure/monitoring/logging.interceptor.ts`
  - **Reason**: HTTP logging is observability infrastructure, not shared code

#### Step 3: Delete Redundant Code
```bash
rm -rf apps/api/src/common/
```

#### Step 4: Update Imports
```typescript
// apps/api/src/main.ts
- import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
+ import { LoggingInterceptor } from './infrastructure/monitoring/logging.interceptor';
```

#### Step 5: Verify
```bash
pnpm check-types  # ✅ PASSED
pnpm test         # ✅ PASSED
pnpm build        # ✅ PASSED
```

---

## Consequences

### Positive ✅

1. **No more confusion**: Clear where all shared code lives (workspace packages)
2. **Enforced reusability**: Can't accidentally create app-specific copies
3. **Better testing**: Packages tested independently
4. **Cleaner structure**: `infrastructure/` and `modules/` with clear boundaries
5. **Faster onboarding**: New developers see clear package structure
6. **No drift**: Single implementation of each feature

### Negative ⚠️

1. **More packages to maintain**: But this is by design (monorepo benefit)
2. **Need discipline**: Developers must resist creating `common/` again
3. **Import paths slightly longer**: But more explicit

### Neutral

- Need to be clear about when to create a package vs infrastructure code
- Team needs to understand workspace packages concept

---

## Decision Matrix

| Feature | common/ | Workspace Package | Winner |
|---------|---------|-------------------|--------|
| Reusability | ❌ API only | ✅ All apps | Package |
| Type Safety | ⚠️ Internal | ✅ Explicit exports | Package |
| Testing | ⚠️ With app | ✅ Independent | Package |
| Clarity | ❌ Ambiguous | ✅ Clear purpose | Package |
| Duplication Risk | ❌ High | ✅ Low | Package |
| Maintenance | ❌ Two places | ✅ One place | Package |

**Result**: Workspace packages win on all criteria.

---

## Guidelines for Future

### When to create a workspace package:
- ✅ Code will be used by multiple apps (API, workers, admin)
- ✅ Code represents a distinct domain (auth, rate-limit, api-standards)
- ✅ Code needs independent testing
- ✅ Code should be versioned separately (future)

### When to use `infrastructure/`:
- ✅ App-specific infrastructure (database connection, cache setup)
- ✅ Monitoring and observability (health checks, logging)
- ✅ App initialization logic

### When to use `modules/`:
- ✅ Feature-specific code (links, redirect, users)
- ✅ Domain logic
- ✅ Controllers, services, repositories

### ❌ Never create:
- `common/`, `shared/`, `utils/` directories in apps
- Use workspace packages instead!

---

## Examples

### ✅ Correct: Using Workspace Packages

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
    // Implementation
    return ApiResponse.success(data);
  }
}
```

### ❌ Wrong: Creating common/ Directory

```typescript
// ❌ DON'T DO THIS
// apps/api/src/common/utils/string-helper.ts

// ✅ DO THIS INSTEAD
// packages/utils/src/string-helper.ts (if truly shared)
// OR inline if only used once
```

---

## Migration Checklist

- [x] Audit all files in `common/`
- [x] Identify redundant files (already in packages)
- [x] Identify app-specific files (move to infrastructure)
- [x] Identify truly shared files (should be in packages already)
- [x] Update imports in `main.ts`
- [x] Delete `common/` directory
- [x] Run type checking
- [x] Run tests
- [x] Run build
- [x] Update documentation

---

## Comparison with Industry Patterns

### NestJS Recommended Structure

NestJS docs recommend:
```
src/
├── common/        # They use this!
├── modules/
└── main.ts
```

**Why we differ:**
- ✅ **Monorepo context**: We have workspace packages for sharing
- ✅ **Multiple apps**: Need true reusability across API, workers, etc.
- ✅ **Clearer boundaries**: Infrastructure vs modules vs packages
- ✅ **Scalability**: As project grows, `common/` becomes dumping ground

### Our Improvement:
```
packages/                    # Shared across all apps
├── auth/
├── rate-limit/
└── api-standards/

apps/api/src/
├── infrastructure/          # App-specific infra
│   ├── database/
│   ├── cache/
│   └── monitoring/
└── modules/                 # Feature modules
    ├── links/
    ├── redirect/
    └── users/
```

**Benefit**: Scales to multiple apps without `common/` becoming monolithic.

---

## Monitoring

### Success Metrics

- ✅ No `common/` directory exists in any app
- ✅ All shared code in workspace packages
- ✅ All apps using same package versions
- ✅ No duplicate implementations

### Code Review Checklist

When reviewing PRs:
- [ ] Does it create a `common/` or `shared/` directory? → Reject
- [ ] Does it duplicate code from packages? → Suggest using package
- [ ] Is new shared code in a package? → Approve
- [ ] Is app-specific code in `infrastructure/` or `modules/`? → Approve

---

## Rollback Plan

If we need to revert (unlikely):

1. **Restore from git:**
   ```bash
   git checkout HEAD~1 -- apps/api/src/common/
   ```

2. **Update imports:**
   ```bash
   # Revert main.ts import
   ```

3. **Reasoning for rollback:**
   - If workspace packages prove too complex
   - If team struggles with package concept
   - If build times increase significantly (unlikely)

**Note**: No rollback needed so far. Decision validated by successful migration.

---

## References

- [NestJS Project Structure](https://docs.nestjs.com/first-steps)
- [Monorepo Best Practices](https://monorepo.tools/)
- [ADR 001: Monorepo Architecture](./001-monorepo.md)
- [Refactoring Plan](../planning/REFACTORING-PLAN.md)

---

## Review Schedule

- **Next Review:** After Sprint 2 completion (2 weeks)
- **Trigger for Review:**
  - If team requests `common/` directory
  - If duplicate code appears across apps
  - If package management becomes burden

---

**Last Updated:** 2025-10-26
**Status:** ✅ Implemented and Verified
**Impact:** High - Affects all future development patterns
