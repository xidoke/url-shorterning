# Section 1.2: pnpm Workspaces Setup

> **Reading Time**: ~10 minutes
> **Prerequisites**: [Section 1.1 - Why Monorepo?](./01-why-monorepo.md)
> **Key Concepts**: pnpm installation, workspace protocol, package linking

---

## 🎯 The Problem

You've decided on a monorepo. Now you need a package manager that:
- ✅ Handles multiple packages in one repo
- ✅ Shares dependencies efficiently (no duplication)
- ✅ Links local packages automatically
- ✅ Is fast and reliable

**Traditional npm/yarn** can work, but they're **slow** and **waste disk space**.

---

## 💡 The Solution: pnpm Workspaces

**pnpm** (performant npm) is a drop-in replacement for npm that's:
- **3x faster** at installs
- **Uses 60% less disk space**
- **Strict by design** (prevents phantom dependencies)
- **Built-in workspace support**

### Why pnpm Over npm/yarn?

**Quick Comparison:**

| Feature | npm | yarn | pnpm |
|---------|-----|------|------|
| Install speed | Baseline | 1.5x faster | 3x faster |
| Disk usage | 1.2 GB | 1.1 GB | 450 MB |
| Workspace support | Yes (v7+) | Yes | Yes (native) |
| Strict mode | No | Optional | Default |
| Hoisting | Yes | Yes | No (symlinks) |

**The Winner**: pnpm saves time AND disk space.

---

## 🏗️ Implementation

### Step 1: Install pnpm Globally

```bash
# Using npm
npm install -g pnpm@latest

# Or using Corepack (Node.js 16.13+)
corepack enable
corepack prepare pnpm@latest --activate

# Verify installation
pnpm --version  # Should show 10.x.x
```

**Why Corepack?**
- Automatically uses correct pnpm version per project
- No global install needed
- Version pinned in `package.json`

### Step 2: Create Workspace Configuration

**File**: `pnpm-workspace.yaml` (root of repository)

```yaml
packages:
  - 'apps/*'      # All folders in apps/ are packages
  - 'packages/*'  # All folders in packages/ are packages
```

**That's it!** This tells pnpm: "Scan these folders for packages."

### Step 3: Understand Package Discovery

When you run `pnpm install`, pnpm:

1. **Scans** `apps/*` and `packages/*`
2. **Finds** all folders with `package.json`
3. **Reads** dependencies from each package
4. **Installs** dependencies (shared where possible)
5. **Links** workspace packages to each other

**Example:**

```
url-shortener/
├── pnpm-workspace.yaml
├── packages/
│   ├── auth/
│   │   └── package.json   ← pnpm finds this
│   └── database/
│       └── package.json   ← pnpm finds this
└── apps/
    └── api/
        └── package.json   ← pnpm finds this
```

Result: 3 packages discovered automatically.

---

## 🔗 The Workspace Protocol

### Using Local Packages

**Before (without workspace):**
```json
{
  "dependencies": {
    "@xidoke/auth": "^1.0.0"  // ← Needs to be published to npm
  }
}
```

**After (with workspace):**
```json
{
  "dependencies": {
    "@xidoke/auth": "workspace:*"  // ← Uses local version!
  }
}
```

### What `workspace:*` Means

- **Development**: Symlink to `../../packages/auth`
- **Publishing**: Auto-replaced with actual version (e.g., `^1.0.0`)
- **Always latest**: Changes in `packages/auth` immediately available

### How Linking Works

```bash
# After pnpm install:
apps/api/node_modules/
└── @xidoke/
    └── auth -> ../../../packages/auth  # ← Symlink!

# Not a copy, a link!
# Changes to packages/auth seen immediately in apps/api
```

---

## 🚀 Common pnpm Commands

### Installing Dependencies

```bash
# Install all dependencies (entire workspace)
pnpm install

# Add dependency to specific package
pnpm --filter=@xidoke/api add express

# Add workspace package as dependency
cd apps/api
pnpm add @xidoke/auth  # ← Auto-detects workspace package!
```

### Running Scripts

```bash
# Run script in all packages
pnpm -r run build  # -r = recursive

# Run script in specific package
pnpm --filter=@xidoke/api dev

# Run in package + dependencies
pnpm --filter=@xidoke/api... build  # ← Builds auth, database first
```

### Checking Workspace

```bash
# List all workspace packages
pnpm list --depth=0

# Show dependency tree
pnpm list --depth=1

# Check which packages depend on X
pnpm why express
```

---

## ⚠️ Common Mistakes

### Mistake 1: Forgetting to Install After Adding Package

```bash
# Added new package to packages/
mkdir packages/logger

# ❌ Forgot to run install
cd apps/api
pnpm add @xidoke/logger  # ← Error: package not found!

# ✅ Fix: Install first
cd ../..
pnpm install  # ← Discovers new package
cd apps/api
pnpm add @xidoke/logger  # ← Works now!
```

**Lesson**: Run `pnpm install` at root after adding new packages.

### Mistake 2: Using npm Instead of pnpm

```bash
# ❌ Wrong
npm install  # ← Ignores workspace protocol!

# ✅ Correct
pnpm install
```

**Why this matters**: npm doesn't understand `workspace:*` and will fail.

### Mistake 3: Not Using Filters

```bash
# ❌ Slow (builds everything)
pnpm -r run build

# ✅ Fast (builds only what's needed)
pnpm --filter=@xidoke/api... build  # ← Only api + dependencies
```

**Lesson**: Use `--filter` to save time.

---

## 📚 Advanced Configuration

### Ignoring Build Dependencies

**File**: `pnpm-workspace.yaml`

```yaml
packages:
  - 'apps/*'
  - 'packages/*'

# Don't build these (they're native or pre-built)
ignoredBuiltDependencies:
  - '@prisma/client'
  - '@prisma/engines'
  - 'bcrypt'
```

**Why?**
- Native modules like `bcrypt` need native compilation
- Prisma generates code, doesn't need building
- Skipping saves time and prevents errors

### Only Build When Needed

```yaml
onlyBuiltDependencies:
  - '@nestjs/core'
```

**Why?**
- Build NestJS only when installing (not on every change)
- Reduces rebuild overhead

---

## ✅ Verification

### Check Setup is Working

```bash
# 1. Install dependencies
pnpm install

# Expected output:
# Lockfile is up to date, resolution step is skipped
# Packages: +847
# Progress: resolved 847, reused 847, downloaded 0, added 847, done

# 2. Verify workspace packages are linked
ls -la apps/api/node_modules/@xidoke/auth
# Should show: auth -> ../../../../packages/auth

# 3. Test a change
echo "// test" >> packages/auth/src/index.ts
cd apps/api
pnpm dev  # ← Should see change immediately (no reinstall needed)
```

---

## 🔗 References

- **Source Code**: [`/pnpm-workspace.yaml`](../../../../pnpm-workspace.yaml)
- **Package Examples**:
  - [`packages/auth/package.json`](../../../../packages/auth/package.json#L25-L27) - workspace dependencies
  - [`apps/api/package.json`](../../../../apps/api/package.json) - consuming workspace packages
- **External Resources**:
  - [pnpm Workspaces Documentation](https://pnpm.io/workspaces)
  - [pnpm CLI Reference](https://pnpm.io/cli/add)

---

## ➡️ Next Steps

**In This Book:**
- **Next Section**: [1.3 - TurboRepo Configuration](./03-turborepo-config.md) - Add caching and task orchestration
- **Related**: [1.4 - Package Boundaries](./04-package-boundaries.md) - Structure your packages correctly

**In Practice:**
- Try adding a new workspace package
- Experiment with `--filter` commands
- Check your `node_modules` for symlinks

---

**Section Status**: ✅ Complete
**Part**: Part I - Foundation Architecture
**Topic**: 1. Repository Organization
**Last Updated**: 2025-10-28
**Next**: [Section 1.3 - TurboRepo Configuration](./03-turborepo-config.md)
