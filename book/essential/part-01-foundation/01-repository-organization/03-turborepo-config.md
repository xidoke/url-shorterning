# Section 1.3: TurboRepo Configuration

> **Reading Time**: ~12 minutes
> **Prerequisites**: [Section 1.2 - pnpm Workspaces](./02-pnpm-setup.md)
> **Key Concepts**: Task orchestration, caching, dependency ordering

---

## 🎯 The Problem

You have a monorepo with pnpm workspaces. Packages are linked. Great! But now:

**Problem 1: Build Order**
```bash
# You need to build packages in correct order:
packages/database → packages/types → packages/auth → apps/api

# If you build in wrong order, it fails:
apps/api (needs @xidoke/auth) → @xidoke/auth not built yet → ERROR!
```

**Problem 2: Redundant Rebuilds**
```bash
# You change ONE file in packages/types
# But rebuild EVERYTHING (6 packages) → wastes 45 seconds

# You want: Only rebuild packages/types + dependents → 8 seconds
```

**Problem 3: No Caching**
```bash
# You run build twice with NO changes
# Build #1: 45 seconds
# Build #2: 45 seconds (again!) → should be instant!
```

---

## 💡 The Solution: TurboRepo

**TurboRepo** is a build orchestrator that:
- ✅ Builds packages in correct order automatically
- ✅ Only rebuilds what changed (incremental)
- ✅ Caches outputs (instant rebuilds when no changes)
- ✅ Runs tasks in parallel when possible

**Result**: 45-second builds → 0.1 seconds on cache hit!

---

## 🏗️ Configuration

### Step 1: Install TurboRepo

```bash
# Already installed in devDependencies
pnpm add -D turbo

# Verify
turbo --version  # 2.5.8
```

### Step 2: Create `turbo.json`

**File**: `turbo.json` (root of repository)

```json
{
  "$schema": "https://turborepo.com/schema.json",
  "ui": "tui",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$", ".env*"],
      "outputs": ["dist/**", ".next/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "test": {
      "dependsOn": ["build"],
      "cache": true
    }
  }
}
```

**What this means:**

**`"ui": "tui"`** - Use terminal UI (pretty output)

**`"build"` task:**
- `"dependsOn": ["^build"]` - Build dependencies first (the `^` means "dependencies")
- `"inputs"` - Files that affect build (source code, .env files)
- `"outputs"` - Folders to cache (dist, .next)

**`"dev"` task:**
- `"cache": false` - Don't cache (always run fresh)
- `"persistent": true` - Keep running (don't exit)

**`"test"` task:**
- `"dependsOn": ["build"]` - Build first, then test
- `"cache": true` - Cache test results

---

## 🚀 Running Tasks

### Basic Commands

```bash
# Build all packages
turbo run build

# Run dev mode (all packages watch for changes)
turbo run dev

# Run tests
turbo run test
```

### Understanding `dependsOn`

**Example**: Building our monorepo

```json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"]  // ← "^" means dependencies first
    }
  }
}
```

**Execution order:**

```
Step 1: Build packages with NO dependencies
  → packages/database
  → packages/types

Step 2: Build packages that depend on Step 1
  → packages/auth (needs database, types)
  → packages/rate-limit (needs types)

Step 3: Build packages that depend on Step 2
  → apps/api (needs auth, database, types, rate-limit)

All automatic! TurboRepo figures it out.
```

### With Specific Package

```bash
# Build only API + its dependencies
turbo run build --filter=@xidoke/api...

# What TurboRepo does:
# 1. Find what @xidoke/api depends on (auth, database, types)
# 2. Build those first
# 3. Then build @xidoke/api
```

---

## 💾 Caching

### How It Works

**First build:**
```bash
$ turbo run build

✓ @xidoke/database:build         3.2s
✓ @xidoke/types:build             2.1s
✓ @xidoke/auth:build              5.7s
✓ @xidoke/api:build              12.3s

Tasks:    4 successful, 4 total
Cached:   0 successful, 0 total
Time:     23.3s
```

**Second build (no changes):**
```bash
$ turbo run build

✓ @xidoke/database:build         0.1s (CACHED)
✓ @xidoke/types:build            0.1s (CACHED)
✓ @xidoke/auth:build             0.1s (CACHED)
✓ @xidoke/api:build              0.1s (CACHED)

Tasks:    4 successful, 4 total
Cached:   4 successful, 4 total  ← All from cache!
Time:     0.4s >>> FULL TURBO
```

**Changed one file in types:**
```bash
$ echo "// change" >> packages/types/src/index.ts
$ turbo run build

✓ @xidoke/database:build         0.1s (CACHED)
✓ @xidoke/types:build            2.3s  ← Rebuilt
✓ @xidoke/auth:build             5.9s  ← Rebuilt (depends on types)
✓ @xidoke/api:build             12.1s  ← Rebuilt (depends on auth)

Tasks:    4 successful, 4 total
Cached:   1 successful, 4 total  ← Only database cached
Time:     20.3s
```

**Smart!** Only rebuilds affected packages.

### What Gets Cached?

**Inputs** (files TurboRepo watches):
- All source files (`src/**/*.ts`)
- Config files (`tsconfig.json`, `package.json`)
- Environment files (`.env*`)

**Outputs** (what TurboRepo caches):
- Build artifacts (`dist/**`, `.next/**`)
- Anything specified in `"outputs": [...]`

**Cache Key**: Hash of all inputs
```
inputs = [src/index.ts, src/auth.ts, package.json, tsconfig.json]
hash = sha256(inputs) = "abc123def456"

Cache location: .turbo/cache/abc123def456/
```

If inputs don't change → hash stays same → cache hit!

---

## 📊 Cache Verification

### Check Cache Status

```bash
# Build with summary
turbo run build --summarize

# Output shows:
# - What was cached
# - What was rebuilt
# - Cache hit rate
```

### View Cache Folder

```bash
$ ls .turbo/cache/
abc123def456/  ← Cache entry for specific hash
def789ghi012/
jkl345mno678/

$ ls .turbo/cache/abc123def456/
dist/          ← Cached output
.turbo/        ← Metadata
```

### Force Rebuild (Ignore Cache)

```bash
# Rebuild everything, ignore cache
turbo run build --force

# Use case: Debugging cache issues
```

---

## ⚙️ Common Patterns

### Pattern 1: Persistent Tasks (dev mode)

```json
{
  "tasks": {
    "dev": {
      "cache": false,      // Don't cache (always fresh)
      "persistent": true   // Keep running
    }
  }
}
```

**Use case**: Development servers that watch for changes

### Pattern 2: Tasks with Dependencies

```json
{
  "tasks": {
    "test": {
      "dependsOn": ["build"],  // Build before test (no ^)
      "cache": true
    }
  }
}
```

**`dependsOn: ["build"]`** (no `^`) means:
- Run `build` in SAME package first
- Then run `test`

### Pattern 3: Environment-Aware Builds

```json
{
  "tasks": {
    "build": {
      "inputs": ["$TURBO_DEFAULT$", ".env*"],  // Include .env files
      "outputs": ["dist/**"]
    }
  }
}
```

**Why**: If `.env` changes, rebuild (different config = different output)

---

## ⚠️ Common Mistakes

### Mistake 1: Forgetting to Specify Outputs

```json
// ❌ Wrong: No outputs
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"]
      // Missing: "outputs": ["dist/**"]
    }
  }
}
```

**Problem**: TurboRepo doesn't know what to cache!

**Fix**:
```json
// ✅ Correct
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]  // ← Cache this folder
    }
  }
}
```

### Mistake 2: Caching Dev Mode

```json
// ❌ Wrong: Caching persistent tasks
{
  "tasks": {
    "dev": {
      "cache": true,      // Bad idea!
      "persistent": true
    }
  }
}
```

**Problem**: Dev mode never exits, cache never saves

**Fix**:
```json
// ✅ Correct
{
  "tasks": {
    "dev": {
      "cache": false,     // Don't cache
      "persistent": true
    }
  }
}
```

### Mistake 3: Wrong `dependsOn` Syntax

```json
// ❌ Wrong: Missing "^"
{
  "tasks": {
    "build": {
      "dependsOn": ["build"]  // Circular! Depends on itself
    }
  }
}
```

**Fix**:
```json
// ✅ Correct
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"]  // "^" means dependencies
    }
  }
}
```

---

## ✅ Verification

### Test Cache is Working

```bash
# 1. Clean build
rm -rf packages/*/dist apps/*/dist .turbo/cache
turbo run build
# Note the time (e.g., 23 seconds)

# 2. No changes, rebuild
turbo run build
# Should be <1 second (all cached)

# 3. Change one file
echo "// test" >> packages/types/src/index.ts
turbo run build
# Should only rebuild types + dependents (~15 seconds)
```

### Expected Output

```bash
$ turbo run build

 Tasks:    4 successful, 4 total
 Cached:   4 successful, 4 total  ← All cached!
 Time:     0.3s >>> FULL TURBO   ← Lightning fast

 FULL TURBO = 100% cache hit
```

---

## 📚 Advanced Features (Preview)

### Remote Caching

```bash
# Share cache across team/CI
turbo login
turbo link

# Now cache shared with team!
# Developer A builds → cache saved
# Developer B builds → instant (uses A's cache)
```

**Covered in**: Deep Dive version

### Parallel Execution

TurboRepo runs independent tasks in parallel automatically:

```
┌─────────┐  ┌─────────┐
│database │  │  types  │  ← Run in parallel
└────┬────┘  └────┬────┘
     └──────┬─────┘
            ▼
       ┌────────┐
       │  auth  │         ← Waits for both
       └────┬───┘
            ▼
       ┌────────┐
       │  api   │         ← Waits for auth
       └────────┘
```

---

## 🔗 References

- **Source Code**: [`/turbo.json`](../../../../turbo.json)
- **Scripts**: [`/package.json`](../../../../package.json#L6-L7) - turbo commands
- **Cache**: `/.turbo/cache/` - cached outputs
- **External Resources**:
  - [TurboRepo Documentation](https://turbo.build/repo/docs)
  - [Task Configuration](https://turbo.build/repo/docs/reference/configuration)

---

## ➡️ Next Steps

**In This Book:**
- **Next Section**: [1.4 - Package Boundaries](./04-package-boundaries.md) - Organize packages correctly
- **Deep Dive**: Read deep-dive version for caching internals and remote caching

**In Practice:**
- Run `turbo run build` and observe cache hits
- Try changing files and see what rebuilds
- Experiment with `--filter` flags

---

**Section Status**: ✅ Complete
**Part**: Part I - Foundation Architecture
**Topic**: 1. Repository Organization
**Last Updated**: 2025-10-28
**Next**: [Section 1.4 - Package Boundaries](./04-package-boundaries.md)
