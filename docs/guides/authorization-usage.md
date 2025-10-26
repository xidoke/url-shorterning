# Authorization Usage Guide

This guide explains how to use CASL-based authorization in the URL Shortener API.

## Overview

We use **CASL (Code Access Security Library)** with a **hybrid RBAC + ABAC** model:
- **Role-Based Access Control (RBAC)**: Tier-based permissions (FREE, PAID, ENTERPRISE)
- **Attribute-Based Access Control (ABAC)**: Resource ownership conditions
- **Policy-Based**: Declarative authorization using decorators

## Authorization Model

### MongoAbility

We use `MongoAbility` from CASL, which provides MongoDB-like query syntax for conditions:

```typescript
// Simple permission check
ability.can('read', 'Link')

// Ownership check
ability.can('update', 'Link', { userId: currentUser.id })

// Complex conditions
ability.can('delete', 'Link', {
  userId: currentUser.id,
  createdAt: { $gt: Date.now() - 86400000 }
})
```

### Actions

Defined in [`packages/auth/src/casl/casl-types.ts:22`](../../packages/auth/src/casl/casl-types.ts#L22):

```typescript
enum Action {
  Manage = "manage",  // Wildcard (all actions)
  Create = "create",
  Read = "read",
  Update = "update",
  Delete = "delete"
}
```

### Subjects

Resources that can be acted upon:
- `Link` - URL shortener links
- `Collection` - Link collections/folders
- `User` - User profiles
- `Analytics` - Usage statistics
- `Team` - Team management (future)

## Tier-Based Permissions

Configured in [`packages/auth/src/casl/ability.factory.ts:21`](../../packages/auth/src/casl/ability.factory.ts#L21):

### FREE Tier
```typescript
can(Action.Create, "Link");
can(Action.Read, "Link", { userId: user.id });
can(Action.Update, "Link", { userId: user.id });
can(Action.Delete, "Link", { userId: user.id });
cannot(Action.Create, "Collection").because("Collections require PAID tier");
cannot(Action.Read, "Analytics").because("Analytics require PAID tier");
```

**Capabilities:**
- ✅ Create, read, update, delete own links
- ❌ No collections
- ❌ No analytics
- ❌ No teams

### PAID Tier
```typescript
can(Action.Create, "Link");
can(Action.Create, "Collection");
can(Action.Read, "Analytics", { userId: user.id });
can([Action.Read, Action.Update, Action.Delete], "Link", { userId: user.id });
can([Action.Read, Action.Update, Action.Delete], "Collection", { userId: user.id });
```

**Capabilities:**
- ✅ Full CRUD on links
- ✅ Full CRUD on collections
- ✅ Analytics for own resources
- ❌ No team management

### ENTERPRISE Tier
```typescript
can(Action.Manage, "all", { userId: user.id });  // All actions on all resources
can(Action.Create, "Team");
can(Action.Read, "Team", { members: { $in: [user.id] } });
```

**Capabilities:**
- ✅ All link and collection operations
- ✅ Full analytics access
- ✅ Team creation and management
- ✅ Advanced features

## Protecting Routes

### Controller-Level Protection

Apply guards to entire controller:

```typescript
import { Controller, UseGuards } from '@nestjs/common';
import { AuthGuard, PoliciesGuard } from '@xidoke/auth';

@Controller('api/v1/links')
@UseGuards(AuthGuard, PoliciesGuard)  // All routes require auth
export class LinksController {
  // ...
}
```

**IMPORTANT:** `AuthGuard` must come **before** `PoliciesGuard` to populate user context.

### Route-Level Policies

Use `@CheckPolicies` decorator:

```typescript
import { CheckPolicies, Action } from '@xidoke/auth';

@Post()
@CheckPolicies((ability) => ability.can(Action.Create, 'Link'))
async createLink() {
  // Only users who can create links reach here
}
```

### Multiple Policy Checks

All policies must pass (AND logic):

```typescript
@Get(':id/analytics')
@CheckPolicies(
  (ability) => ability.can(Action.Read, 'Link'),
  (ability) => ability.can(Action.Read, 'Analytics')
)
async getAnalytics() {
  // User must be able to read both links AND analytics
}
```

### Public Endpoints

Bypass authentication for specific routes:

```typescript
import { Public } from '@xidoke/auth';

@Get(':shortCode')
@Public()  // No authentication required
async redirect() {
  // Anyone can access short links
}
```

## Getting Current User

Use `@CurrentUser()` decorator:

```typescript
import { CurrentUser } from '@xidoke/auth';
import type { User } from '@prisma/client';

@Get('me')
async getProfile(@CurrentUser() user: User) {
  // user contains: id, email, tier, etc.
  return this.usersService.findById(BigInt(user.id));
}
```

## Real-World Examples

### Example 1: Create Link (All Tiers)

[`apps/api/src/modules/links/links.controller.ts:39`](../../apps/api/src/modules/links/links.controller.ts#L39)

```typescript
@Post()
@CheckPolicies((ability) => ability.can(Action.Create, 'Link'))
async create(@Body() createLinkDto: CreateLinkDto, @CurrentUser() user: User) {
  return this.linksService.create(createLinkDto, BigInt(user.id));
}
```

- ✅ FREE, PAID, ENTERPRISE can create links
- User automatically extracted from JWT token

### Example 2: Read Analytics (PAID+ Only)

[`apps/api/src/modules/links/links.controller.ts:101`](../../apps/api/src/modules/links/links.controller.ts#L101)

```typescript
@Get(':id/stats')
@CheckPolicies((ability) => ability.can(Action.Read, 'Analytics'))
async getStats(@Param('id') id: string, @CurrentUser() user: User) {
  return this.linksService.getStats(BigInt(id), BigInt(user.id));
}
```

- ❌ FREE tier: Blocked (403 Forbidden)
- ✅ PAID tier: Allowed (can read analytics for own links)
- ✅ ENTERPRISE tier: Allowed (full analytics access)

### Example 3: Update Link (Ownership Check)

[`apps/api/src/modules/links/links.controller.ts:77`](../../apps/api/src/modules/links/links.controller.ts#L77)

```typescript
@Put(':id')
@CheckPolicies((ability) => ability.can(Action.Update, 'Link'))
async update(
  @Param('id') id: string,
  @Body() updateLinkDto: UpdateLinkDto,
  @CurrentUser() user: User
) {
  return this.linksService.update(BigInt(id), updateLinkDto, BigInt(user.id));
}
```

**Authorization flow:**
1. `PoliciesGuard` checks: Can user update links? (Yes for all tiers with ownership)
2. Service layer validates: Does link belong to user? (See below)

### Example 4: Public Redirect (No Auth)

[`apps/api/src/modules/redirect/redirect.controller.ts:19`](../../apps/api/src/modules/redirect/redirect.controller.ts#L19)

```typescript
@Get(':shortCode')
@Public()
async redirect(@Param('shortCode') shortCode: string) {
  // No authentication required - anyone can use short links
}
```

## Service-Layer Ownership Checks

While CASL handles role-based permissions, **ownership validation** happens in the service layer:

[`apps/api/src/modules/links/links.service.ts:67`](../../apps/api/src/modules/links/links.service.ts#L67)

```typescript
async findOne(id: bigint, userId: bigint): Promise<Link> {
  const link = await this.linksRepository.findById(id);

  if (!link) {
    throw new LinkNotFoundException('Link not found', { linkId: id.toString() });
  }

  // Ownership check
  if (link.userId !== userId) {
    throw new InsufficientPermissionsException(
      'You do not have permission to access this link',
      { linkId: id.toString(), userId: userId.toString() }
    );
  }

  return link;
}
```

**Why separate ownership checks?**
- CASL defines **what actions are allowed** (policy)
- Service layer enforces **who can access what** (data-level security)
- This allows ENTERPRISE tier to potentially override ownership in the future

## Error Responses

### 401 Unauthorized
No valid JWT token provided:

```json
{
  "type": "https://api.urlshortener.com/errors/auth.token_missing",
  "title": "Unauthorized",
  "status": 401,
  "detail": "Authentication required",
  "code": "auth.token_missing",
  "request_id": "req_abc123"
}
```

### 403 Forbidden
User lacks required permissions:

```json
{
  "type": "https://api.urlshortener.com/errors/auth.insufficient_permissions",
  "title": "Forbidden",
  "status": 403,
  "detail": "You do not have permission to perform this action",
  "code": "auth.insufficient_permissions",
  "request_id": "req_xyz789",
  "context": {
    "userId": "123",
    "tier": "FREE",
    "route": "/api/v1/links/456/stats",
    "method": "GET"
  }
}
```

## Testing Authorization

### Manual Testing with cURL

```bash
# Get JWT token (login endpoint - to be implemented)
TOKEN="your-jwt-token"

# Authenticated request
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/links

# Expected response for FREE tier trying to access analytics
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/links/123/stats
# Response: 403 Forbidden
```

### Unit Testing Policies

```typescript
import { AbilityFactory, Action } from '@xidoke/auth';

describe('Authorization', () => {
  let abilityFactory: AbilityFactory;

  beforeEach(() => {
    abilityFactory = new AbilityFactory();
  });

  it('FREE tier cannot read analytics', () => {
    const ability = abilityFactory.createForUser({
      id: '1',
      email: 'free@example.com',
      tier: 'FREE'
    });

    expect(ability.can(Action.Read, 'Analytics')).toBe(false);
  });

  it('PAID tier can read analytics', () => {
    const ability = abilityFactory.createForUser({
      id: '1',
      email: 'paid@example.com',
      tier: 'PAID'
    });

    expect(ability.can(Action.Read, 'Analytics')).toBe(true);
  });
});
```

## Best Practices

### 1. Always Use AuthGuard First

```typescript
// ✅ CORRECT
@UseGuards(AuthGuard, PoliciesGuard)

// ❌ WRONG - PoliciesGuard won't have user context
@UseGuards(PoliciesGuard, AuthGuard)
```

### 2. Keep Policies Simple

```typescript
// ✅ CORRECT - Simple, readable
@CheckPolicies((ability) => ability.can(Action.Create, 'Link'))

// ❌ WRONG - Complex logic in decorator
@CheckPolicies((ability) => {
  const canCreate = ability.can(Action.Create, 'Link');
  const hasCredits = user.credits > 0;  // Don't access user here!
  return canCreate && hasCredits;
})
```

**Complex logic belongs in the service layer**, not in policies.

### 3. Validate Ownership in Services

```typescript
// ✅ CORRECT - Service validates ownership
@CheckPolicies((ability) => ability.can(Action.Update, 'Link'))
async update(@Param('id') id: string, @CurrentUser() user: User) {
  // Service checks if link belongs to user
  return this.linksService.update(id, dto, user.id);
}

// ❌ WRONG - Controller should not validate ownership
@CheckPolicies((ability) => ability.can(Action.Update, 'Link'))
async update(@Param('id') id: string, @CurrentUser() user: User) {
  const link = await this.linksService.findById(id);
  if (link.userId !== user.id) throw new ForbiddenException();
  return this.linksService.update(id, dto);
}
```

### 4. Use Type-Safe Subjects

```typescript
// ✅ CORRECT - Type-safe string literal
@CheckPolicies((ability) => ability.can(Action.Read, 'Link'))

// ❌ WRONG - Typo not caught by TypeScript
@CheckPolicies((ability) => ability.can(Action.Read, 'Links'))  // 's' typo
```

### 5. Document Tier Requirements

```typescript
/**
 * Get link analytics
 * Requires: PAID or ENTERPRISE tier
 */
@Get(':id/stats')
@CheckPolicies((ability) => ability.can(Action.Read, 'Analytics'))
async getStats() { }
```

## Common Patterns

### Pattern 1: Tier-Restricted Endpoint

```typescript
// Only PAID/ENTERPRISE users can create collections
@Post('collections')
@CheckPolicies((ability) => ability.can(Action.Create, 'Collection'))
async createCollection(@CurrentUser() user: User) {
  // FREE tier gets 403 Forbidden
}
```

### Pattern 2: Resource with Ownership

```typescript
// All tiers can update, but only their own links
@Put(':id')
@CheckPolicies((ability) => ability.can(Action.Update, 'Link'))
async updateLink(
  @Param('id') id: string,
  @CurrentUser() user: User
) {
  // Service validates: link.userId === user.id
}
```

### Pattern 3: Admin-Only Action

```typescript
// Future: Only ENTERPRISE tier with team admin role
@Delete('users/:id')
@CheckPolicies((ability) => ability.can(Action.Manage, 'User'))
async deleteUser() {
  // Only users with "manage all" permission
}
```

## Troubleshooting

### "Authentication required" error
- Ensure `AuthGuard` is applied to the controller or route
- Check that JWT token is sent in `Authorization: Bearer <token>` header

### "You do not have permission" error
- User's tier lacks the required permission
- Check tier-based permissions in [`ability.factory.ts`](../../packages/auth/src/casl/ability.factory.ts)

### PoliciesGuard not enforcing permissions
- Verify `@CheckPolicies` decorator is applied
- Ensure `PoliciesGuard` comes **after** `AuthGuard` in `@UseGuards()`

### User not found in request
- `AuthGuard` must run before `PoliciesGuard`
- Check JWT token is valid and not expired

## Next Steps

- **Implement login endpoint** to issue JWT tokens
- **Add refresh token mechanism** for long-lived sessions
- **Implement rate limiting** per tier (FREE: 10/hour, PAID: 100/hour, ENTERPRISE: unlimited)
- **Add team-based permissions** for ENTERPRISE tier

## Related Files

- Authorization Types: [`packages/auth/src/casl/casl-types.ts`](../../packages/auth/src/casl/casl-types.ts)
- Ability Factory: [`packages/auth/src/casl/ability.factory.ts`](../../packages/auth/src/casl/ability.factory.ts)
- Policies Guard: [`packages/auth/src/guards/policies.guard.ts`](../../packages/auth/src/guards/policies.guard.ts)
- Links Controller: [`apps/api/src/modules/links/links.controller.ts`](../../apps/api/src/modules/links/links.controller.ts)
- ADR 007: [NestJS DI Import Rules](../decisions/007-nestjs-dependency-injection-imports.md)
