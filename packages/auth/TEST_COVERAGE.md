# @xidoke/auth Test Coverage

## Test Summary

**Total Tests**: 117 passed
**Test Suites**: 4 passed

## Coverage by Module

### Services (100% coverage)

#### PasswordService ([password.service.spec.ts](src/services/password.service.spec.ts))
- **Coverage**: 100% statements, 100% branches, 100% functions, 100% lines
- **Tests**: 37 tests
- **Features Tested**:
  - Password hashing with bcrypt
  - Password comparison (valid/invalid)
  - Password strength validation (8+ chars, uppercase, lowercase, numbers, special chars)
  - Edge cases (empty, very long, special characters, unicode)
  - Integration scenarios (password change flow)

#### TokenService ([token.service.spec.ts](src/services/token.service.spec.ts))
- **Coverage**: 100% statements, 75% branches, 100% functions, 100% lines
- **Tests**: 23 tests
- **Features Tested**:
  - Access token generation (15min expiry, includes userId/email/tier)
  - Refresh token generation (7day expiry, minimal payload)
  - Token verification
  - Expiration and invalid token handling
  - BigInt userId conversion
  - Token refresh flow scenarios

### CASL Authorization

#### AbilityFactory ([ability.factory.spec.ts](src/casl/ability.factory.spec.ts))
- **Coverage**: 93% statements, 50% branches, 83% functions, 95% lines
- **Tests**: 37 tests
- **Features Tested**:
  - FREE tier permissions (links only, no collections/analytics)
  - PAID tier permissions (links + collections + analytics)
  - ENTERPRISE tier permissions (all + teams + manage wildcard)
  - Tier comparison and permission escalation
  - Permission rules structure validation
  - BigInt userId conditions in rules
  - Denial reason messages

**Note**: Instance-level BigInt condition checks require integration tests with actual Prisma models. Unit tests focus on type-level permissions and rule structure.

#### PoliciesGuard ([policies.guard.spec.ts](src/guards/policies.guard.spec.ts))
- **Coverage**: 100% statements, 87% branches, 100% functions, 100% lines
- **Tests**: 20 tests
- **Features Tested**:
  - Policy enforcement with valid/invalid policies
  - Multiple policy handlers (ALL must pass)
  - User authentication requirement
  - Integration with AbilityFactory
  - Tier-based restrictions (FREE/PAID/ENTERPRISE)
  - Function-based and class-based policy handlers
  - Error metadata (userId, tier, route, method)
  - Reflector integration with CHECK_POLICIES_KEY

## Untested Modules

The following modules are not tested in this package:

- **RefreshTokenService**: Located in `apps/api/src/modules/auth/services/refresh-token.service.ts`
  - Reason: App-specific service with Prisma dependencies
  - Test file created: [refresh-token.service.spec.ts](../../apps/api/src/modules/auth/services/refresh-token.service.spec.ts)
  - Status: Requires nanoid ESM fix in apps/api Jest config

- **AuthGuard**: JWT passport guard wrapper
- **RolesGuard**: Tier-based route protection
- **JwtStrategy**: Passport JWT strategy
- **Decorators**: Metadata decorators (low priority, minimal logic)

## Running Tests

```bash
# Run all tests
pnpm --filter=@xidoke/auth test

# Run with coverage
pnpm --filter=@xidoke/auth test:cov

# Run specific test file
pnpm --filter=@xidoke/auth test src/services/password.service.spec.ts

# Watch mode
pnpm --filter=@xidoke/auth test:watch
```

## Test Infrastructure

### Jest Configuration
- **Preset**: ts-jest
- **Environment**: node
- **Coverage thresholds**: Per-file (see [jest.config.ts](jest.config.ts))
- **Mocks**: nanoid (ESM compatibility)

### Module Mocking
- **nanoid**: Mocked to avoid ESM import issues ([__mocks__/nanoid.ts](__mocks__/nanoid.ts))
- **PrismaService**: Mocked using jest.fn() in tests
- **JwtService**: Mocked for token service tests
- **Reflector**: Mocked for guard tests

## Known Issues

1. **CASL BigInt Instance Checks**
   - CASL uses `===` for equality, which fails for `BigInt` comparisons
   - Solution: Use type-level permission checks in unit tests
   - Instance-level checks require integration tests with actual Prisma models

2. **nanoid ESM Import**
   - nanoid v5 is ESM-only
   - Solution: Mock nanoid in Jest config
   - Affects: PoliciesGuard tests (imports from @xidoke/api-standards)

## Recommendations

1. **Integration Tests**: Add E2E tests for:
   - CASL instance-level permission checks with actual Prisma models
   - RefreshTokenService with real database
   - Full authentication flow

2. **Coverage Improvements**:
   - Add tests for AuthGuard
   - Add tests for RolesGuard
   - Add tests for JwtStrategy

3. **CI/CD**:
   - Run `pnpm --filter=@xidoke/auth test:cov` in pipeline
   - Enforce per-file coverage thresholds
   - Generate coverage badges
