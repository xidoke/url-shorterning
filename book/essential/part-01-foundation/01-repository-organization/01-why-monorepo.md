# Chapter 1: Why Monorepo?

> **Reading Time**: ~15 minutes
> **Key Concepts**: Monorepo vs Polyrepo, pnpm workspaces, TurboRepo caching
> **Prerequisites**: Basic understanding of npm/yarn and project structure

---

## 🎯 The Problem

When building a production system, you quickly face a critical decision: **how do you organize your code?**

For our URL shortener, we knew we'd need:
- **Main API** (NestJS backend)
- **Database package** (Prisma schema + client)
- **Shared types** (TypeScript interfaces used everywhere)
- **Auth package** (JWT logic reused across services)
- **Future services** (workers for analytics, admin dashboard)

**The Challenge**: How do we structure this without creating maintenance hell?

### The Pain of Separate Repositories (Polyrepo)

Imagine this scenario with separate repos:

```
github.com/company/api
github.com/company/database
github.com/company/types
github.com/company/auth
```

**What happens when you need to make a change:**

1. Update a TypeScript interface in `types` repo
2. Bump version (v1.2.0 → v1.2.1)
3. Publish to npm registry
4. Update package.json in `api` repo
5. Update package.json in `auth` repo
6. Wait for CI to rebuild everything
7. Merge 3 separate PRs
8. Hope you didn't break compatibility

**Real-World Example:**
```typescript
// You want to add a field to User type:
// types/src/user.types.ts
export interface User {
  id: bigint;
  email: string;
  tier: UserTier;
  newField: string;  // ← Added this
}

// Now you need to:
// 1. Publish @company/types@1.2.1
// 2. Update API to use it
// 3. Update Auth to use it
// 4. Coordinate 3 releases
```

**The Problems:**
- ❌ **Slow feedback**: Wait for publish before testing changes
- ❌ **Version conflicts**: API uses v1.2.1, Auth uses v1.2.0
- ❌ **Breaking changes**: Hard to coordinate across repos
- ❌ **Duplicate code**: Copy-paste helpers instead of sharing
- ❌ **Complex CI**: Each repo has own pipeline

---

## 💡 The Solution: Monorepo

**Decision**: Put all code in a single repository with multiple packages.

```
url-shortener/              ← Single repo
├── apps/
│   └── api/                ← Deployable application
├── packages/
│   ├── database/           ← Shared package
│   ├── types/              ← Shared package
│   └── auth/               ← Shared package
```

**Why This Works:**

### 1. Atomic Changes

```typescript
// In a single PR, you can update:

// packages/types/src/user.types.ts
export interface User {
  id: bigint;
  email: string;
  newField: string;  // ← Add field
}

// packages/auth/src/token.service.ts
generateToken(user: User) {
  return {
    id: user.id,
    newField: user.newField  // ← Use immediately
  };
}

// apps/api/src/modules/users/users.service.ts
async getUser(id: bigint): Promise<User> {
  return this.prisma.user.findUnique({
    select: {
      id: true,
      email: true,
      newField: true  // ← Update here too
    }
  });
}

// ✅ One PR, guaranteed compatibility, instant feedback
```

### 2. Shared Code Without Publishing

```typescript
// Any package can import from any other:
import { PrismaService } from '@xidoke/database';
import { UserTier } from '@xidoke/types';
import { AuthGuard } from '@xidoke/auth';

// No npm publish needed!
// No version conflicts!
// Changes are instant!
```

### 3. Unified Tooling

```json
// Single set of tools for entire repo
{
  "devDependencies": {
    "typescript": "5.9.2",      // ← One TypeScript version
    "biome": "2.2.7",           // ← One linter
    "jest": "29.7.0"            // ← One test runner
  }
}
```

---

## 🏗️ Implementation

### Tool Stack

We chose **pnpm + TurboRepo**:

**pnpm** (Package Manager):
- Content-addressable storage (saves disk space)
- Strict dependency resolution (no phantom dependencies)
- Fast parallel downloads

**TurboRepo** (Build Orchestrator):
- Intelligent caching (never rebuild unchanged code)
- Parallel execution (build multiple packages simultaneously)
- Incremental builds (only rebuild what changed)

### Workspace Setup

**File**: `pnpm-workspace.yaml`
```yaml
packages:
  - apps/*      # All folders in apps/
  - packages/*  # All folders in packages/
```

This tells pnpm: "These are all part of the same workspace."

**File**: `package.json` (root)
```json
{
  "name": "@xidoke/url-shortener",
  "private": true,
  "scripts": {
    "build": "turbo run build",
    "dev": "turbo run dev",
    "test": "turbo run test"
  }
}
```

**File**: `turbo.json`
```json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],  // Build dependencies first
      "outputs": ["dist/**"]     // Cache these folders
    }
  }
}
```

### Package Structure

```
packages/database/
├── package.json          # Name: @xidoke/database
├── prisma/schema.prisma
└── src/index.ts          # Export PrismaClient

packages/types/
├── package.json          # Name: @xidoke/types
└── src/
    ├── user.types.ts
    └── link.types.ts

packages/auth/
├── package.json          # Name: @xidoke/auth
├── src/
│   ├── guards/
│   └── services/
└── package.json has:
    {
      "dependencies": {
        "@xidoke/database": "workspace:*",
        "@xidoke/types": "workspace:*"
      }
    }
```

**Key Concept**: `"workspace:*"` means "use the local version from this monorepo."

---

## 🚀 Development Workflow

### Adding a New Package

```bash
# 1. Create package
mkdir packages/rate-limit

# 2. Initialize
cd packages/rate-limit
pnpm init

# 3. Edit package.json
{
  "name": "@xidoke/rate-limit",
  "version": "0.0.0",
  "main": "./src/index.ts"
}

# 4. Install dependencies
pnpm install redis

# 5. Use in API
cd ../../apps/api
pnpm add @xidoke/rate-limit  # ← Automatically links workspace package!
```

### Making Changes

```bash
# Start dev mode (all packages watch for changes)
pnpm dev

# Edit packages/types/src/user.types.ts
# ↓ Auto-recompiled
# ↓ Dependent packages rebuild
# ↓ API server restarts
# ✅ See changes immediately
```

### Building for Production

```bash
# Build everything
pnpm build

# TurboRepo magic:
# First build: ~45 seconds
# Second build (no changes): ~0.1 seconds (cache hit!)
# Changed one package: ~8 seconds (only rebuild affected)
```

**TurboRepo Cache Example:**
```
$ turbo run build

 Tasks:    6 successful, 6 total
 Cached:   5 successful, 5 total  ← Reused from cache!
 Time:     0.2s >>> FULL TURBO     ← Lightning fast
```

---

## ⚠️ Mistakes We Made

### Mistake 1: Circular Dependencies

**What We Did:**
```typescript
// packages/auth/src/guards/auth.guard.ts
import { UsersService } from '@xidoke/api/users';  // ❌ Bad!

// apps/api/src/modules/users/users.service.ts
import { AuthGuard } from '@xidoke/auth';  // ❌ Circular!
```

**Why It Failed:**
- `@xidoke/auth` depends on `@xidoke/api`
- `@xidoke/api` depends on `@xidoke/auth`
- **Build loop**: Neither can build first!

**How We Fixed It:**
```typescript
// Auth package should NEVER import from apps
// Only apps import from packages

// packages/auth/ - no dependencies on apps ✅
// apps/api/ - can use packages/auth ✅
```

**Lesson**: Packages should be independent. Apps depend on packages, not the other way around.

### Mistake 2: Shared Code in Apps

**What We Did:**
```typescript
// apps/api/src/common/guards/auth.guard.ts
export class AuthGuard { }  // ❌ In app, not package

// Later wanted to use in workers:
// apps/workers/src/
// Can't import from apps/api!
```

**How We Fixed It:**
```bash
# Move to package
mv apps/api/src/common/guards packages/auth/src/guards

# Now both can use it:
import { AuthGuard } from '@xidoke/auth';  // ✅
```

**Lesson**: If code is shared, it belongs in `packages/`, not `apps/`.

See [ADR 004](../../../docs/decisions/004-common-directory-elimination.md) for our full decision to eliminate app-level `common/` directories.

### Mistake 3: No Package Boundaries

**What We Did:**
```typescript
// packages/auth/src/index.ts
export * from './guards';
export * from './services';
export * from './internal/secret-stuff';  // ❌ Exposing internals
```

**Why It Failed:**
- Other packages started depending on internal implementation
- Couldn't refactor without breaking everyone
- No clear API surface

**How We Fixed It:**
```typescript
// packages/auth/src/index.ts
// Only export public API
export { AuthGuard } from './guards/auth.guard';
export { AuthService } from './services/auth.service';
export type { JwtPayload } from './interfaces/jwt-payload';

// Internal files NOT exported
// Can refactor freely
```

**Lesson**: Treat workspace packages like published npm packages—have a clear, minimal public API.

---

## ✅ What We Learned

### Key Takeaway 1: Monorepo Isn't "All Code in One Folder"

**It's about**:
- ✅ Shared tooling and standards
- ✅ Atomic cross-package changes
- ✅ Fast development iteration
- ✅ Clear package boundaries

**It's NOT about**:
- ❌ Putting everything in `src/`
- ❌ Tight coupling between modules
- ❌ No separation of concerns

### Key Takeaway 2: pnpm + TurboRepo is Magic

**Build Time Comparison:**
```
Without TurboRepo:
  Change 1 file → Rebuild all 6 packages → 45 seconds

With TurboRepo:
  Change 1 file → Rebuild 1 package → 5 seconds
  No changes    → Cache hit         → 0.1 seconds
```

**The secret**: Content-based hashing. If inputs didn't change, outputs don't need to rebuild.

### Key Takeaway 3: Package Discipline Matters

**Rules we follow:**
1. **Apps never export**: Only packages export reusable code
2. **Packages are independent**: Don't import from apps
3. **Clear public API**: Explicit exports in `index.ts`
4. **Version together**: All packages at same version (no individual versioning)

---

## 📚 Best Practices

### 1. Naming Convention

```
@xidoke/database   ← Workspace namespace
@xidoke/types
@xidoke/auth
```

**Why `@xidoke/*`?**
- Clear distinction from npm packages
- Easy to grep: `import.*@xidoke`
- Prevents naming conflicts

### 2. Dependency Direction

```
┌─────────┐
│  Apps   │  ← Can depend on packages
└────┬────┘
     │
     ▼
┌─────────┐
│Packages │  ← Cannot depend on apps
└─────────┘
```

**Valid**:
```typescript
// apps/api → packages/auth ✅
import { AuthGuard } from '@xidoke/auth';
```

**Invalid**:
```typescript
// packages/auth → apps/api ❌
import { UsersService } from '@xidoke/api';
```

### 3. Build Pipeline

```bash
# Always build dependencies first
turbo run build

# TurboRepo handles this automatically via:
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"]  ← "^" means "dependencies first"
    }
  }
}
```

---

## 🔗 References

- **Architecture Decision**: [ADR 001: Monorepo](../../../docs/decisions/001-monorepo.md)
- **Package Cleanup**: [ADR 004: Common Directory Elimination](../../../docs/decisions/004-common-directory-elimination.md)
- **Source Code**:
  - [`/turbo.json`](../../../turbo.json) - Build configuration
  - [`/pnpm-workspace.yaml`](../../../pnpm-workspace.yaml) - Workspace setup
  - [`/package.json`](../../../package.json) - Root scripts
- **External Resources**:
  - [TurboRepo Documentation](https://turbo.build/repo/docs)
  - [pnpm Workspaces](https://pnpm.io/workspaces)
  - [Monorepo.tools](https://monorepo.tools/)

---

## ➡️ Next Steps

**In This Book:**
- **Next Chapter**: [Database Architecture](./02-database.md) - How we design the schema and use Prisma
- **Related**: [Chapter 15: Package Architecture](../part-06-organization/15-packages.md) - Deep dive on package boundaries

**In Practice:**
- Try creating a new workspace package
- Experiment with TurboRepo caching
- Review your package dependencies for circular refs

---

**Chapter Status**: ✅ Complete
**Last Updated**: 2025-10-28
**Next**: [Chapter 2 - Database Architecture](./02-database.md)
