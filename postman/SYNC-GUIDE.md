# Postman Collection Sync Guide

> Automated synchronization of Postman collection from Swagger/OpenAPI specification

**Last Updated**: 2025-10-30
**Auto-Sync Status**: ✅ Enabled (GitHub Actions)

---

## Overview

The Postman collection is automatically generated from the Swagger/OpenAPI specification to ensure it stays in sync with the actual API implementation.

### Benefits

✅ **Always Up-to-Date**: Collection reflects current API endpoints
✅ **No Manual Maintenance**: Automatically syncs on API changes
✅ **Single Source of Truth**: Swagger/OpenAPI is the source
✅ **CI/CD Integration**: Runs automatically on push to main/develop

---

## Automatic Sync (GitHub Actions)

### When Does It Run?

The sync workflow runs automatically when:
- **Push to main/develop** with changes to:
  - `apps/api/src/**/*.controller.ts` (API endpoints)
  - `apps/api/src/**/*.dto.ts` (request/response types)
  - `apps/api/src/main.ts` (Swagger configuration)
  - `packages/*/src/**/*.dto.ts` (shared DTOs)

### How It Works

```
1. API changes pushed to GitHub
   ↓
2. GitHub Actions detects controller/DTO changes
   ↓
3. Workflow starts API server
   ↓
4. Fetches OpenAPI JSON from /docs-json
   ↓
5. Converts to Postman collection format
   ↓
6. Commits updated collection if changed
   ↓
7. Collection available in postman/ directory
```

### Workflow File

Location: [.github/workflows/sync-postman.yml](../.github/workflows/sync-postman.yml)

**Triggers**:
- Push to main/develop (with API file changes)
- Manual trigger via GitHub Actions UI

---

## Manual Sync (Local Development)

### Prerequisites

1. **API server running**:
   ```bash
   pnpm dev
   # API should be accessible at http://localhost:3000
   ```

2. **Swagger docs enabled** (development mode):
   ```bash
   # Check if accessible
   curl http://localhost:3000/docs-json
   ```

### Run Sync Script

```bash
# Sync from local API (default)
node scripts/sync-postman.js

# Sync from custom URL
node scripts/sync-postman.js --url=https://api.example.com/docs-json

# Custom output location
node scripts/sync-postman.js --output=my-collection.json

# Show help
node scripts/sync-postman.js --help
```

### Script Output

```
🚀 Postman Collection Sync

Configuration:
  OpenAPI URL: http://localhost:3000/docs-json
  Output File: /home/user/project/postman/URL-Shortener-API.postman_collection.json

📥 Fetching OpenAPI spec from: http://localhost:3000/docs-json
✅ OpenAPI spec fetched successfully
   Title: URL Shortener API
   Version: 1.0
   Endpoints: 18

🔄 Converting OpenAPI to Postman collection...
✅ Conversion complete
   Groups: 5
   Total requests: 18

💾 Saving Postman collection to: postman/URL-Shortener-API.postman_collection.json
✅ Postman collection saved successfully
   File size: 16.5 KB

✅ Sync complete! 🎉

Next steps:
  1. Import collection into Postman
  2. Set 'base_url' environment variable
  3. Start testing your API!
```

---

## Collection Structure

### Generated Elements

The automated sync generates:

**1. Collection Info**
- Name: From OpenAPI `info.title`
- Description: From OpenAPI `info.description`
- Version: From OpenAPI `info.version`

**2. Environment Variables**
- `base_url`: From OpenAPI `servers[0].url`
- `access_token`: Empty (set by auth requests)
- `refresh_token`: Empty (set by auth requests)

**3. Authentication**
- Collection-level Bearer auth
- Uses `{{access_token}}` variable
- Auto-applied to protected endpoints

**4. Request Groups**
- Organized by OpenAPI tags
- Examples: Authentication, Links, Users, Redirect

**5. Requests**
- Method: From OpenAPI operation
- URL: From OpenAPI path
- Headers: Content-Type, Authorization (if needed)
- Body: Generated from request schema
- Auth: Applied based on `security` field

**6. Example Data**
- Generated from `example` fields in schemas
- Fallback to type-based defaults
- Email format for `email` type
- Numeric defaults for numbers

---

## Customization

### Adding Manual Test Scripts

The auto-generated collection can be enhanced with manual test scripts:

1. **Import auto-generated collection** into Postman
2. **Add test scripts** to requests:
   ```javascript
   // postman/tests/auth-tests.js
   pm.test("Status is 201", () => {
     pm.response.to.have.status(201);
   });

   pm.test("Has access token", () => {
     pm.expect(pm.response.json()).to.have.property('accessToken');
   });
   ```
3. **Export enhanced collection** manually
4. **Keep in separate file** (e.g., `postman/Enhanced-Collection.json`)

### Maintaining Custom Endpoints

For endpoints not in Swagger (e.g., webhooks, admin routes):

1. Create custom folder in Postman
2. Add manual requests
3. Export to separate collection file
4. Document in `postman/CUSTOM-ENDPOINTS.md`

---

## Sync Workflow (Developer)

### Step 1: Make API Changes

```bash
# Add new endpoint or modify existing
# Example: apps/api/src/modules/links/links.controller.ts

@Get(':id/analytics')
@ApiOperation({ summary: 'Get link analytics' })
async getAnalytics(@Param('id') id: string) {
  // Implementation
}
```

### Step 2: Verify Swagger Docs

```bash
# Start API
pnpm dev

# Visit Swagger UI
open http://localhost:3000/docs

# Verify new endpoint appears
```

### Step 3: Sync Postman Collection

**Option A: Auto-sync (on push to main/develop)**
```bash
git add .
git commit -m "feat: add link analytics endpoint"
git push origin main
# GitHub Actions will auto-sync
```

**Option B: Manual sync (local)**
```bash
node scripts/sync-postman.js
git add postman/URL-Shortener-API.postman_collection.json
git commit -m "docs(postman): sync collection with new analytics endpoint"
git push
```

### Step 4: Import Updated Collection

```bash
# In Postman
1. Click "Import" button
2. Select updated collection file
3. Choose "Replace" to update existing
4. Test new endpoints
```

---

## Troubleshooting

### Issue: API Server Not Running

**Symptom**:
```
❌ Error: Cannot connect to http://localhost:3000/docs-json
   Make sure the API server is running: pnpm dev
```

**Solution**:
```bash
# Start API server
pnpm dev

# Wait for "Application is running on: http://localhost:3000"

# Then run sync again
node scripts/sync-postman.js
```

### Issue: Swagger Docs Not Available

**Symptom**:
```
HTTP 404: Not Found
```

**Solution**:
Swagger is only enabled in development mode:
```bash
# Set NODE_ENV to development
export NODE_ENV=development
pnpm dev

# Or check main.ts configuration
# Swagger setup should be inside: if (isDevelopment) { ... }
```

### Issue: GitHub Actions Sync Fails

**Symptom**:
Workflow fails with API startup error

**Solution**:
1. Check workflow logs in GitHub Actions
2. Ensure DATABASE_URL and JWT_SECRET secrets are set
3. Verify API builds successfully locally: `pnpm build`
4. Check for missing environment variables

### Issue: Collection Import Fails in Postman

**Symptom**:
"Invalid collection format" error

**Solution**:
1. Validate JSON format: `cat postman/*.json | jq .`
2. Check Postman collection schema version (v2.1.0)
3. Re-run sync script with `--output` to new file
4. Try importing the new file

---

## Advanced Usage

### Sync from Staging/Production

```bash
# Sync from staging environment
node scripts/sync-postman.js --url=https://staging-api.example.com/docs-json

# Sync from production (if docs enabled)
node scripts/sync-postman.js --url=https://api.example.com/docs-json
```

**Note**: Swagger docs should be disabled in production for security. Use staging for sync.

### Manual GitHub Actions Trigger

1. Go to GitHub → Actions → "Sync Postman Collection"
2. Click "Run workflow"
3. (Optional) Enter custom API URL
4. Click "Run workflow" button

### Pre-commit Hook

Add to `.husky/pre-commit` to sync automatically before commits:

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Check if API files changed
if git diff --cached --name-only | grep -qE '(controller|dto|main\.ts)'; then
  echo "API files changed, syncing Postman collection..."

  # Only sync if API is running
  if curl -s http://localhost:3000/docs-json > /dev/null 2>&1; then
    node scripts/sync-postman.js
    git add postman/URL-Shortener-API.postman_collection.json
    echo "✅ Postman collection synced"
  else
    echo "⚠️  API not running, skipping Postman sync"
    echo "   Run 'pnpm dev' and 'node scripts/sync-postman.js' manually"
  fi
fi
```

---

## Maintenance

### Update Triggers

| Trigger | Action |
|---------|--------|
| New API endpoint | Auto-sync via GitHub Actions |
| DTO schema change | Auto-sync via GitHub Actions |
| Swagger config change | Auto-sync via GitHub Actions |
| Manual test scripts added | Export enhanced collection manually |
| Custom endpoints added | Document in CUSTOM-ENDPOINTS.md |

### Responsible

- **Auto-sync**: GitHub Actions (on push to main/develop)
- **Manual sync**: Developers (when testing locally)
- **Enhanced collection**: Manual export after adding test scripts

### Freshness Requirements

- **Auto-generated collection**: Synced automatically on API changes
- **Enhanced collection**: Update monthly or after major API changes
- **This guide**: Update when sync process changes

---

## FAQ

### Q: Should I commit the Postman collection?

**A**: Yes! The collection should be version-controlled:
- Auto-sync commits changes automatically
- Developers can track API evolution
- Easy to roll back if needed

### Q: Can I add custom test scripts?

**A**: Yes, but keep two versions:
- `URL-Shortener-API.postman_collection.json` - Auto-generated (committed)
- `Enhanced-Collection.json` - Manually enhanced with tests (optional)

Or add tests after importing the auto-generated collection.

### Q: What if I want to keep the old manual collection?

**A**: Rename it before syncing:
```bash
mv postman/URL-Shortener-API.postman_collection.json postman/Manual-Collection-BACKUP.json
node scripts/sync-postman.js
```

### Q: How do I sync multiple environments?

**A**: Run sync for each environment with different output files:
```bash
node scripts/sync-postman.js --url=http://localhost:3000/docs-json --output=postman/Dev-Collection.json
node scripts/sync-postman.js --url=https://staging.example.com/docs-json --output=postman/Staging-Collection.json
```

### Q: Can I disable auto-sync?

**A**: Yes, delete or rename the GitHub Actions workflow:
```bash
mv .github/workflows/sync-postman.yml .github/workflows/sync-postman.yml.disabled
```

---

## Further Reading

- [OpenAPI Specification](https://swagger.io/specification/) - OpenAPI/Swagger standard
- [Postman Collection Format](https://schema.postman.com/) - Postman schema docs
- [Swagger UI Documentation](https://swagger.io/tools/swagger-ui/) - Swagger UI guide
- [GitHub Actions Documentation](https://docs.github.com/en/actions) - GitHub Actions guide

---

**Last Updated**: 2025-10-30
**Status**: ✅ Auto-sync enabled via GitHub Actions
**Next Review**: Sprint 4 (after API stabilizes)
