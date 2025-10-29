# Testing Documentation

> Central hub for all testing documentation, guidelines, and test results

**Last Updated**: 2025-10-30
**Domain**: Testing (Domain 4 of 10)
**Current Coverage**: 52.18% overall, 290 tests passing

---

## Quick Navigation

### 📚 Strategy & Guidelines

- **[Testing Guide](../guides/testing.md)** - Main testing strategy and quick start
- **[Unit Testing Guidelines](./unit-testing.md)** - Unit test patterns and best practices
- **[E2E Testing Guidelines](./e2e-testing.md)** - End-to-end testing strategy
- **[Coverage Requirements](./coverage-requirements.md)** - Coverage targets and tracking

### 📊 Test Results & Reports

- **[FINAL-SUMMARY.md](./FINAL-SUMMARY.md)** - Sprint 2 authorization testing (Oct 26, 2025)
- **[FINAL-TEST-RESULTS.md](./FINAL-TEST-RESULTS.md)** - Detailed test execution results
- **[authorization-test-results.md](./authorization-test-results.md)** - Authorization test details

---

## Testing Domain Overview

### Purpose

The testing domain provides:
1. **Strategy documentation** - How and what to test
2. **Guidelines** - Best practices for writing tests
3. **Coverage requirements** - Quality standards and targets
4. **Test results** - Historical test execution records
5. **CI/CD integration** - Automated testing workflows

### Documentation Structure

```
docs/testing/
├── README.md                          # This file - navigation hub
├── unit-testing.md                    # Unit test guidelines
├── e2e-testing.md                     # E2E test guidelines
├── coverage-requirements.md           # Coverage targets & tracking
│
└── results/                           # Test results (historical)
    ├── FINAL-SUMMARY.md              # Sprint 2 testing summary
    ├── FINAL-TEST-RESULTS.md         # Detailed test results
    └── authorization-test-results.md  # Authorization testing
```

**Note**: Historical test results (`FINAL-*.md`) are kept for reference but are not actively maintained. Current test status is tracked via `pnpm test:cov`.

---

## Current Test Status

### Coverage Summary (2025-10-30)

| Area | Coverage | Target | Status |
|------|----------|--------|--------|
| **Overall** | 52.18% | 80%+ | 🔴 Below Target |
| **Services** | 96%+ | 80%+ | ✅ Exceeds Target |
| **Controllers** | 0% | 60%+ | 🔴 Needs Work |
| **Repositories** | 95%+ | 80%+ | ✅ Exceeds Target |
| **Utilities** | 100% | 90%+ | ✅ Exceeds Target |

**Test Count**: 290 tests passing (10 test suites)

### Priority Areas for Improvement

1. **Controllers** (0% → 60% target)
   - Add E2E tests for all endpoints
   - Test authentication/authorization flows
   - Verify error responses (404, 401, 403, 422)

2. **Auth Module Edge Cases**
   - Refresh token rotation
   - Expired token handling
   - Invalid token formats

3. **Rate Limiting**
   - Test tier-based limits
   - Verify rate limit headers
   - Test limit exhaustion

---

## Testing Strategy at a Glance

### Three-Tier Approach

```
E2E Tests (20%)
└─ Full application flows
   └─ Database + Redis + API

Integration Tests (30%)
└─ Component interactions
   └─ Service + Repository + Database

Unit Tests (50%)
└─ Business logic
   └─ Pure functions, isolated services
```

### What to Test

**High Priority** (80%+ coverage required):
- ✅ Business logic in services
- ✅ Authentication and authorization flows
- ✅ Critical paths (link creation → redirect)
- ✅ Error handling and edge cases
- ✅ Data transformations and validation

**Medium Priority** (60%+ coverage):
- ⏳ Controller endpoints (E2E tests)
- ⏳ Cache invalidation logic
- ⏳ Rate limiting behavior
- ⏳ Idempotency handling

**Low Priority** (20%+ coverage):
- 🔹 DTOs with only decorators
- 🔹 Simple getters/setters
- 🔹 NestJS modules (DI wiring)

---

## Quick Start

### Run Tests

```bash
# All tests
pnpm test

# Unit tests only
pnpm test

# E2E tests only
pnpm test:e2e

# With coverage
pnpm test:cov
```

### Write a New Test

**Unit Test**:
```typescript
// users.service.spec.ts
describe('UsersService', () => {
  it('should create a user', async () => {
    // Arrange
    const dto = { email: 'test@example.com', password: 'Pass123!' };

    // Act
    const result = await service.create(dto);

    // Assert
    expect(result).toHaveProperty('id');
    expect(result.email).toBe(dto.email);
  });
});
```

**E2E Test**:
```typescript
// auth.e2e-spec.ts
describe('POST /api/v1/auth/register', () => {
  it('should register a new user', () => {
    return request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'new@example.com', password: 'Pass123!' })
      .expect(201)
      .expect((res) => {
        expect(res.body).toHaveProperty('accessToken');
      });
  });
});
```

**See**: [Testing Guide](../guides/testing.md) for complete examples

---

## Testing Best Practices

### Unit Testing

✅ **DO**:
- Mock all external dependencies
- Test both success and error paths
- Use descriptive test names
- Follow AAA pattern (Arrange, Act, Assert)
- Keep tests fast (<10ms each)

❌ **DON'T**:
- Test framework behavior (NestJS, Prisma)
- Test simple getters/setters
- Use real database in unit tests
- Test DTOs with only decorators

### E2E Testing

✅ **DO**:
- Test full user flows
- Use real database (test instance)
- Verify HTTP status codes AND bodies
- Clean up test data after each test
- Use unique identifiers (avoid collisions)

❌ **DON'T**:
- Test every edge case in E2E (use unit tests)
- Share state between tests
- Hardcode IDs or timestamps
- Skip database cleanup

### General

✅ **DO**:
- Run tests before committing
- Update tests when changing code
- Keep coverage above 80% for new code
- Document complex test setups

❌ **DON'T**:
- Skip tests to "fix later"
- Commit failing tests
- Lower coverage to pass CI
- Test implementation details (test behavior)

---

## Coverage Requirements

### Sprint 3 Targets

| Week | Overall | Services | Controllers | Notes |
|------|---------|----------|-------------|-------|
| **Current** | 52% | 96%+ | 0% | Baseline |
| Week 1 | 55% | 90%+ | 20%+ | Add auth E2E tests |
| Week 2 | 60% | 90%+ | 40%+ | Add links E2E tests |
| Week 4 | 70% | 90%+ | 50%+ | Add rate limit tests |
| Week 8 | 80%+ | 90%+ | 60%+ | Target achieved |

### Measurement Methodology

```bash
# Generate coverage report
pnpm test:cov

# View detailed HTML report
open apps/api/coverage/lcov-report/index.html

# Check coverage in CI
pnpm test:e2e:ci  # Includes coverage upload to Codecov
```

**See**: [Coverage Requirements](./coverage-requirements.md) for detailed targets

---

## Test Commands Reference

### Development

```bash
# Quick feedback loop
pnpm test:watch                    # Watch mode, re-run on changes

# Fast E2E tests (development)
pnpm test:e2e:fast                 # <1s tests only

# Debug failing test
pnpm test:debug                    # Attach debugger
```

### Pre-Commit

```bash
# Full validation
pnpm test                          # All unit tests
pnpm test:e2e                      # All E2E tests
pnpm test:cov                      # With coverage
```

### CI/CD

```bash
# Optimized for CI
pnpm test:e2e:ci                   # Parallel workers, coverage upload
```

**See**: [Testing Guide - Commands Reference](../guides/testing.md#test-commands-reference)

---

## Historical Test Results

### Sprint 2 Authorization Testing (Oct 26, 2025)

**Status**: ✅ **21/21 tests passing (100%)**

**Key Achievements**:
- JWT authentication working
- CASL authorization policies implemented
- Tier-based permissions (FREE/PAID/ENTERPRISE)
- Ownership-based access control
- RFC 9457 error responses
- BigInt serialization fixed
- Route ordering fixed

**Files**:
- [FINAL-SUMMARY.md](./FINAL-SUMMARY.md) - Sprint 2 summary (264 lines)
- [FINAL-TEST-RESULTS.md](./FINAL-TEST-RESULTS.md) - Detailed results (309 lines)
- [authorization-test-results.md](./authorization-test-results.md) - Authorization details (493 lines)

**Note**: These are historical records. Current test status is tracked via `pnpm test:cov`.

---

## Integration with Other Domains

### CLAUDE.md
- Testing strategy referenced for AI context
- Test commands included in development workflow
- Coverage targets inform implementation decisions

### Sprint Planning
- Test coverage is a sprint goal (80% by Week 8)
- Test gaps feed into DRAFT.md as improvement tasks
- E2E tests validate acceptance criteria

### CI/CD
- Automated test execution on all PRs
- Coverage reporting to Codecov
- Test failures block merges

### DRAFT.md
- Test gaps discovered during development tracked in DRAFT.md
- Example: "Add E2E tests for rate limiting" (Medium priority)

---

## Maintenance & Updates

### Update Triggers

| Trigger | Action | Files to Update |
|---------|--------|-----------------|
| New test pattern | Document pattern | unit-testing.md or e2e-testing.md |
| Coverage target change | Update targets | coverage-requirements.md, README.md |
| New test command | Update reference | testing.md, README.md |
| Test strategy change | Update strategy | testing.md, README.md |
| Sprint test milestone | Archive results | Create new `sprint-X-results.md` |

### Responsible

- **Primary**: Development Team
- **Reviews**: Weekly during sprint planning
- **Automation**: docs-consistency-checker agent (Phase 3)

### Freshness Requirements

- **Strategy docs** (testing.md, guidelines): Update within 7 days of strategy changes
- **Coverage tracking**: Update weekly with sprint progress
- **Test results**: Archive at sprint end, keep latest in README
- **This README**: Update monthly or when structure changes

---

## Agents Integration (Phase 3)

### test-coverage-analyzer Agent

**Purpose**: Automatically identify test gaps and suggest improvements

**Capabilities**:
- Analyze coverage reports to find untested code paths
- Identify modules below coverage targets
- Suggest specific test cases for uncovered branches
- Track coverage trends over time

**Status**: Planned for Phase 3 (Agent Development)

### docs-consistency-checker Agent

**Relevance**: Validates testing documentation freshness

**Checks**:
- Coverage targets in README match coverage-requirements.md
- Test command examples are up-to-date
- Links to test files are valid
- Historical results are properly archived

**Status**: Planned for Phase 3 (Agent Development)

---

## FAQ

### Q: Why is controller coverage 0%?

**A**: Controllers are primarily tested via E2E tests, not unit tests. E2E tests verify full request → response flows, which is more valuable than mocking HTTP requests in unit tests. Target is 60% via E2E tests.

### Q: Do I need to test DTOs?

**A**: DTOs with only decorators (`@IsString()`, `@IsEmail()`) don't need unit tests - they're tested implicitly via E2E tests. DTOs with logic (transformations, custom validators) should be unit tested.

### Q: Should I test private methods?

**A**: No. Test public APIs only. Private methods are implementation details tested indirectly via public methods. If a private method is complex enough to need direct testing, consider extracting it to a utility function.

### Q: How do I test authenticated endpoints?

**A**: See [E2E Testing Guidelines - Authentication](./e2e-testing.md#testing-authenticated-endpoints) for JWT token generation and attachment patterns.

### Q: Tests pass locally but fail in CI. Why?

**A**: Common causes: missing environment variables, database not seeded, timing issues. See [Testing Guide - Common Issues](../guides/testing.md#common-issues--solutions).

---

## Next Steps

### For New Developers

1. Read [Testing Guide](../guides/testing.md) - Comprehensive strategy
2. Review [Unit Testing Guidelines](./unit-testing.md) - Learn unit test patterns
3. Review [E2E Testing Guidelines](./e2e-testing.md) - Learn E2E test patterns
4. Run `pnpm test:cov` - See current coverage
5. Pick a module below 80% coverage - Write tests!

### For Sprint 3-4

**Priority Tasks** (see DRAFT.md):
1. Add E2E tests for controllers (0% → 60% target)
2. Test rate limiting behavior (tier-based limits)
3. Test API key system (when implemented)
4. Add performance tests (redirect <20ms validation)

---

**Last Updated**: 2025-10-30
**Domain**: Testing (4/10 Documentation Domains)
**Status**: ✅ Comprehensive - Strategy, guidelines, coverage tracking
**Next Review**: Sprint 4 planning (early November 2025)
