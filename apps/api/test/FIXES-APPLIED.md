# E2E Test Fixes Applied

## Issues Found & Fixed

### ✅ 1. Jest ESM Mock Issue
**Problem:** `jest is not defined` error in jest-setup.ts

**Fix:**
- Removed `jest.mock()` from jest-setup.ts
- Created `test/__mocks__/nanoid.ts` with simple export functions
- Updated `jest-e2e.json` to map nanoid to mock file

**Files:**
- `test/jest-setup.ts` - Removed jest.mock()
- `test/__mocks__/nanoid.ts` - Created mock
- `test/jest-e2e.json` - Added moduleNameMapper

### ✅ 2. Table Names Mismatch
**Problem:** `relation "IdempotencyKey" does not exist`

**Root Cause:** PostgreSQL tables use snake_case (`idempotency_keys`) but TRUNCATE query used PascalCase (`IdempotencyKey`)

**Fix:** Updated TRUNCATE query to use correct snake_case table names

**File:** `test/helpers/test-utils.ts`

**Before:**
```sql
TRUNCATE TABLE
  "IdempotencyKey",
  "Link",
  ...
```

**After:**
```sql
TRUNCATE TABLE
  "idempotency_keys",
  "links",
  ...
```

### ✅ 3. .env.test Loading
**Problem:** Tests were using cloud database instead of local PostgreSQL

**Fix:**
- Created `.env.test` with local database URL
- Updated `jest-setup.ts` to load `.env.test` using dotenv

**Files:**
- `.env.test` - Created with local DB config
- `test/jest-setup.ts` - Added dotenv loading

### ✅ 4. Jest CLI Option
**Problem:** `--testPathPattern` was deprecated, should be `--testPathPatterns`

**Fix:** Updated all test scripts in package.json

**File:** `package.json`

### ⏳ 5. Link Creation Failing (IN PROGRESS)
**Symptom:** `createResponse.body.data` is undefined

**Possible causes:**
1. User registration failing (foreign key constraint)
2. Snowflake ID generation issue
3. Route not properly configured
4. Authorization failing

**Next steps:**
- Run debug test to see actual API response
- Check if user registration works
- Check if authenticated requests work
- Verify link creation endpoint

## Current Test Status

✅ app.e2e-spec.ts - PASS (1 test)
⚠️ users.e2e-spec.ts - MIXED (some pass, some fail)
❌ redirect.e2e-spec.ts - FAIL (link creation fails)

## Files Modified

1. `.env.test` - Created
2. `apps/api/test/jest-e2e.json` - maxWorkers + nanoid mock mapping
3. `apps/api/test/jest-setup.ts` - dotenv loading, removed jest.mock()
4. `apps/api/test/__mocks__/nanoid.ts` - Created
5. `apps/api/test/helpers/test-utils.ts` - Fixed table names in TRUNCATE
6. `apps/api/package.json` - Fixed Jest CLI options

## Next Actions

1. Wait for debug test to complete
2. Inspect actual API responses
3. Fix link creation issue
4. Run full test suite
5. Measure performance
