# 2.2 Schema Design Principles

## The Problem: Designing for Scale

After choosing Prisma, we needed to design our database schema. The challenge: **support 100K QPS with <20ms latency** while keeping queries efficient.

Bad schema design leads to:
- **Slow queries** - Missing indexes cause full table scans
- **Poor data integrity** - No foreign key constraints
- **Maintenance nightmares** - Inconsistent naming, no soft deletes
- **Race conditions** - Concurrent updates without versioning

We needed a schema that's:
- ✅ Fast for common queries (list links, redirect lookup)
- ✅ Maintainable (clear naming, proper relations)
- ✅ Scalable (efficient indexes, no N+1 queries)
- ✅ Secure (cascade deletes, data integrity)

## The Solution: Strategic Schema Design

### 1. Naming Conventions

**Problem**: PostgreSQL uses `snake_case`, TypeScript uses `camelCase`.

**Solution**: Map between them using `@map()`:

```prisma
model User {
  id            BigInt   @id
  email         String   @unique
  passwordHash  String   @map("password_hash")  // ← Database column name
  emailVerified Boolean  @map("email_verified")
  createdAt     DateTime @map("created_at")

  @@map("users")  // ← Database table name (plural)
}
```

**In TypeScript:**
```typescript
const user = await prisma.user.findUnique({ where: { id } });
// ✅ user.passwordHash (camelCase)
```

**In Database:**
```sql
SELECT password_hash FROM users WHERE id = 123;
-- ✅ password_hash (snake_case)
```

**Pattern**:
- Schema: `camelCase` (TypeScript-friendly)
- Database: `snake_case` with `@map()`
- Tables: Plural names (`users`, `links`, `collections`)

### 2. Strategic Indexes

**Query patterns drive index design.**

#### Common Query: List User's Links

```typescript
// Query: Get user's most recent links
const links = await prisma.link.findMany({
  where: { userId },
  orderBy: { createdAt: 'desc' },
  take: 20
});
```

**Index needed:**
```prisma
model Link {
  userId    BigInt
  createdAt DateTime

  @@index([userId, createdAt(sort: Desc)])  // ← Composite index
}
```

**Why this order?**
1. Filter by `userId` first (narrows results)
2. Sort by `createdAt DESC` (pre-sorted in index)

**Result**: Query scans **only the user's links**, not the entire table.

#### Critical Query: Redirect Lookup

```typescript
// Query: Find link by short code (redirect endpoint)
const link = await prisma.link.findUnique({
  where: { shortCode: 'abc123' }
});
```

**Index needed:**
```prisma
model Link {
  shortCode String @unique @map("short_code")

  @@index([shortCode])  // ← B-tree index for fast lookup
}
```

**Why `@unique`?** Ensures no duplicate short codes + creates implicit index.

### 3. Foreign Key Relationships

**Pattern**: Always specify `onDelete` behavior to prevent orphaned data.

```prisma
model Link {
  userId BigInt
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

**`onDelete: Cascade`** - When user is deleted, all their links are deleted automatically.

**Alternative:**
```prisma
model Collection {
  links Link[]  // No direct FK, just relation
}

model Link {
  collectionId BigInt?
  collection   Collection? @relation(fields: [collectionId], references: [id])
  // No onDelete - NULL when collection deleted
}
```

**Result**: Deleting a collection leaves links intact (just removes association).

### 4. Soft Deletes

Instead of `DELETE FROM links WHERE id = 123`, use soft deletes:

```prisma
model Link {
  status    LinkStatus @default(ACTIVE)
  deletedAt DateTime?  @map("deleted_at")
}

enum LinkStatus {
  ACTIVE
  DELETED
  EXPIRED
  DISABLED
}
```

**Benefits:**
- ✅ Data recovery (user clicked delete by mistake)
- ✅ Audit trail (see what was deleted when)
- ✅ Analytics (include deleted links in reports)

**Query pattern:**
```typescript
// Active links only
const links = await prisma.link.findMany({
  where: { status: 'ACTIVE' }
});
```

**Index for this:**
```prisma
@@index([status, createdAt])  // Filter by status, sort by date
```

### 5. Optimistic Locking

Prevent race conditions when updating links:

```prisma
model Link {
  version    Int       @default(1)
  clickCount BigInt    @default(0)
}
```

**Usage:**
```typescript
async function incrementClicks(linkId: bigint, currentVersion: number) {
  const result = await prisma.link.updateMany({
    where: {
      id: linkId,
      version: currentVersion  // ← Only update if version matches
    },
    data: {
      clickCount: { increment: 1 },
      version: { increment: 1 }
    }
  });

  if (result.count === 0) {
    throw new Error('Concurrent update detected');
  }
}
```

**Why this works:** If two requests try to update at the same time, only the first succeeds. The second sees `version: currentVersion` doesn't match and fails.

### 6. Explicit Column Types

Specify database types for better control:

```prisma
model Link {
  shortCode   String  @db.VarChar(20)    // Max 20 chars
  longUrl     String  @db.Text           // No length limit
  title       String? @db.VarChar(200)   // Max 200 chars
  description String? @db.Text
}
```

**Why?**
- `VarChar` - Fixed max length, indexed efficiently
- `Text` - Unlimited length, but slower to index
- Explicit types prevent accidental schema drift

## Implementation Highlights

### User Model: Authentication Core

```prisma
model User {
  id            BigInt   @id
  email         String   @unique
  passwordHash  String   @map("password_hash")
  tier          UserTier @default(FREE)

  // Security tracking
  lastLoginAt       DateTime? @map("last_login_at")
  passwordChangedAt DateTime? @map("password_changed_at")

  // Relations
  links         Link[]
  refreshTokens RefreshToken[]

  @@map("users")
}
```

**Key decisions:**
- No `@unique` on `passwordHash` (multiple users can have same hash by chance)
- `tier` enum controls rate limits
- Track `lastLoginAt` for security analytics

### Link Model: Core Domain

```prisma
model Link {
  id           BigInt     @id
  shortCode    String     @unique @map("short_code")
  userId       BigInt     @map("user_id")
  status       LinkStatus @default(ACTIVE)

  version      Int        @default(1)  // Optimistic locking
  clickCount   BigInt     @default(0)

  deletedAt    DateTime?  @map("deleted_at")  // Soft delete
  expiresAt    DateTime?  @map("expires_at")  // Optional expiration

  user         User       @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt(sort: Desc)])
  @@index([shortCode])
  @@index([status, createdAt])
  @@map("links")
}
```

**Index strategy:**
- `[userId, createdAt]` - List user's links (most common)
- `[shortCode]` - Redirect lookup (critical path)
- `[status, createdAt]` - Filter by status

### RefreshToken Model: Security First

```prisma
model RefreshToken {
  token       String    @unique @db.VarChar(255)  // bcrypt hash
  userId      BigInt    @map("user_id")
  expiresAt   DateTime  @map("expires_at")
  revokedAt   DateTime? @map("revoked_at")

  // Security tracking
  deviceInfo  String?   @map("device_info")
  ipAddress   String?   @map("ip_address")
  lastUsedAt  DateTime? @map("last_used_at")

  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, revokedAt])  // Find active tokens
  @@index([expiresAt])          // Cleanup expired tokens
  @@map("refresh_tokens")
}
```

**Security patterns:**
- Store bcrypt hash, not plain token
- Track device and IP for fraud detection
- Composite index `[userId, revokedAt]` finds active tokens efficiently

## Mistakes We Made

### Mistake 1: Wrong Index Order

**Initial design:**
```prisma
@@index([createdAt, userId])  // ❌ WRONG ORDER
```

**Query:**
```typescript
const links = await prisma.link.findMany({
  where: { userId: 123 },
  orderBy: { createdAt: 'desc' }
});
```

**Problem**: Index scans all `createdAt` values first, then filters by `userId`. **Not efficient.**

**Fix:**
```prisma
@@index([userId, createdAt(sort: Desc)])  // ✅ Correct order
```

Now it filters by `userId` first (narrow scope), then sorts.

### Mistake 2: Missing Cascade Rules

**Initial design:**
```prisma
user User @relation(fields: [userId], references: [id])  // ❌ No onDelete
```

**Problem**: When deleting a user, got foreign key constraint error:
```
Error: Foreign key constraint failed on the field: `userId`
```

**Fix:**
```prisma
user User @relation(fields: [userId], references: [id], onDelete: Cascade)  // ✅
```

### Mistake 3: No Soft Deletes

We initially used `DELETE FROM links` which permanently removed data.

**Problem**: User deleted 100 links by accident, no way to recover.

**Fix**: Added `status` enum and `deletedAt`:
```prisma
status    LinkStatus @default(ACTIVE)
deletedAt DateTime?  @map("deleted_at")
```

Now "delete" just updates status, data stays intact.

## Guidelines

### Index Design Rules

1. **Filter first, sort second** - `[userId, createdAt]`, not `[createdAt, userId]`
2. **Index foreign keys** - Every `userId` should have an index
3. **Composite for common queries** - `[status, createdAt]` for filtered lists
4. **Don't over-index** - Each index costs write performance

### Relation Rules

1. **Always specify `onDelete`** - Cascade or SetNull, never implicit
2. **Optional relations use `?`** - `collection Collection?` for nullable FK
3. **One-to-many parent first** - `User` has `links Link[]`, `Link` has `user User`

### Column Rules

1. **Use explicit types** - `@db.VarChar(100)`, not just `String`
2. **Map to snake_case** - `@map("created_at")` for all fields
3. **Plural table names** - `@@map("users")`, not `@@map("user")`

## Summary

**Schema design principles:**
- ✅ **Naming conventions** - camelCase in schema, snake_case in DB
- ✅ **Strategic indexes** - Based on query patterns, filter-then-sort
- ✅ **Foreign keys** - Always use cascade rules
- ✅ **Soft deletes** - Status enum + deletedAt for recovery
- ✅ **Optimistic locking** - Version field for concurrent updates
- ✅ **Explicit types** - VarChar for indexed fields, Text for large content

**Key decisions:**
- Composite indexes like `[userId, createdAt(sort: Desc)]` for common queries
- `onDelete: Cascade` for owned relations (links belong to users)
- Soft deletes with status enum for data recovery
- Security tracking fields (IP, device, lastUsedAt)

With this schema, we can handle 100K QPS efficiently. Next: **Snowflake ID generation** for distributed unique IDs.

**Next:** We'll explore how Snowflake IDs work and why we chose them over UUIDs.
