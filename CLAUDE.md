# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A production-ready URL shortener service built as a Turborepo monorepo with NestJS, targeting 100K QPS with <20ms p50 latency. Currently in **Sprint 3** (70% complete - authentication & refresh tokens implemented, API keys pending) transitioning to **Sprint 4** planning.

## Cursor Multi-Agent Workflow (Primary Development Method)

This repository uses **Cursor Multi-Agent orchestration** for parallel development, with Claude Code as the Master Orchestrator.

**Workflow:**
1. **Master Orchestrator (Claude Code)**: Analyzes tasks, breaks them into parallel modules, creates agent plans
2. **Prompt Transporter (User)**: Creates Cursor agents, assigns prompts, monitors execution
3. **Parallel Agents (1-8)**: Execute independent tasks in isolated git worktrees
4. **CodeRabbit CLI**: Reviews code quality, security, test coverage after agents complete

**When to use Multi-Agent:**
- New features with multiple independent modules (e.g., new API endpoints + tests + docs)
- Refactoring multiple unrelated areas
- Writing tests for different modules in parallel
- Creating documentation for different sections

**Complete Guide**: See [docs/guides/CURSOR-MULTI-AGENT-ORCHESTRATION.md](docs/guides/CURSOR-MULTI-AGENT-ORCHESTRATION.md)

**Example workflow:**
```bash
# 1. User requests feature
"Add analytics tracking for link clicks"

# 2. Master analyzes and creates plan
- Agent 1: Database schema
- Agent 2: Service layer
- Agent 3: API endpoints
- Agent 4: Tests
- Agent 5: Documentation
- Agent 6: Integration

# 3. User creates agents in Cursor and starts parallel execution

# 4. After completion, run CodeRabbit review
coderabbit review --branch feature/analytics --output review.md

# 5. Address any issues and commit
```

## MCP Context7 Integration

This repository has **MCP Context7** enabled to provide access to up-to-date official documentation for all libraries and frameworks used.

**IMPORTANT: Always consult official documentation when:**
- Implementing features with NestJS, Prisma, or other frameworks
- Using library-specific APIs or decorators
- Troubleshooting framework-specific issues
- Following best practices for third-party packages

**How to use Context7:**
```typescript
// Before implementing, fetch docs for accurate API usage:
// Use mcp__context7__resolve-library-id and mcp__context7__get-library-docs

// Example: Check NestJS Passport strategy implementation
// Example: Verify Prisma schema syntax and relations
// Example: Confirm Redis client methods (ioredis)
```

**Priority order for decision-making:**
1. **Official docs via Context7** - Always check first to avoid outdated patterns
2. **Existing codebase patterns** - Follow established conventions in this repo
3. **Project documentation** - Reference `docs/` for architecture decisions
4. **Multi-Agent orchestration** - Use for complex features with parallel work

This prevents errors from outdated knowledge and ensures compatibility with current package versions.

## Essential Commands

### Development
```bash
# Install dependencies
pnpm install

# Generate Prisma Client (required before first run)
pnpm --filter=@xidoke/database db:generate

# Start all apps in dev mode
pnpm dev

# Build all apps and packages
pnpm build

# Type checking across workspace
pnpm check-types

# Code quality
pnpm biome:check      # Lint + format
pnpm biome:lint       # Lint only
pnpm biome:format     # Format only
```

### Database Operations
```bash
# Root-level convenience scripts (recommended)
pnpm db:generate              # Generate Prisma Client
pnpm db:push                  # Push schema changes (dev only)
pnpm db:migrate               # Create and apply migrations
pnpm db:migrate:deploy        # Production migrations
pnpm db:seed                  # Seed database
pnpm db:studio                # Open Prisma Studio

# Alternative: Direct package filter (same result)
pnpm --filter=@xidoke/database db:generate
```

### Testing (API)
```bash
# Root-level convenience scripts (recommended - no cd needed!)
pnpm test                     # Run all unit tests
pnpm test:watch               # Watch mode
pnpm test:cov                 # Coverage report
pnpm test:debug               # Debug tests

# E2E tests
pnpm test:e2e                 # All E2E tests
pnpm test:e2e:fast            # Fast E2E tests (<1s each)
pnpm test:e2e:slow            # Slow E2E tests (database-heavy)
pnpm test:e2e:integration     # Integration tests (full flows)
pnpm test:e2e:watch           # Watch mode (specific tests)
pnpm test:e2e:ci              # CI mode (parallel workers, coverage)

# Alternative: Direct from API directory (same result)
cd apps/api && pnpm test
```

### API Documentation (Swagger)

The API includes comprehensive OpenAPI/Swagger documentation accessible in development mode:

```bash
# Start the development server
pnpm dev

# Access Swagger UI (browser)
open http://localhost:3000/docs

# Get OpenAPI JSON specification
curl http://localhost:3000/docs-json
```

**Swagger Features:**
- Interactive API testing with "Try it out" functionality
- Comprehensive endpoint documentation with examples
- Automatic request/response schema validation
- JWT authentication support (click "Authorize" button)
- Request body examples for all POST/PUT endpoints
- Response examples for success and error scenarios

**Using Swagger UI:**
1. Navigate to http://localhost:3000/docs (development only)
2. Click "Authorize" button and enter JWT token from login/register
3. Expand any endpoint to see details and "Try it out"
4. Fill in parameters and request body, then click "Execute"
5. View response with status code, headers, and body

**Postman Collection Sync:**
The Postman collection can be synchronized from the Swagger/OpenAPI spec:
```bash
# Manual sync (requires API running)
node scripts/sync-postman.js
```

Collection location: `postman/URL-Shortener-API.postman_collection.json`

See [postman/SYNC-GUIDE.md](postman/SYNC-GUIDE.md) for detailed sync documentation.

**Tip**: You can automate syncing with Git Hooks - see [docs/guides/LOCAL-AUTOMATION-SETUP.md](docs/guides/LOCAL-AUTOMATION-SETUP.md)

**Note:** Swagger is only enabled in development mode for security reasons. In production, refer to the comprehensive API documentation at `docs/guides/api-documentation.md`.

### Working with Specific Packages
```bash
# Use Turbo filters for package-specific commands
turbo build --filter=@xidoke/auth
turbo dev --filter=@xidoke/url-shortener-api
```

## Architecture

### Monorepo Structure

This is a **pnpm + Turborepo** monorepo with:

- **`apps/api/`** - NestJS backend API (main application)
- **`packages/database/`** - Prisma schema and database client
- **`packages/types/`** - Shared TypeScript types, constants, and utilities
- **`packages/auth/`** - JWT authentication, guards, decorators (workspace package)
- **`packages/rate-limit/`** - Redis/memory-based rate limiting (workspace package)
- **`packages/api-standards/`** - Standardized API responses and error handling (workspace package)
- **`packages/typescript-config/`** - Shared TypeScript configurations

### Application Architecture (apps/api/src/)

The API follows **NestJS modular architecture** organized as:

```
apps/api/src/
├── infrastructure/          # Infrastructure concerns (app-specific)
│   ├── database/           # Prisma service and module
│   ├── cache/              # L1 (local) + L2 (Redis) caching
│   ├── id-generator/       # Snowflake ID + Base62 encoding
│   └── monitoring/         # Health checks, metrics, logging
│
└── modules/                # Feature modules (domain logic)
    ├── links/             # Link CRUD operations
    ├── redirect/          # High-performance redirect service
    └── users/             # User management
```

**⚠️ IMPORTANT: No `common/` directory!**

The `common/` directory has been **completely eliminated** (ADR 004). All shared code now lives in workspace packages:
- **Auth/Authorization** → `@xidoke/auth` (guards, decorators, JWT)
- **Rate Limiting** → `@xidoke/rate-limit` (guards, storage)
- **API Standards** → `@xidoke/api-standards` (responses, errors, filters)
- **Validation** → Use NestJS built-in `ValidationPipe`

See [ADR 004](docs/decisions/004-common-directory-elimination.md) for rationale.

**⚠️ CRITICAL: NestJS Dependency Injection Import Rules**

NestJS requires **value imports** (NOT `type` imports) for Dependency Injection to work:

```typescript
// ✅ CORRECT - Value imports for DI dependencies
import { PrismaService } from './prisma.service';
import { CacheService } from './cache.service';

// ✅ CORRECT - Type imports for DTOs/interfaces
import type { CreateUserDto } from './dto';
import type { UserResponse } from './interfaces';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,   // DI works!
    private readonly cache: CacheService,     // DI works!
  ) {}
}
```

```typescript
// ❌ WRONG - Type imports break DI
import type { PrismaService } from './prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {} // ERROR: Can't resolve dependencies!
}
```

**Why:** TypeScript erases `type` imports at runtime. NestJS needs the actual class at runtime for dependency resolution.

**Auto-formatter behavior:** Biome/TypeScript may show warnings like "All these imports are only used as types" - **IGNORE these warnings for DI dependencies**. The imports are required for runtime dependency injection.

**Rule of thumb:**
- Services, Repositories, Providers in constructor → **Value import**
- DTOs, Interfaces, Types → **Type import**

See [ADR 007](docs/decisions/007-nestjs-dependency-injection-imports.md) for complete details.

**Key Architectural Patterns:**

1. **Repository Pattern**: Each feature module has a `.repository.ts` that encapsulates Prisma queries
2. **Service Layer**: Business logic lives in `.service.ts` files
3. **DTO Validation**: All inputs validated using `class-validator` decorators
4. **Workspace Packages**: Shared packages (`@xidoke/*`) are imported from workspace, not npm
5. **No Duplication**: All shared logic in centralized packages, never in app code

### Multi-Tier Caching Strategy

The redirect service implements a **3-tier cache hierarchy**:

1. **L1 (Local Cache)**: In-memory LRU cache per API instance (~1ms latency, 20-30% hit rate)
2. **L2 (Redis)**: Shared cache across all instances (~2-5ms latency, 60-70% hit rate)
3. **L3 (PostgreSQL)**: Source of truth (~10-50ms latency, 10% cache miss)

**Cache invalidation** uses Redis Pub/Sub to notify all API instances when links are updated.

### ID Generation

Uses **Snowflake IDs** for distributed, time-sortable unique identifiers:
- 64-bit: `[timestamp:41][region:3][worker:10][sequence:10]`
- Configured via `REGION_ID` and `WORKER_ID` environment variables
- Converted to **Base62** for short codes (human-friendly URLs)

### Database Schema

PostgreSQL with Prisma ORM:
- **Users**: Email/password auth, tier-based rate limits (FREE/PAID/ENTERPRISE)
- **Links**: Snowflake IDs, short codes (unique), long URLs, soft deletes
- **Collections**: Organize links into groups
- **IdempotencyKeys**: Prevent duplicate link creation (API idempotency)

**Important**: Always run `db:generate` after modifying `schema.prisma` to regenerate the Prisma Client.

### Shared Packages

When working with workspace packages (`packages/auth/`, `packages/rate-limit/`, etc.):

1. **Import via workspace protocol**: `import { AuthGuard } from '@xidoke/auth'`
2. **Modifications rebuild dependents**: TurboRepo handles incremental builds
3. **Package exports**: Check `index.ts` for exported APIs
4. **NestJS modules**: Most packages export a `.module.ts` for DI integration

## Current Sprint Context

**Sprint 3: Authentication & User Management** - 70% Complete (see `docs/planning/sprint-3-completion.md`)

**Status**: Phase 1-2 ✅ Complete, Phase 3 ⏳ Pending

**Completed (Sprint 3)**:
1. ✅ JWT-based authentication with Passport.js
2. ✅ Refresh token rotation with security
3. ✅ Password hashing and validation
4. ✅ Authentication endpoints (register, login, refresh, logout)

**Pending (Sprint 3 → Sprint 4)**:
- ⏳ API Key system (Stripe-style)
- 📋 Role-based access control (RBAC) with decorators
- 📋 Rate limiting per user tier (Redis-backed)
- ✅ Standardized API responses and error codes (Complete)

**Important Sprint Files:**
- `packages/auth/` - Authentication package ✅ Complete
- `apps/api/src/modules/auth/` - Auth module ✅ Complete
- `packages/rate-limit/` - Rate limiting package (ready, not integrated)
- `packages/api-standards/` - API standardization ✅ Complete

## Development Guidelines

### Using Official Documentation (Context7)

**Before implementing any feature**, fetch official documentation:

```bash
# For NestJS features (auth, guards, interceptors, etc.)
Use: mcp__context7__resolve-library-id with "nestjs"
Then: mcp__context7__get-library-docs with the library ID

# For Prisma schema or queries
Use: mcp__context7__get-library-docs for Prisma

# For Redis operations (ioredis)
Use: mcp__context7__get-library-docs for ioredis

# For Passport.js strategies
Use: mcp__context7__get-library-docs for passport
```

**Examples of when to check docs:**
- Implementing JWT strategy → Check NestJS Passport docs
- Writing Prisma migrations → Check Prisma migration docs
- Using Redis commands → Check ioredis API reference
- Creating custom decorators → Check NestJS custom decorators guide
- Setting up rate limiting → Check NestJS throttler or Redis patterns

### Adding a New Module

```bash
# Generate NestJS resources
cd apps/api
npx nest generate module modules/feature-name
npx nest generate controller modules/feature-name
npx nest generate service modules/feature-name
```

Then create:
- `dto/` - Input/output DTOs with validation
- `entities/` - TypeScript entity classes
- `interfaces/` - TypeScript interfaces
- `feature-name.repository.ts` - Prisma queries

### Environment Variables

Copy `.env.example` to `.env` and configure:
- `DATABASE_URL` - PostgreSQL connection string
- `REGION_ID` / `WORKER_ID` - Snowflake ID generation
- `REDIS_HOST` / `REDIS_PORT` - Redis cache (optional, falls back to local cache)
- `JWT_SECRET` - JWT signing key (required for authentication)

### Code Quality Tools

- **Biome**: Linting and formatting (replaces ESLint + Prettier)
  - Configured for NestJS with parameter decorators support
  - Rules disabled: `noExplicitAny`, `noStaticOnlyClass`, `noBannedTypes` (NestJS patterns)
  - Auto-organizes imports on save
- **TypeScript**: Strict mode enabled across all packages
- **Jest**: Unit and E2E testing

Always run `pnpm biome:check` before committing.

### Database Migrations

Use Prisma migrations for schema changes:

```bash
# Development: Create migration
pnpm --filter=@xidoke/database db:migrate

# Production: Apply migrations
pnpm --filter=@xidoke/database db:migrate:deploy
```

**Never** use `db:push` in production - it skips migration history.

## Common Patterns

### Protecting Routes with Auth

```typescript
import { UseGuards } from '@nestjs/common';
import { AuthGuard, Roles, CurrentUser } from '@xidoke/auth';

@UseGuards(AuthGuard)
@Controller('links')
export class LinksController {
  @Roles('PAID', 'ENTERPRISE')  // Restrict by tier
  @Post()
  createLink(@CurrentUser() user: User) {
    // user is extracted from JWT
  }

  @Public()  // Bypass auth for this endpoint
  @Get(':shortCode')
  redirect() { }
}
```

### Applying Rate Limits

```typescript
import { RateLimit } from '@xidoke/rate-limit';

@RateLimit({ limit: 10, window: 3600 })  // 10 per hour
@Post('links')
createLink() { }
```

### Standardized API Responses

```typescript
import { ApiResponse } from '@xidoke/api-standards';

return ApiResponse.success(data, { pagination });
// or
throw ApiResponse.error(ErrorCodes.LINK_NOT_FOUND);
```

### Using the Cache Service

```typescript
// Check L1 → L2 → L3 (database)
const link = await cacheService.getOrFetch(
  `link:${shortCode}`,
  () => prisma.link.findUnique({ where: { shortCode } })
);
```

## Performance Considerations

- **Redirect endpoint**: Must be <20ms p50 latency (critical path)
- **L1 cache**: Use for hot paths (most-requested links)
- **Database queries**: Always use indexes on `shortCode`, `userId`
- **Avoid N+1**: Use Prisma `include` or `select` with relations
- **Batch operations**: Use `createMany`, `updateMany` where possible

## Documentation

Comprehensive docs in `docs/`:
- **`INDEX.md`** - Documentation hub (start here)
- **`architecture/tech-stack.md`** - Full technology breakdown and scaling strategy
- **`planning/current-sprint.md`** - Current sprint tasks and priorities
- **`guides/quick-start.md`** - Setup guide
- **`decisions/`** - Architecture Decision Records (ADRs)
- **`research/`** - Research framework for evaluating alternatives before implementation

When adding features, consider updating relevant documentation.

### Research Before Implementation

Before implementing major features, use the research framework to evaluate alternatives:

1. **Add research task to DRAFT.md**: Tag with `[RESEARCH]`
2. **Use research template**: Copy `docs/research/TEMPLATE.md`
3. **Evaluate at least 3 alternatives**: Compare pros/cons, benchmarks, costs
4. **Document recommendation**: Clear decision with rationale
5. **Create ADR**: Convert research findings to Architecture Decision Record
6. **Implement**: Reference ADR in code and PRs

**Example research topics**:
- Technology choices (ORMs, queue systems, monitoring tools)
- Performance optimizations (caching strategies, database indexing)
- Architecture patterns (microservices vs monolith, event-driven vs request/response)

See `docs/research/README.md` for complete workflow and `docs/research/caching-strategies-research.md` for example.

## Troubleshooting

### Prisma Client not found
```bash
pnpm --filter=@xidoke/database db:generate
```

### Type errors after schema change
```bash
pnpm --filter=@xidoke/database db:generate
pnpm check-types
```

### Redis connection errors
The app falls back to local cache if Redis is unavailable. For development without Redis, simply don't set `REDIS_HOST` in `.env`.

### Biome errors
```bash
pnpm biome:check  # Auto-fix most issues
```

## Scaling Path

Currently **Stage 1** (single server, 1K-10K QPS). Future stages:
- **Stage 2**: Horizontal scaling with Redis (10K-50K QPS)
- **Stage 3**: Database replicas + CDN (50K-100K QPS)
- **Stage 4**: Microservices + multi-region (100K+ QPS)

See `docs/architecture/tech-stack.md` for full scaling strategy.
