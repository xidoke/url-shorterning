# How to Use the Postman Collection

## Quick Start

### 1. Import Collection into Postman

1. Open Postman desktop app or web version
2. Click **Import** button (top left)
3. Select file: `postman/URL-Shortener-API.postman_collection.json`
4. Collection "URL Shortener API - E2E Tests" will appear in your Collections sidebar

### 2. Set Up Environment

Create a new environment with these variables:

| Variable | Initial Value | Current Value |
|----------|---------------|---------------|
| `base_url` | `http://localhost:3000` | (same) |
| `access_token` | (empty - auto-set) | (same) |
| `refresh_token` | (empty - auto-set) | (same) |
| `user_id` | (empty - auto-set) | (same) |
| `link_id` | (empty - auto-set) | (same) |
| `short_code` | (empty - auto-set) | (same) |

**Or** manually set environment:
1. Click **Environments** tab
2. Create new environment: "URL Shortener - Dev"
3. Add variable: `base_url` = `http://localhost:3000`
4. Save and select the environment

### 3. Start Your API Server

```bash
cd /home/xidoke/url-shorterner
pnpm dev
```

Wait for: `[NestApplication] Nest application successfully started`

### 4. Run Tests

#### Option A: Run Entire Collection
1. Right-click collection name
2. Select **Run collection**
3. Click **Run URL Shortener API - E2E Tests**
4. Watch all tests execute with automated assertions

#### Option B: Test Individual Endpoints
1. **Start with Authentication → Register New User**
   - This will auto-save `access_token` and `refresh_token` to environment
2. Test other endpoints in any order
3. All protected endpoints will automatically use the saved token

## Collection Structure

### 🔐 Authentication (5 requests)
- **Register New User** - Start here first!
  - Creates new account
  - Auto-saves tokens to environment
  - Validates FREE tier assignment
- **Login** - Login with existing credentials
- **Refresh Token** - Get new access token using refresh token
- **Logout (Single)** - Revoke current access token
- **Logout (All Devices)** - Revoke all tokens

### 🔗 Links (9 requests)
- **Create Link (Auto Short Code)** - Auto-generates random short code
- **Create Link (Custom Alias)** - Use custom short code (e.g., "my-link")
- **Create Link (With Metadata)** - Add title, description, expiry
- **Get All Links** - Paginated list with query params
- **Get Link by ID** - Fetch single link details
- **Update Link** - Change title/description
- **Disable Link** - Set status to DISABLED
- **Delete Link** - Soft delete (sets deletedAt)
- **Get Link Stats** - Click count and metadata

### 🚀 Redirect (2 requests)
- **Redirect to Long URL** - Public endpoint, no auth required
- **404 - Link Not Found** - Test error handling

### 👤 Users (1 request)
- **Get Current User Profile** - Returns authenticated user info

### ❤️ Health Check (1 request)
- **Root Endpoint** - Health check, no auth required

## Automated Test Scripts

Each request includes automated tests that validate:
- ✅ Status codes (200, 201, 401, 404, etc.)
- ✅ Response structure (`success`, `data`, error format)
- ✅ Token presence and format
- ✅ Data types and required fields
- ✅ Business logic (e.g., FREE tier assignment)
- ✅ Security (password not exposed)

**Example test output:**
```
✅ Status is 201
✅ Response has tokens
✅ User has FREE tier
✅ Password not exposed
```

## Testing Workflow

### Scenario 1: Full Happy Path
1. **Register New User** (saves tokens)
2. **Create Link (Auto Short Code)** (saves link_id, short_code)
3. **Get All Links** (see your link in list)
4. **Get Link by ID** (fetch details)
5. **Redirect to Long URL** (test redirect works)
6. **Get Link Stats** (check click count incremented)
7. **Update Link** (change title)
8. **Disable Link** (set status)
9. **Delete Link** (soft delete)

### Scenario 2: Authentication Flow
1. **Register New User**
2. **Logout (Single)**
3. **Login** (get new tokens)
4. **Refresh Token** (rotate access token)
5. **Logout (All Devices)**

### Scenario 3: Error Handling
1. **Create Link (Custom Alias)** with already-used alias → 409 Conflict
2. **Redirect to Long URL** with invalid short_code → 404
3. **Get Link by ID** with non-existent ID → 404
4. Try any protected endpoint without token → 401 Unauthorized

## Environment Variables Explained

| Variable | Description | Auto-Set By |
|----------|-------------|-------------|
| `base_url` | API base URL | Manual |
| `access_token` | JWT access token (15min expiry) | Register, Login, Refresh |
| `refresh_token` | JWT refresh token (7 days expiry) | Register, Login |
| `user_id` | Current user's ID | Register, Login |
| `link_id` | Last created link's ID | Create Link requests |
| `short_code` | Last created link's short code | Create Link requests |

## Tips

### 1. Watch Test Results
- Green ✅ = Test passed
- Red ❌ = Test failed (check Response body for error details)

### 2. Token Expiry
- Access tokens expire after **15 minutes**
- Use **Refresh Token** request to get a new one
- Or **Login** again

### 3. Database State
- Tests create real data in your database
- To reset: Run E2E tests cleanup
  ```bash
  cd apps/api
  pnpm test:e2e
  ```

### 4. Parallel Testing
- Postman can run requests in parallel
- Use **Collection Runner** → Set "Run requests" to parallel
- Be aware of rate limits (FREE tier: 100 req/hour)

### 5. Custom Test Data
- Edit request body before sending
- Change email, URLs, titles, etc.
- Save custom requests using "Save As" feature

## Troubleshooting

### ❌ "Could not get any response"
- Check API server is running: `pnpm dev`
- Verify `base_url` environment variable is set
- Check port 3000 is not blocked

### ❌ "401 Unauthorized"
- Token expired - use **Refresh Token** or **Login** again
- Check `access_token` environment variable is set
- Ensure you ran **Register New User** first

### ❌ "404 Not Found"
- Endpoint might not exist yet
- Check URL path in request
- Verify API version matches collection

### ❌ Tests Failing
- Check response body for error details
- API implementation might differ from tests
- Update test scripts if business logic changed

## Next Steps

1. **Import collection** → Postman
2. **Set up environment** → Add `base_url`
3. **Start API** → `pnpm dev`
4. **Run "Register New User"** → Get tokens
5. **Test other endpoints** → Explore API

## API Documentation Reference

For detailed API behavior, see:
- [/home/xidoke/url-shorterner/docs/INDEX.md](../docs/INDEX.md)
- [Current Sprint Status](../docs/planning/current-sprint.md)
- [E2E Test Status](../YOU-ARE-BACK-READ-THIS.md)

---

**Happy Testing! 🚀**

If you encounter issues, check:
1. API server logs: `pnpm dev` output
2. Postman Console: View → Show Postman Console
3. Test Results: Green ✅/Red ❌ indicators
