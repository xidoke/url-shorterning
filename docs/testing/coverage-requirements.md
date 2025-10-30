# Test Coverage Requirements

> Coverage standards, targets, and tracking methodology for the URL shortener

**Last Updated**: 2025-10-30
**Current Overall Coverage**: 52.18%
**Target Overall Coverage**: 80%+ by Week 8 (Sprint 4)
**Test Count**: 290 tests passing (10 test suites)

---

## Overview

Test coverage measures how much of the codebase is executed during test runs. While 100% coverage doesn't guarantee bug-free code, it provides:
- **Confidence** in refactoring
- **Documentation** of expected behavior
- **Early detection** of regressions
- **Code quality** baseline

**Philosophy**: Coverage is a **minimum threshold**, not a goal. Quality tests > high coverage.

---

## Coverage Targets

### Overall Targets

| Area | Current | Sprint 4 Target | Sprint 6 Target | Notes |
|------|---------|----------------|----------------|-------|
| **Overall** | 52.18% | 65%+ | 80%+ | Primary metric |
| **Statements** | ~52% | 65%+ | 80%+ | Lines executed |
| **Branches** | ~45% | 60%+ | 75%+ | if/else/switch paths |
| **Functions** | ~55% | 70%+ | 85%+ | Functions called |
| **Lines** | ~52% | 65%+ | 80%+ | Non-comment lines |

### By Component Type

| Component | Current | Target | Priority | Testing Strategy |
|-----------|---------|--------|----------|------------------|
| **Services** | 96%+ | 80%+ | High | ✅ Met - Unit tests |
| **Repositories** | 95%+ | 80%+ | Medium | ✅ Met - Unit tests |
| **Utilities** | 100% | 90%+ | Medium | ✅ Met - Unit tests |
| **Controllers** | 0% | 60%+ | **Critical** | 🔴 E2E tests needed |
| **Guards** | 80%+ | 80%+ | High | ✅ Met - Unit + E2E |
| **Pipes** | 70%+ | 75%+ | Medium | ⚠️ Some edge cases |
| **DTOs** | 0% | 20%+ | Low | Decorators, tested via E2E |
| **Modules** | 0% | 10%+ | Low | DI wiring, minimal logic |

---

## Current Coverage Breakdown (2025-10-30)

### By Module

```
File                                  | Statements | Branches | Functions | Lines
--------------------------------------|------------|----------|-----------|-------
src/infrastructure/cache/             |      93.75 |    83.33 |       100 | 93.33
src/infrastructure/database/          |     100.00 |      100 |       100 |   100
src/infrastructure/id-generator/      |     100.00 |    96.29 |       100 |   100
src/modules/auth/                     |      74.78 |    70.37 |     85.71 | 75.36
  auth.controller.ts                  |       0.00 |     0.00 |      0.00 |  0.00  ← Needs E2E
  auth.service.ts                     |     100.00 |    93.33 |       100 |   100  ← Excellent
  refresh-token.service.ts            |      96.55 |    83.33 |       100 | 96.36  ← Good
src/modules/links/                    |      77.66 |    75.64 |     58.06 | 78.35
  links.controller.ts                 |       0.00 |     0.00 |      0.00 |  0.00  ← Needs E2E
  links.service.ts                    |     100.00 |    92.00 |       100 |   100  ← Excellent
  links.repository.ts                 |     100.00 |    92.85 |       100 |   100  ← Excellent
src/modules/redirect/                 |      70.90 |    65.62 |     50.00 | 72.54
  redirect.controller.ts              |       0.00 |     0.00 |      0.00 |  0.00  ← Needs E2E
  redirect.service.ts                 |     100.00 |    87.50 |       100 |   100  ← Excellent
src/modules/users/                    |      66.66 |    57.14 |     57.14 | 69.56
  users.controller.ts                 |       0.00 |     0.00 |      0.00 |  0.00  ← Needs E2E
  users.service.ts                    |     100.00 |    80.00 |       100 |   100  ← Excellent
--------------------------------------|------------|----------|-----------|-------
Test Suites: 10 passed, 10 total
Tests:       290 passed, 290 total
```

**Key Insight**: Services and utilities have excellent coverage (96-100%). Controllers at 0% are dragging down overall metric. **Priority: Add E2E tests for controllers.**

---

## Coverage Requirements by Sprint

### Sprint 3 → Sprint 4 (Current Focus)

| Week | Overall | Services | Controllers | Focus Area |
|------|---------|----------|-------------|------------|
| **Baseline** (Oct 30) | 52% | 96%+ | 0% | Establish baseline |
| Week 1 (Nov 4-10) | 55%+ | 90%+ | 20%+ | Auth endpoints E2E tests |
| Week 2 (Nov 11-17) | 60%+ | 90%+ | 35%+ | Links endpoints E2E tests |
| Week 3 (Nov 18-24) | 65%+ | 90%+ | 45%+ | Users/Redirect E2E tests |
| Week 4 (Nov 25-Dec 1) | 70%+ | 90%+ | 55%+ | Rate limiting tests |

### Sprint 4 → Sprint 5 (Future)

| Week | Overall | Services | Controllers | Focus Area |
|------|---------|----------|-------------|------------|
| Week 5 (Dec 2-8) | 72%+ | 90%+ | 60%+ | API key system tests |
| Week 6 (Dec 9-15) | 75%+ | 90%+ | 60%+ | Collections API tests |
| Week 7 (Dec 16-22) | 77%+ | 90%+ | 60%+ | Advanced analytics tests |
| Week 8 (Dec 23-29) | 80%+ | 90%+ | 60%+ | **Target achieved** ✅ |

---

## Priority Areas for Improvement

### 1. Controllers (0% → 60%+) - **CRITICAL**

**Why 0%?**: Controllers are tested via E2E tests, not unit tests. Jest coverage doesn't detect E2E test execution.

**Solution**: Add comprehensive E2E test suites covering all endpoints.

**Action Items** (see DRAFT.md):
```markdown
### [IMPROVEMENT] Add E2E tests for all controllers
- **Priority**: 🔴 High
- **Effort**: L (1-2 days)
- **Files**:
  - test/auth.e2e-spec.ts (expand coverage)
  - test/links.e2e-spec.ts (expand coverage)
  - test/users.e2e-spec.ts (expand coverage)
  - test/redirect.e2e-spec.ts (already good)
- **Target**: 60%+ controller coverage via E2E
```

**Endpoints Needing Tests**:
- Auth: `/register`, `/login`, `/refresh`, `/logout`
- Links: `/links` (CRUD), `/links/:id/stats`
- Users: `/users/me`, `/users/:id`
- Redirect: `/:shortCode` (has tests, needs more edge cases)

### 2. Auth Module Edge Cases (74% → 85%+) - **HIGH**

**Current Gaps**:
- Refresh token rotation edge cases
- Expired token handling
- Invalid token formats
- Password reset flow (if implemented)

**Action Items**:
```typescript
// auth.service.spec.ts
describe('refreshTokens', () => {
  it('should rotate refresh token');
  it('should reject expired refresh token');
  it('should reject reused refresh token');
  it('should handle concurrent refresh requests');
});
```

### 3. Redirect Module Edge Cases (70% → 85%+) - **MEDIUM**

**Current Gaps**:
- Cache miss scenarios
- Database failure handling
- Invalid short code formats
- Expired link handling (410 response)

**Action Items**:
```typescript
// redirect.e2e-spec.ts
describe('GET /:shortCode', () => {
  it('should return 410 for expired links');
  it('should return 404 for invalid short codes');
  it('should handle cache failures gracefully');
  it('should track click analytics');
});
```

### 4. Users Module (66% → 80%+) - **MEDIUM**

**Current Gaps**:
- Profile update validation
- Email uniqueness checks
- Tier upgrade flows

---

## Measurement Methodology

### How to Measure Coverage

#### 1. Run Tests with Coverage

```bash
# Unit tests with coverage
pnpm test:cov

# E2E tests with coverage
pnpm test:e2e:ci  # Uses --coverage flag

# Combined coverage (unit + E2E)
pnpm test:cov && pnpm test:e2e:ci
```

#### 2. View Coverage Reports

**Terminal Output**:
```bash
pnpm test:cov | tail -30
```

**HTML Report** (detailed breakdown):
```bash
open apps/api/coverage/lcov-report/index.html
```

**Codecov** (CI/CD integration):
```bash
# Upload to Codecov (in CI)
- uses: codecov/codecov-action@v3
  with:
    files: ./apps/api/coverage/lcov.info
```

#### 3. Track Over Time

**Baseline Capture** (Sprint 3 start):
```bash
# Capture baseline
pnpm test:cov > coverage-baseline.txt

# Compare after changes
pnpm test:cov > coverage-current.txt
diff coverage-baseline.txt coverage-current.txt
```

**Git Hooks** (pre-commit):
```bash
# .husky/pre-commit
pnpm test:cov
# Fail if coverage drops below threshold
```

---

## Coverage Standards

### Minimum Thresholds (Enforced)

```json
// jest.config.js
{
  "coverageThreshold": {
    "global": {
      "statements": 80,
      "branches": 75,
      "functions": 85,
      "lines": 80
    },
    "./src/modules/**/services/*.ts": {
      "statements": 90,
      "branches": 85,
      "functions": 100,
      "lines": 90
    },
    "./src/infrastructure/**/*.ts": {
      "statements": 85,
      "branches": 80,
      "functions": 90,
      "lines": 85
    }
  }
}
```

**When to Use**:
- ✅ Enable in Sprint 5 (after reaching 80% overall)
- ❌ Don't enable now (would block development at 52%)

### Coverage Rules

**1. New Code Must Meet Target**
- All new services: 80%+ coverage
- All new utilities: 90%+ coverage
- All new endpoints: E2E tests required

**2. Refactored Code Must Maintain/Improve**
- Don't lower coverage when refactoring
- Add missing tests for uncovered branches

**3. Bug Fixes Must Add Tests**
- Write test that reproduces bug
- Verify test passes after fix
- Ensures regression prevention

**4. Critical Paths Must Have 100% Coverage**
- Authentication/authorization logic
- Payment processing (if added)
- Data transformations (IDs, encoding)
- Security-sensitive code

---

## Exceptions (Low Coverage Acceptable)

### 1. DTOs (0% coverage acceptable)

**Why**: DTOs are mostly decorators (`@IsString()`, `@IsEmail()`). Testing decorators adds minimal value.

```typescript
// create-link.dto.ts
export class CreateLinkDto {
  @IsUrl()
  @ApiProperty({ example: 'https://example.com' })
  longUrl: string;  // ← Tested via E2E, not unit tests

  @IsOptional()
  @IsString()
  @MaxLength(50)
  customAlias?: string;
}
```

**Coverage**: 0% (tested implicitly via E2E validation tests)

### 2. NestJS Modules (0% coverage acceptable)

**Why**: Modules are just DI wiring, no logic to test.

```typescript
@Module({
  imports: [DatabaseModule, CacheModule],
  providers: [LinksService, LinksRepository],
  controllers: [LinksController],
  exports: [LinksService],
})
export class LinksModule {}  // ← No logic, nothing to test
```

**Coverage**: 0% (no meaningful tests possible)

### 3. Simple Getters/Setters (<20% acceptable)

**Why**: Trivial methods with no logic.

```typescript
class User {
  getId(): bigint {
    return this.id;  // ← Trivial, no test needed
  }
}
```

---

## Coverage Anti-Patterns

### ❌ Anti-Pattern 1: Testing for Coverage's Sake

```typescript
// ❌ Bad: Useless test for coverage
it('should have a constructor', () => {
  const service = new MyService(mockDep);
  expect(service).toBeDefined();  // Adds nothing!
});

// ✅ Good: Test actual behavior
it('should validate email format', () => {
  expect(service.isValidEmail('test@example.com')).toBe(true);
});
```

### ❌ Anti-Pattern 2: Mocking Everything

```typescript
// ❌ Bad: Mocking makes test meaningless
jest.mock('./utility');
utility.doSomething.mockReturnValue(true);

it('should do something', () => {
  expect(service.method()).toBe(true);  // Just testing the mock!
});

// ✅ Good: Test real logic
it('should validate input correctly', () => {
  expect(service.validate({ /* real data */ })).toBe(true);
});
```

### ❌ Anti-Pattern 3: Lowering Standards to Meet Coverage

```typescript
// ❌ Bad: Skipping edge cases to meet coverage faster
it('should work for valid input', () => { });
// Missing: invalid input, null, undefined, edge cases

// ✅ Good: Comprehensive tests
it('should work for valid input', () => { });
it('should throw for invalid input', () => { });
it('should handle null gracefully', () => { });
it('should handle empty string', () => { });
```

---

## CI/CD Integration

### GitHub Actions - Coverage Enforcement

```yaml
# .github/workflows/test.yml
name: Test & Coverage

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Run tests with coverage
        run: pnpm test:cov

      - name: Check coverage thresholds
        run: |
          # Fail if coverage drops below 50% (current baseline)
          # Will increase to 80% in Sprint 5
          pnpm test:cov --coverageThreshold='{"global":{"statements":50}}'

      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v3
        with:
          files: ./apps/api/coverage/lcov.info
          fail_ci_if_error: true

      - name: Comment PR with coverage
        uses: codecov/codecov-action@v3
        if: github.event_name == 'pull_request'
```

### Coverage Reports on PRs

**Codecov Bot Comments**:
```markdown
## Coverage Report

**Overall Coverage**: 55.2% (+3.02%)

| File | Coverage | +/- |
|------|----------|-----|
| auth.controller.ts | 45% | +45% |
| auth.service.ts | 100% | 0% |

✅ Coverage increased - good job!
```

---

## Weekly Coverage Review

### Review Checklist

**Every Monday (Sprint Planning)**:
- [ ] Run `pnpm test:cov` and capture metrics
- [ ] Compare to previous week's coverage
- [ ] Identify modules below target
- [ ] Add uncovered areas to DRAFT.md (if not already tracked)
- [ ] Update this document if targets change

**Coverage Dashboard** (track weekly):

| Week | Date | Overall | Services | Controllers | Change | Notes |
|------|------|---------|----------|-------------|--------|-------|
| Baseline | Oct 30 | 52.18% | 96%+ | 0% | - | Initial audit |
| Week 1 | Nov 4 | - | - | - | - | Target: 55%+ |
| Week 2 | Nov 11 | - | - | - | - | Target: 60%+ |

---

## FAQ

### Q: Why is controller coverage 0% if we have E2E tests?

**A**: Jest coverage only tracks code executed during unit tests. E2E tests run in a separate process, so coverage isn't captured. This is normal and expected.

**Solution**: Use E2E test count as proxy metric (6 E2E test suites with 100+ tests = good controller coverage).

### Q: Should I write tests just to increase coverage?

**A**: No! Write tests that verify meaningful behavior. Coverage is a byproduct of good tests, not a goal.

### Q: What if I can't reach 80% coverage?

**A**: Some code is inherently hard to test (error handlers, framework integrations). Document exceptions in this file and DRAFT.md.

### Q: Do I need 100% coverage?

**A**: No. 80% is the target. 100% often requires testing trivial code, diminishing returns.

### Q: How do I test private methods?

**A**: Don't. Test public APIs. Private methods are tested indirectly. If a private method is complex, consider extracting to a utility function.

---

## Maintenance

### Update Triggers

| Trigger | Action |
|---------|--------|
| Weekly sprint planning | Update coverage dashboard |
| New coverage target set | Update tables and thresholds |
| Coverage drops below target | Add tasks to DRAFT.md |
| Major refactoring | Re-baseline coverage |
| Sprint milestone reached | Archive coverage snapshot |

### Responsible

- **Primary**: Development Team
- **Tracking**: Weekly during sprint planning
- **Automation**: Codecov bot in CI/CD

### Freshness Requirements

- **Dashboard**: Update weekly
- **Targets**: Review monthly
- **Methodology**: Update when tooling changes

---

## Next Steps

### Immediate Actions (Sprint 3-4)

1. **Add E2E tests for controllers** (0% → 60%)
   - auth.e2e-spec.ts (expand)
   - links.e2e-spec.ts (expand)
   - users.e2e-spec.ts (create)

2. **Cover auth edge cases** (74% → 85%)
   - Refresh token rotation
   - Expired token handling

3. **Cover redirect edge cases** (70% → 85%)
   - Cache failures
   - Expired links

4. **Set up Codecov** (CI/CD integration)
   - Add to GitHub Actions
   - Enable PR comments

---

**Last Updated**: 2025-10-30
**Status**: ✅ Comprehensive - Targets, tracking, enforcement
**Next Review**: Sprint 4 Week 2 (mid-November 2025)
