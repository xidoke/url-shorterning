# Environment Variables Setup Guide

## Overview

This project uses a **cross-platform** environment variable management system that works reliably on Windows, Mac, and Linux.

## How It Works

```
┌─────────────────┐
│   .env (root)   │  ← SINGLE SOURCE OF TRUTH
│  (edit here!)   │
└────────┬────────┘
         │
         │ pnpm setup:env (auto-copy)
         │
         ├─────────────────────┬─────────────────────┐
         ▼                     ▼                     ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ apps/api/        │  │packages/database/│  │ (future packages)│
│ (loads via code) │  │  .env (copy)     │  │                  │
└──────────────────┘  └──────────────────┘  └──────────────────┘
```

### Why This Approach?

- ✅ **Cross-platform**: No symlinks (Windows compatibility)
- ✅ **Automatic**: Runs via `postinstall` hook
- ✅ **Single source**: Edit only root `.env`
- ✅ **Prisma-compatible**: CLI finds `.env` in database package
- ✅ **Git-safe**: All `.env` files ignored except `.env.example`

## Quick Start

### First Time Setup

```bash
# 1. Clone repository
git clone <repo-url>

# 2. Install dependencies (automatically sets up .env)
pnpm install
# → Creates .env from .env.example
# → Copies .env to packages/database/.env

# 3. Edit root .env with your values
nano .env  # or use your editor

# 4. Sync changes to packages
pnpm setup:env
```

### Daily Workflow

```bash
# Edit environment variables
nano .env

# Sync to packages (IMPORTANT!)
pnpm setup:env

# Verify Prisma reads correct values
cd packages/database
pnpm db:generate
```

## Environment Variables Reference

### Application

```bash
NODE_ENV=development          # Environment: development|production|test
PORT=3000                     # API server port
BASE_URL=http://localhost:3000 # Public URL for short links
```

### Database

```bash
# Local PostgreSQL
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/urlshortener?schema=public"

# Or Prisma Accelerate (production)
DATABASE_URL="prisma+postgres://accelerate.prisma-data.net/?api_key=..."
```

### Snowflake ID Generator

```bash
REGION_ID=0   # 0-7 (data center region)
WORKER_ID=0   # 0-1023 (instance ID)
```

### CORS

```bash
CORS_ORIGIN=*  # Allowed origins (use specific domains in production)
```

### JWT (Sprint 3 - Implemented ✅)

```bash
JWT_SECRET=your-secret-key-here  # Strong random string
JWT_EXPIRES_IN=15m               # Access token expiration
```

### Redis (Sprint 4 - Planned)

```bash
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=              # Optional
```

### Kafka (Future)

```bash
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=url-shortener
KAFKA_GROUP_ID=url-shortener-group
```

## Commands

### Setup Script

```bash
# Manual run (after editing .env)
pnpm setup:env

# Run from root package.json
node scripts/setup-env.js
```

### Verify Setup

```bash
# Check if .env files are in sync
diff .env packages/database/.env

# Test Prisma CLI reads correct DATABASE_URL
cd packages/database
pnpm db:generate

# Test API loads correct environment
cd apps/api
pnpm dev
# Should log: "Database: Connected"
```

## Troubleshooting

### Problem: Prisma can't connect to database

**Symptom:**
```
Error: P1001: Can't reach database server
```

**Solution:**
```bash
# 1. Check if .env exists in database package
ls -la packages/database/.env

# 2. If not, run setup script
pnpm setup:env

# 3. Verify DATABASE_URL is correct
cat packages/database/.env | grep DATABASE_URL

# 4. Try again
cd packages/database && pnpm db:generate
```

### Problem: Changes to .env not reflected

**Symptom:**
Application still uses old values after editing `.env`.

**Solution:**
```bash
# 1. Sync .env to packages
pnpm setup:env

# 2. Restart dev server
pnpm dev
```

### Problem: Windows "permission denied" on setup script

**Symptom:**
```
Error: EACCES: permission denied
```

**Solution:**
```bash
# Run with Node directly (not executable)
node scripts/setup-env.js

# Or on Windows PowerShell
node .\scripts\setup-env.js
```

## Best Practices

### ✅ DO

- Edit **only** root `.env`
- Run `pnpm setup:env` after changes
- Keep `.env.example` updated with new variables
- Add comments for complex variables
- Use strong secrets in production

### ❌ DON'T

- Don't edit `packages/database/.env` (it will be overwritten)
- Don't commit `.env` files (only `.env.example`)
- Don't use weak JWT secrets
- Don't share `.env` files (sensitive data)

## CI/CD Setup

```yaml
# .github/workflows/test.yml
jobs:
  test:
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install  # Automatically runs setup:env
      - run: pnpm test
```

Environment variables in CI:
```yaml
env:
  DATABASE_URL: ${{ secrets.DATABASE_URL }}
  JWT_SECRET: ${{ secrets.JWT_SECRET }}
```

## Advanced: Adding New Packages

If a new package needs `.env`:

1. Edit `scripts/setup-env.js`:
   ```javascript
   const PACKAGES_NEEDING_ENV = [
     'packages/database',
     'packages/your-new-package',  // Add here
   ];
   ```

2. Run setup:
   ```bash
   pnpm setup:env
   ```

3. Verify:
   ```bash
   ls -la packages/your-new-package/.env
   ```

## Related Documentation

- [ADR 003: Cross-Platform Env Management](../decisions/003-cross-platform-env-management.md)
- [Quick Start Guide](./quick-start.md)
- [Development Guide](./development.md)

---

**Last Updated:** 2025-10-26
**Questions?** Check [ADR 003](../decisions/003-cross-platform-env-management.md) for technical details
