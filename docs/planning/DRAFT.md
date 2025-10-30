# Discovered Tasks & Improvements

> **Last Groomed**: 2025-10-30
> **Total Items**: 4/20 (1 High, 3 Medium, 0 Low)
> **Next Grooming**: 2025-11-04 (weekly - Monday)
> **Purpose**: Track tasks discovered during development but not fixed immediately

---

## 🔴 High Priority (Max 5 items)

### [BUG] User registration fails with explicit ID in seed data
- **Discovered In**: Branch `feature/auth`, Sprint 3 completion testing (Oct 26, 2025)
- **Context**: Testing registration flow after authentication implementation
- **Problem**: Seed script creates users with explicit IDs (1, 2, 3), breaking PostgreSQL sequence. New user registrations fail with "Unique constraint failed on the fields: (`id`)" error.
- **Impact**: Cannot test registration in development without manual sequence reset
- **Files**: `packages/database/prisma/seed.ts:45-67`
- **Effort**: S (1-2 hours to update seed script to use auto-increment)
- **Related**: Sprint 3 known issues, ADR-002 (ID generation)
- **Proposed Sprint**: Next (blocking development workflow)

---

## 🟡 Medium Priority (Max 10 items)

### [IMPROVEMENT] Inconsistent HTTP status codes in auth endpoints
- **Discovered In**: Branch `feature/swagger-integration`, PR #5-6 (Oct 29, 2025)
- **Context**: Working on Swagger/OpenAPI documentation, noticed auth endpoints return 200 for error cases
- **Problem**: Auth endpoints use 200 OK for authentication failures instead of proper 401 Unauthorized / 403 Forbidden
- **Impact**: API clients cannot distinguish success from failure by status code alone
- **Files**:
  - `apps/api/src/modules/auth/auth.controller.ts`
  - `apps/api/src/modules/users/users.controller.ts`
- **Effort**: M (3-4 hours - need to update controllers + tests + Swagger docs + Postman)
- **Related**: ADR-005 (Error Code Design), [docs/planning/FIXME-status-codes.md](./FIXME-status-codes.md)
- **Proposed Sprint**: Sprint 4 (not blocking, but improves API standards)

### [DOCS] Postman collection needs sync with Swagger
- **Discovered In**: Branch `feature/swagger-integration`, after Swagger completion (Oct 29, 2025)
- **Context**: Swagger was updated with latest endpoints, Postman collection not updated since Oct 25
- **Problem**: Postman collection missing new auth endpoints and updated response schemas
- **Impact**: Manual API testing with Postman uses outdated schemas
- **Files**: `postman/URL-Shortener-API.postman_collection.json`
- **Effort**: S (15-30 min with automated script, or 1 hour manual)
- **Related**: Phase 2 plan includes automation script
- **Proposed Sprint**: Next (should automate in Phase 2)

### [DOCS] Enhance Developer Experience Guide
- **Discovered In**: Phase 2 planning (Oct 30, 2025), Task 2.5 deferred
- **Context**: Phase 2 documentation improvements - DX guide needs expansion
- **Problem**: `docs/guides/development.md` lacks comprehensive IDE setup, debugging, troubleshooting guidance
- **Impact**: Slower onboarding for new developers, repeated questions about setup
- **Missing Content**:
  - IDE setup recommendations (VSCode extensions: Prisma, ESLint, Biome, etc.)
  - Debugging guide (NestJS with breakpoints, Jest tests, Prisma queries)
  - Troubleshooting common issues (port conflicts, Prisma client issues, Redis connection)
  - Hot reload configuration and tips
  - Performance profiling guide (Node.js profiler, NestJS metrics)
- **Files**: `docs/guides/development.md`
- **Effort**: M (2-3 hours to add all sections with examples)
- **Related**: Domain 7 (Developer Experience), Phase 2 Task 2.5
- **Proposed Sprint**: Phase 2 completion or Sprint 4 (not blocking, DX improvement)

---

## 🟢 Low Priority / Research (Max 5 items)

*No items currently*

---

## ✅ Recently Resolved (Archive after 2 weeks)

*No items resolved yet*

---

## 📊 Statistics
- Total items added: 3
- Total items resolved: 0
- Average resolution time: N/A
- Most common type: [BUG], [IMPROVEMENT], [DOCS]

---

## 📋 Usage Guidelines

### When to Add Items
- ✅ Bug discovered but fix deferred to avoid scope creep
- ✅ Improvement idea noticed during implementation
- ✅ Documentation update needed but not urgent
- ✅ Test gap identified but time-boxed
- ✅ Refactoring opportunity spotted
- ❌ DO NOT add if can fix in <5 minutes

### Item Format (Template)
```markdown
### [TYPE] Brief description (max 80 chars)
- **Discovered In**: Branch/PR/Context
- **Context**: What were you doing?
- **Problem**: What's the issue?
- **Impact**: Who/what affected?
- **Files**: Affected file paths
- **Effort**: S/M/L/XL
- **Related**: Links
- **Proposed Sprint**: Next/Future/Research
```

**Type Options**: `[BUG]`, `[IMPROVEMENT]`, `[REFACTOR]`, `[DOCS]`, `[TEST]`, `[TECH-DEBT]`, `[RESEARCH]`

**Effort Scale**:
- **S**: 1-2 hours
- **M**: 3-6 hours (half day)
- **L**: 1-2 days
- **XL**: 3-5 days (requires planning)

### Grooming Process (Weekly - Mondays)
1. Review all High priority → Promote to sprint or downgrade
2. Review all Medium → Keep, promote, or archive
3. Review all Low → Keep or archive
4. Move Resolved items to archive section
5. Update "Last Groomed" and "Next Grooming" dates
6. Check capacity: If >20 items total, must prioritize/archive

### Capacity Management
- **Hard Limit**: 20 total items (5 High + 10 Medium + 5 Low)
- If limit reached: MUST groom immediately
- Forces prioritization and action

### Migration to Sprint
- **High priority** items → Auto-added to next sprint candidate list
- **Medium priority** items → Reviewed during sprint planning
- **Low priority** items → Research topics or future backlog

---

## 🔗 Integration with Tools

- **plan-reviewer agent**: Checks DRAFT.md for related issues before plan approval
- **docs-consistency-checker agent**: Validates DRAFT.md format and freshness
- **sprint-retrospective-generator agent**: Includes DRAFT.md stats in retrospectives

---

**Version**: 1.0
**Created**: 2025-10-30
**Specification**: See revised plan v2.0, Critical Issue #4
