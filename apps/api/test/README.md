# E2E Tests

## Overview
End-to-end tests for the URL Shortener API using Jest and Supertest.

## Test Files
- `app.e2e-spec.ts` - Basic health check test
- `auth.e2e-spec.ts` - Authentication and authorization flows
- `users.e2e-spec.ts` - User management endpoints
- `links.e2e-spec.ts` - Link CRUD operations
- `redirect.e2e-spec.ts` - Redirect functionality
- `integration.e2e-spec.ts` - Cross-module integration tests

## Prerequisites

### 1. Database Setup
E2E tests require a PostgreSQL database. Set up a test database:

```bash
# Create test database
createdb urlshortener_test

# Set DATABASE_URL in .env or export:
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/urlshortener_test?schema=public"
```

### 2. Environment Variables
Create `.env` file in `apps/api/` with:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/urlshortener_test?schema=public"
NODE_ENV=test
REGION_ID=0
WORKER_ID=0
```

### 3. Run Migrations
```bash
cd apps/api
pnpm --filter=@xidoke/database db:push
```

## Running Tests

```bash
# Run all E2E tests
pnpm test:e2e

# Run specific test file
pnpm test:e2e auth.e2e-spec

# Run with increased timeout
pnpm test:e2e --testTimeout=60000
```

## Test Utilities

Located in `helpers/test-utils.ts`:

- `createTestApp()` - Creates and initializes NestJS application
- `closeTestApp(app)` - Properly closes app and DB connections  
- `cleanupDatabase(app)` - Clears test data between tests
- `generateTestEmail()` - Creates unique test email
- `generateTestUser()` - Creates test user credentials

## Common Issues

### Jest Doesn't Exit
**Problem**: Jest hangs after tests complete.

**Solution**: Always use `closeTestApp()` in `afterAll()`:
```typescript
afterAll(async () => {
  await closeTestApp(app);
});
```

### Database Connection Errors
**Problem**: Tests fail with database connection errors.

**Solution**: 
1. Ensure PostgreSQL is running
2. Verify DATABASE_URL is correct
3. Run migrations: `pnpm --filter=@xidoke/database db:push`

### Tests Timeout
**Problem**: Tests timeout after 30 seconds.

**Solution**: Increase timeout in test file or command:
```typescript
jest.setTimeout(60000); // In test file
```
or
```bash
pnpm test:e2e --testTimeout=60000
```

## Best Practices

1. **Use `beforeAll`/`afterAll` for app lifecycle**
   ```typescript
   let app: INestApplication<App>;
   
   beforeAll(async () => {
     app = await createTestApp();
   });
   
   afterAll(async () => {
     await closeTestApp(app);
   });
   ```

2. **Clean database between tests**
   ```typescript
   afterEach(async () => {
     await cleanupDatabase(app);
   });
   ```

3. **Use unique identifiers**
   ```typescript
   const testUser = generateTestUser(); // Unique email
   ```

4. **Test in isolation**
   - Don't rely on data from other tests
   - Clean up test data after each test
   - Use transactions when possible

## Current Status

⚠️ **E2E tests are currently not fully stable** due to:
- Database connection timing issues
- Async cleanup not completing properly
- Need for dedicated test database setup

**TODO**:
- [ ] Set up dedicated test database
- [ ] Add database seeding utilities
- [ ] Improve test isolation
- [ ] Add retry logic for flaky tests
- [ ] Set up CI/CD test environment
