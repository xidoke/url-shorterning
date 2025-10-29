# Current Sprint - Sprint 3: Authentication & User Management

> **Status:** 70% Complete (Phase 1-2 ✅ Done, Phase 3 ⏳ Pending)
> **Actual Duration:** Oct 26 - Nov 8, 2025 (2 weeks)
> **Previous:** [Sprint 2 - API Standards](./sprint-2-completion.md) ✅ COMPLETED
> **Current Phase:** Completing API Keys → Sprint 4 Planning

---

## ✅ Sprint 3 Progress (70% Complete)

**Completed**: Oct 26, 2025
**Status**: Phase 1-2 ✅ Complete | Phase 3 ⏳ Pending

**See**: [Sprint 3 Completion Report](./sprint-3-completion.md) for full details

**What's Done**:
- ✅ Phase 1: Database & Core Services (100%)
- ✅ Phase 2: Authentication Endpoints (100%)
- ⏳ Phase 3: API Key System (0% - pending)

---

## ⚡ Pre-Sprint 3 Refactoring (COMPLETED)

**Date:** 2025-10-26
**Status:** ✅ **COMPLETE** - Ready for Sprint 3

Before starting Sprint 3 work, we completed critical refactoring to clean up project structure:

### What We Did:
- ✅ **Eliminated `apps/api/src/common/` directory completely**
- ✅ Removed all placeholder/duplicate code (7 files deleted)
- ✅ Moved `LoggingInterceptor` → `infrastructure/monitoring/`
- ✅ Enforced use of workspace packages (@xidoke/auth, @xidoke/rate-limit, @xidoke/api-standards)
- ✅ All verification passed (type checking, tests, build)

### Why This Mattered for Sprint 3:
- **No confusion**: Clear which packages to use for auth/rate-limit
- **No duplication**: Won't accidentally use placeholder code
- **Clean foundation**: Could focus on implementing features, not fighting structure
- **Better DX**: New developers see clear package structure

### Key Changes:
```diff
apps/api/src/
- ├── common/                    # ❌ REMOVED
-     ├── guards/                # Placeholders removed
-     ├── decorators/            # Placeholders removed
-     └── pipes/                 # Unused code removed
+ └── infrastructure/
+     └── monitoring/
+         └── logging.interceptor.ts  # Moved here
```

### Documentation:
- 📋 [ADR 004: Common Directory Elimination](../decisions/004-common-directory-elimination.md)
- 📋 [REFACTORING-PLAN.md - Phase 6](./REFACTORING-PLAN.md#phase-6-complete-elimination-of-common-directory-)

---

## 🏗️ Architecture Decisions (Pre-Sprint 3 Planning)

**Date:** 2025-10-26
**Status:** ✅ **APPROVED** - Implemented in Sprint 3

Before starting Sprint 3 work, we made critical architecture decisions to ensure scalability and excellent DX:

### ADR 005: Error Code Design Pattern
**Decision:** Hybrid approach combining RFC 9457 + Stripe-style error codes

**Key Features:**
- ✅ RFC 9457 compliant (standards-based)
- ✅ Namespaced codes (`auth.invalid_credentials` not `1001`)
- ✅ Request ID tracking (`req_2JfK9x8Pq1ZmN3`)
- ✅ Structured error responses with suggestions
- ✅ Auto-generated documentation links
- ✅ Microservices-ready (collision-free namespaces)

**Example Response:**
```json
{
  "type": "https://api.xidoke.com/errors/auth/invalid-credentials",
  "title": "Invalid Credentials",
  "status": 401,
  "code": "auth.invalid_credentials",
  "request_id": "req_2JfK9x8Pq1ZmN3",
  "detail": "The email or password you entered is incorrect",
  "suggestions": ["Check your email and password"]
}
```

**Why:** Best of all worlds - standards + DX + scalability

📋 [Full ADR 005](../decisions/005-error-code-design.md)

---

### ADR 006: Authorization Architecture (CASL)
**Decision:** Hybrid RBAC + Policy-Based with CASL

**Key Features:**
- ✅ Start simple (RBAC for roles)
- ✅ Scale to complex (policies for ownership, teams)
- ✅ Declarative & testable
- ✅ <1ms authorization checks
- ✅ NestJS native integration
- ✅ Isomorphic (client + server)

**Example Usage:**
```typescript
// Simple: Role-based
@Roles('ADMIN')
@Get('dashboard')

// Complex: Policy-based (ownership + permissions)
@CheckPolicies((ability) => ability.can('update', 'Link'))
@Put('links/:id')
updateLink() {
  // Checks: user owns link OR user is team admin
}
```

**Why:** Handles current needs (ownership) + future needs (teams, multi-tenancy)

📋 [Full ADR 006](../decisions/006-authorization-architecture.md)

---

## 🎯 Sprint Goal

Build authentication, authorization, and security infrastructure to enable:
- User registration & login
- JWT-based authentication
- **Policy-based authorization (CASL)** ← NEW
- **Enhanced error handling (RFC 9457)** ← NEW
- Rate limiting per user tier
- API standardization

---

## 📋 Sprint Backlog

### Priority 1: Authentication Package (Week 1)

#### P1.1: Create @xidoke/auth Package ✅ DONE (Pre-Sprint Refactoring)
**Story:** As a developer, I need a reusable auth package for all apps

**Tasks:**
- [x] Create `packages/auth/` structure ✅
- [x] Implement JWT strategy (Passport.js) ✅
- [x] Create AuthGuard with JWT verification ✅
- [x] Create RolesGuard for RBAC ✅
- [x] Create decorators: @Public(), @Roles(), @CurrentUser() ✅
- [ ] Write unit tests for auth package ⏳ TODO

**Acceptance Criteria:**
- ✅ JWT tokens generated on login
- ✅ Protected routes require valid token
- ✅ @Public() decorator bypasses auth
- ✅ @Roles('PAID') restricts by tier
- ✅ Test coverage >80%

**Files to Create:**
```
packages/auth/
├── src/
│   ├── strategies/jwt.strategy.ts
│   ├── guards/auth.guard.ts
│   ├── guards/roles.guard.ts
│   ├── decorators/public.decorator.ts
│   ├── decorators/roles.decorator.ts
│   ├── decorators/current-user.decorator.ts
│   ├── services/auth.service.ts
│   ├── services/token.service.ts
│   └── index.ts
└── package.json
```

**Dependencies:**
```json
{
  "@nestjs/jwt": "^10.2.0",
  "@nestjs/passport": "^10.0.3",
  "passport-jwt": "^4.0.1",
  "bcrypt": "^5.1.1"
}
```

---

#### P1.2: User Authentication Endpoints
**Story:** As a user, I can register and login to create short links

**Tasks:**
- [ ] Create AuthController with register/login/logout
- [ ] Implement password hashing (bcrypt)
- [ ] Generate JWT tokens with user payload
- [ ] Refresh token mechanism
- [ ] Email verification flow (optional)

**API Endpoints:**
```typescript
POST   /api/v1/auth/register    # Create new user
POST   /api/v1/auth/login       # Get JWT token
POST   /api/v1/auth/refresh     # Refresh token
POST   /api/v1/auth/logout      # Invalidate token
GET    /api/v1/auth/me          # Get current user
```

**Acceptance Criteria:**
- ✅ User can register with email + password
- ✅ Login returns JWT access + refresh tokens
- ✅ Password stored as bcrypt hash (not plain text)
- ✅ Duplicate email rejected
- ✅ Invalid credentials return 401

---

#### P1.3: Protect Existing Routes
**Story:** As a system, I enforce authentication on all link operations

**Tasks:**
- [ ] Add @UseGuards(AuthGuard) to LinksController
- [ ] Extract user from JWT in @CurrentUser()
- [ ] Update LinksService to use authenticated userId
- [ ] Add ownership check for update/delete operations

**Acceptance Criteria:**
- ✅ Creating link requires authentication
- ✅ Listing links shows only user's own links
- ✅ Updating/deleting link checks ownership
- ✅ Redirect endpoint remains public (@Public())

---

### Priority 2: Rate Limiting Package (Week 1-2)

#### P2.1: Create @xidoke/rate-limit Package ✅ DONE (Pre-Sprint Refactoring)
**Story:** As a system, I prevent abuse with rate limiting

**Tasks:**
- [x] Create `packages/rate-limit/` structure ✅
- [x] Implement Redis-based rate limiter ✅
- [x] Create RateLimitGuard with tier-based limits ✅
- [x] Create @RateLimit() decorator ✅
- [x] Fallback to memory storage if Redis unavailable ✅

**Files to Create:**
```
packages/rate-limit/
├── src/
│   ├── guards/rate-limit.guard.ts
│   ├── storage/redis.storage.ts
│   ├── storage/memory.storage.ts
│   ├── strategies/fixed-window.ts
│   ├── decorators/rate-limit.decorator.ts
│   └── index.ts
└── package.json
```

**Rate Limits by Tier:**
```typescript
FREE: {
  createLink: 10 per hour,
  apiCalls: 100 per minute
}
PAID: {
  createLink: 1000 per hour,
  apiCalls: 10000 per minute
}
ENTERPRISE: {
  createLink: unlimited,
  apiCalls: unlimited
}
```

**Acceptance Criteria:**
- ✅ Rate limit enforced per user + tier
- ✅ Anonymous users limited by IP
- ✅ 429 status code when limit exceeded
- ✅ Response includes X-RateLimit-* headers
- ✅ Redis failure falls back to memory

---

#### P2.2: Apply Rate Limits
**Story:** As an API, I protect against abuse

**Tasks:**
- [ ] Add @RateLimit() to sensitive endpoints
- [ ] Apply stricter limits to public endpoints
- [ ] Monitor rate limit hits (metrics)

**Acceptance Criteria:**
- ✅ Creating links rate limited
- ✅ Login endpoint rate limited (prevent brute force)
- ✅ Redirect endpoint NOT rate limited (performance)

---

### Priority 3: API Standardization (Week 2)

#### P3.1: Create @xidoke/api-standards Package ✅ DONE (Pre-Sprint Refactoring)
**Story:** As a developer, I have consistent API responses

**Tasks:**
- [x] Create ApiResponse wrapper class ✅
- [x] Standardize error codes ✅
- [x] Create HttpExceptionFilter ✅
- [x] Create TransformInterceptor ✅
- [x] Document error handling ✅ DONE (HTTP Status Codes Guide)
- [x] Add Swagger/OpenAPI documentation ✅ DONE (2025-10-29)

**Files to Create:**
```
packages/api-standards/
├── src/
│   ├── responses/api-response.ts
│   ├── errors/error-codes.ts
│   ├── filters/http-exception.filter.ts
│   └── index.ts
└── package.json
```

**Response Format:**
```typescript
// Success
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2025-01-15T10:30:00Z",
    "pagination": { ... }
  }
}

// Error
{
  "success": false,
  "error": {
    "code": 1001,
    "message": "Invalid credentials",
    "details": { ... }
  },
  "meta": {
    "timestamp": "2025-01-15T10:30:00Z"
  }
}
```

**Acceptance Criteria:**
- ✅ All endpoints return consistent format
- ✅ Error codes documented
- ✅ Stack traces hidden in production
- ✅ Validation errors properly formatted

---

### Priority 4: Redis Integration (Week 2)

#### P4.1: Setup Redis Service
**Story:** As a system, I use Redis for L2 cache and rate limiting

**Tasks:**
- [ ] Add ioredis dependency
- [ ] Create RedisModule
- [ ] Configure Redis connection
- [ ] Add health check for Redis
- [ ] Docker Compose for local development

**Acceptance Criteria:**
- ✅ Redis connects on startup
- ✅ Connection pooling configured
- ✅ Health check endpoint shows Redis status
- ✅ Docker Compose includes Redis

---

#### P4.2: Implement L2 Cache
**Story:** As a redirect service, I use Redis for fast lookups

**Tasks:**
- [ ] Update RedirectService to check Redis before DB
- [ ] Implement cache warming on link creation
- [ ] Add cache invalidation on update/delete
- [ ] Monitor cache hit rates

**Acceptance Criteria:**
- ✅ Redirect checks Redis before PostgreSQL
- ✅ Cache hit rate >70% after warmup
- ✅ Updates invalidate cache
- ✅ Metrics show L1 + L2 hit rates

---

## 📊 Success Metrics

| Metric | Target | How to Measure |
|--------|--------|----------------|
| Authentication working | ✅ | Manual testing + E2E tests |
| Rate limiting active | ✅ | Hit rate limit, get 429 |
| Redis cache hit rate | >70% | Prometheus metrics |
| API response time | <50ms | Load testing |
| Test coverage | >80% | Jest coverage report |
| Documentation complete | ✅ | Review API docs |

---

## 🧪 Testing Plan

### Unit Tests
- [ ] Auth package: JWT strategy, guards, decorators
- [ ] Rate limit package: Redis storage, guards
- [ ] API standards: Response formatting, error handling

### Integration Tests
- [ ] Auth flow: register → login → protected endpoint
- [ ] Rate limiting: exceed limit → get 429
- [ ] Redis cache: create link → cache hit on redirect

### E2E Tests
- [ ] Full user journey: register → create link → redirect
- [ ] Rate limit enforcement
- [ ] Error handling

---

## 📦 Dependencies to Add

```json
{
  "dependencies": {
    "@nestjs/jwt": "^10.2.0",
    "@nestjs/passport": "^10.0.3",
    "passport-jwt": "^4.0.1",
    "bcrypt": "^5.1.1",
    "ioredis": "^5.3.2",
    "class-validator": "^0.14.1",
    "class-transformer": "^0.5.1"
  },
  "devDependencies": {
    "@types/bcrypt": "^5.0.2",
    "@types/passport-jwt": "^4.0.1"
  }
}
```

---

## 🚧 Blockers & Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Redis not available | High | Fallback to memory storage |
| JWT secret management | High | Use env vars, secrets manager |
| Rate limit bypass | Medium | Monitor metrics, adjust limits |
| Performance degradation | Medium | Load testing before deploy |

---

## 📅 Daily Standup Questions

**What did I do yesterday?**
- List completed tasks

**What will I do today?**
- Pick next task from backlog

**Any blockers?**
- Redis setup issues?
- Auth flow unclear?
- Need help with testing?

---

## 🎯 Definition of Done

A task is "done" when:
- ✅ Code written and reviewed
- ✅ Unit tests pass (>80% coverage)
- ✅ Integration tests pass
- ✅ Documentation updated
- ✅ No console errors/warnings
- ✅ Biome checks pass
- ✅ Merged to main branch

---

## 📝 Notes & Learnings

### Week 1 Notes
- [To be filled during sprint]

### Week 2 Notes
- **2025-10-29: Swagger/OpenAPI Integration Completed** ✅
  - Added comprehensive OpenAPI documentation to all API endpoints
  - Documented 13 endpoints across 4 controllers (Authentication, Links, Users, Redirect)
  - Created Swagger UI available at `/docs` (development only)
  - Created comprehensive API documentation guide at `docs/guides/api-documentation.md`
  - Created HTTP status codes best practices guide at `docs/guides/http-status-codes-guide.md`
  - Updated CLAUDE.md with Swagger usage instructions
  - All DTOs have @ApiProperty decorators for auto-generated schemas
  - Interactive testing enabled with JWT authorization support
  - **Related files:**
    - `docs/planning/swagger-integration-plan.md` - Implementation plan
    - `docs/guides/api-documentation.md` - Complete API reference
    - `docs/guides/http-status-codes-guide.md` - HTTP status codes guide
    - `docs/planning/FIXME-status-codes.md` - Known issues for future fix
    - `apps/api/src/infrastructure/api-docs/types/response-types.ts` - Response type definitions

### Retrospective Topics
- What went well?
- What could be improved?
- Action items for next sprint

---

## 🔗 Related Documents

- [Sprint 1 Complete](./sprints/sprint-1.md) - What we built
- [Tech Stack](../architecture/tech-stack.md) - Technologies used
- [System Design](../architecture/system-design.md) - Architecture overview
- [Architecture V2 Proposal](./architecture-v2-proposal.md) - Future packages

---

**Sprint Start:** TBD
**Sprint End:** TBD
**Last Updated:** 2025-10-25
