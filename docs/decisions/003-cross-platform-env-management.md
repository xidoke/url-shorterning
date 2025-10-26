# ADR 003: Cross-Platform Environment Variable Management

**Status:** Accepted
**Date:** 2025-10-26
**Decision Makers:** Development Team
**Related:** [ADR 001: Monorepo Structure](./001-monorepo.md)

## Context

In our Turborepo monorepo, we need to share environment variables (`.env`) across multiple packages and apps. The primary challenge is that:

1. **Prisma CLI** requires a `.env` file in the same directory or parent directories of `prisma/schema.prisma`
2. **NestJS apps** can programmatically load `.env` from any path using `dotenv`
3. We want **cross-platform compatibility** (Windows, Mac, Linux)
4. We want a **single source of truth** for environment variables

### Initial Approach: Symlink ❌

Previously, we used a symlink from `packages/database/.env` → `../../.env`:

```bash
ln -s ../../.env packages/database/.env
```

**Problems:**
- ❌ **Windows compatibility issues**: Requires Administrator privileges or Developer Mode
- ❌ **Git clone issues**: Symlinks don't work reliably across platforms in Git
- ❌ **Developer experience**: Team members need to manually create symlinks or run setup scripts
- ❌ **CI/CD complexity**: Different behavior on different OS runners

### Requirements

1. ✅ Cross-platform (Windows, Mac, Linux)
2. ✅ Single source of truth (root `.env`)
3. ✅ Works with Prisma CLI (`pnpm db:generate`, `pnpm db:migrate`)
4. ✅ Works with NestJS apps
5. ✅ Automatic sync after `pnpm install`
6. ✅ Developer-friendly (minimal manual steps)

## Decision

**We will use a setup script (`scripts/setup-env.js`) that copies `.env` to packages that need it.**

### Implementation

1. **Setup Script** ([scripts/setup-env.js](../../scripts/setup-env.js)):
   ```javascript
   // Copies root .env to packages/database/.env
   // Cross-platform Node.js script using fs.copyFileSync()
   ```

2. **Automatic Execution**:
   ```json
   // package.json
   {
     "scripts": {
       "setup:env": "node scripts/setup-env.js",
       "postinstall": "pnpm setup:env"  // Auto-run after install
     }
   }
   ```

3. **Git Ignore**:
   ```gitignore
   # .gitignore
   .env
   packages/**/.env
   apps/**/.env
   ```

### How It Works

```bash
# Developer workflow
pnpm install              # Automatically runs setup:env via postinstall
# → Creates packages/database/.env as a COPY (not symlink)

# When .env changes
pnpm setup:env            # Manually sync changes
```

## Alternatives Considered

### Option 1: Turborepo globalEnv ❌

```json
// turbo.json
{
  "globalEnv": ["DATABASE_URL"],
  "globalDotEnv": [".env"]
}
```

**Why Rejected:**
- ⚠️ Only works with `turbo run` commands
- ❌ Doesn't work with `pnpm --filter` or direct package commands
- ❌ Prisma CLI doesn't read Turborepo's env injection
- ❌ Requires running all commands through Turbo (invasive)

### Option 2: dotenv-cli Wrapper ❌

```json
{
  "scripts": {
    "db:generate": "dotenv -e ../../.env -- prisma generate"
  }
}
```

**Why Rejected:**
- ❌ Adds dependency to every package
- ❌ Verbose script definitions
- ❌ Team members need to remember to use wrapper
- ❌ Doesn't work with Prisma's automatic `.env` discovery

### Option 3: Multiple `.env` Files ❌

Have separate `.env` files in each package/app.

**Why Rejected:**
- ❌ **Sync issues**: DATABASE_URL out of sync between packages
- ❌ Violates "single source of truth" principle
- ❌ Developer confusion about which `.env` to edit
- ❌ Increased risk of committing secrets

### Option 4: Keep Symlinks with Setup Script ❌

Use symlinks but auto-create them via setup script.

**Why Rejected:**
- ❌ Still has Windows compatibility issues
- ❌ Git behavior differs across platforms
- ❌ Symlinks can break in CI/CD pipelines
- ✅ **Copy approach is simpler and more reliable**

## Consequences

### Positive ✅

- **Cross-platform**: Works identically on Windows, Mac, Linux
- **Automatic**: Runs after `pnpm install` via postinstall hook
- **Prisma compatible**: CLI finds `.env` in `packages/database/`
- **Single source of truth**: Root `.env` is the only file to edit
- **Git-friendly**: All `.env` copies are ignored, only `.env.example` tracked
- **Simple to understand**: Developers just run `pnpm install` or `pnpm setup:env`

### Negative ❌

- **Manual sync required**: After editing root `.env`, must run `pnpm setup:env`
- **Disk space**: Multiple copies of `.env` (negligible ~1KB each)
- **Not real-time**: Changes don't propagate until script runs

### Mitigations

**For manual sync issue:**
1. Document clearly in `.env` file header:
   ```bash
   # After editing this file, run: pnpm setup:env
   ```

2. Add pre-commit hook (optional):
   ```bash
   # .husky/pre-commit
   pnpm setup:env
   ```

3. CI/CD always runs `pnpm install` which triggers setup

**For real-time sync (advanced):**
- Could use `chokidar` to watch root `.env` and auto-copy on change
- Not implemented due to added complexity

## Migration Guide

### For Existing Repositories

```bash
# 1. Remove symlinks
rm packages/database/.env

# 2. Run new setup script
pnpm setup:env

# 3. Verify Prisma CLI works
cd packages/database
pnpm db:generate  # Should load from copied .env
```

### For New Developers

```bash
# Just clone and install - setup:env runs automatically!
git clone <repo>
pnpm install      # → Automatically copies .env.example to .env
                  # → Automatically copies .env to packages/database/.env
```

## Monitoring and Maintenance

### Check if `.env` is in sync

```bash
# Compare root vs package .env
diff .env packages/database/.env
```

### Force re-sync all packages

```bash
pnpm setup:env
```

### Add new package that needs `.env`

Edit `scripts/setup-env.js`:
```javascript
const PACKAGES_NEEDING_ENV = [
  'packages/database',
  'packages/your-new-package',  // Add here
];
```

## Related Decisions

- [ADR 001: Monorepo Structure](./001-monorepo.md) - Turborepo workspace setup
- [ADR 002: Build Tool Evaluation](./002-build-tool-evaluation-swc-vs-tsup.md) - Cross-platform considerations

## References

- [Prisma Environment Variables](https://www.prisma.io/docs/guides/development-environment/environment-variables)
- [Turborepo Environment Variables](https://turbo.build/repo/docs/core-concepts/monorepos/environment-variables)
- [Node.js fs.copyFileSync()](https://nodejs.org/api/fs.html#fscopyfilesyncsrc-dest-mode)
- [Windows Symlink Issues](https://github.com/git-for-windows/git/wiki/Symbolic-Links)

---

**Last Updated:** 2025-10-26
**Reviewers:** Development Team
**Next Review:** When adding new packages that need `.env`
