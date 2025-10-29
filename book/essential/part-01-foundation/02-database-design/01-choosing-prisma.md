# 2.1 Choosing Prisma ORM

## The Problem: Database Layer Design

After setting up our monorepo, we needed to connect to PostgreSQL. The question: **How do we interact with the database?**

We had several options:
1. **Raw SQL** with `pg` driver
2. **Query builder** like Knex.js
3. **ORM** like TypeORM or Prisma

Each has trade-offs:

**Raw SQL:**
```typescript
const result = await pool.query(
  'SELECT id, email, tier FROM users WHERE id = $1',
  [userId]
);
const user = result.rows[0]; // ❌ No type safety!
```

**Pros**: Maximum control, best performance
**Cons**: No type safety, manual migrations, SQL injection risks

**TypeORM (Decorator-based):**
```typescript
@Entity()
class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  email: string;

  @Column()
  tier: UserTier;
}

const user = await userRepository.findOne({ where: { id } }); // ✅ Type-safe
```

**Pros**: TypeScript-first, familiar Active Record pattern
**Cons**: Runtime reflection, heavy decorators, migration headaches

**Prisma (Schema-first):**
```prisma
model User {
  id    BigInt   @id
  email String   @unique
  tier  UserTier @default(FREE)
}
```

```typescript
const user = await prisma.user.findUnique({ where: { id } }); // ✅ Type-safe + autocomplete
```

**Pros**: Generated types, great DX, migrations built-in
**Cons**: Learning curve, opinionated

## The Solution: Prisma ORM

We chose **Prisma** for three reasons:

### 1. Type Safety Without Runtime Cost

Prisma generates TypeScript types from the schema. No decorators, no reflection metadata - just **pure TypeScript**:

```prisma
// schema.prisma
model User {
  id            BigInt   @id
  email         String   @unique
  passwordHash  String   @map("password_hash")
  tier          UserTier @default(FREE)
}

enum UserTier {
  FREE
  PAID
  ENTERPRISE
}
```

After running `pnpm db:generate`, we get:

```typescript
import { PrismaClient, UserTier } from '@prisma/client';

const prisma = new PrismaClient();

// ✅ Fully typed, IDE autocomplete works
const user = await prisma.user.findUnique({
  where: { email: 'test@example.com' }
});

// user.id: bigint
// user.tier: 'FREE' | 'PAID' | 'ENTERPRISE'
// user.passwordHash: string
```

**Benefit**: Catch errors at **compile-time**, not runtime.

### 2. Migration Management Built-In

Prisma includes a migration system:

```bash
# Create migration from schema changes
$ pnpm db:migrate

# Prisma detects changes and creates SQL
? Enter migration name: add_user_tier_column
```

Generated migration:
```sql
-- migration.sql
ALTER TABLE "users" ADD COLUMN "tier" TEXT NOT NULL DEFAULT 'FREE';
```

**Benefit**: Version control for database schema, safe rollbacks.

### 3. Excellent Developer Experience

**Schema is the source of truth:**
- Define schema once in `schema.prisma`
- Generate types automatically
- Database and TypeScript stay in sync

**Query API is intuitive:**
```typescript
// Find user with links
const user = await prisma.user.findUnique({
  where: { id },
  include: {
    links: {
      where: { status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }
  }
});
```

**Prisma Studio for debugging:**
```bash
$ pnpm db:studio
# Opens GUI at http://localhost:5555
```

## Implementation

### Step 1: Create Database Package

We put Prisma in a workspace package so all apps can use it:

```
packages/database/
├── prisma/
│   └── schema.prisma    # Schema definition
├── src/
│   ├── prisma.service.ts  # NestJS service
│   └── database.module.ts # NestJS module
└── package.json
```

### Step 2: Define Schema

```prisma
// packages/database/prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            BigInt   @id
  email         String   @unique
  passwordHash  String   @map("password_hash")
  tier          UserTier @default(FREE)
  createdAt     DateTime @default(now()) @map("created_at")

  links         Link[]
  refreshTokens RefreshToken[]

  @@map("users")  // Table name in database
}
```

**Key patterns:**
- `@map("snake_case")` - PostgreSQL uses snake_case
- `@@map("users")` - Plural table names
- `BigInt` for Snowflake IDs (more on this later)

### Step 3: Create NestJS Service

```typescript
// packages/database/src/prisma.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();  // Connect on app startup
  }

  async onModuleDestroy() {
    await this.$disconnect();  // Disconnect on shutdown
  }
}
```

### Step 4: Use in App

```typescript
// apps/api/src/modules/users/users.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '@xidoke/database';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email }
    });
  }
}
```

## Mistakes We Made

### Mistake 1: Forgetting to Generate Client

After modifying `schema.prisma`, we forgot to run `pnpm db:generate`. The app compiled but crashed at runtime:

```
Error: @prisma/client did not initialize yet
```

**Fix**: Add a check in CI:
```bash
# .github/workflows/ci.yml
- name: Generate Prisma Client
  run: pnpm --filter @xidoke/database db:generate
```

### Mistake 2: Using `db:push` in Production

Early on, we used `db:push` (schema sync without migrations):

```bash
$ pnpm db:push  # ❌ No migration history!
```

This worked in dev, but we couldn't rollback or see what changed.

**Fix**: Always use migrations:
```bash
$ pnpm db:migrate        # Dev: create migration
$ pnpm db:migrate:deploy # Prod: apply migrations
```

### Mistake 3: Not Using `select` for Large Objects

We fetched entire user objects when we only needed the ID:

```typescript
// ❌ Fetches all columns (including passwordHash!)
const user = await prisma.user.findUnique({ where: { id } });

// ✅ Only fetch what you need
const user = await prisma.user.findUnique({
  where: { id },
  select: { id: true, email: true }
});
```

**Lesson**: Always use `select` or `include` to control what's fetched.

## Guidelines Going Forward

### Schema Design Principles

1. **Use `@map()` for database names** - Keep schema in camelCase, database in snake_case
2. **Plural table names** - `@@map("users")`, not `@@map("user")`
3. **Always add indexes** - `@@index([userId, createdAt])` for common queries
4. **Explicit foreign keys** - Use `onDelete: Cascade` or `onDelete: SetNull`

### Development Workflow

```bash
# 1. Edit schema.prisma
vim packages/database/prisma/schema.prisma

# 2. Generate types
pnpm --filter @xidoke/database db:generate

# 3. Create migration
pnpm --filter @xidoke/database db:migrate

# 4. Test changes
pnpm test
```

### Production Checklist

- [ ] All migrations tested in staging
- [ ] Migration is reversible (or has rollback plan)
- [ ] No data loss in destructive changes
- [ ] Indexes added for performance
- [ ] Connection pooling configured

## Summary

**Why Prisma won:**
- ✅ **Type safety** - Generated types, no runtime decorators
- ✅ **Migrations** - Built-in versioning and rollback
- ✅ **Developer experience** - Autocomplete, Prisma Studio, intuitive API
- ✅ **Performance** - Efficient queries, connection pooling

**Key decisions:**
- Put Prisma in `@xidoke/database` workspace package
- Use migrations (`db:migrate`), never `db:push` in production
- Schema is source of truth, types are generated
- Always use `select` to fetch only needed fields

With Prisma in place, we had a type-safe, migration-friendly database layer. Next challenge: **generating unique IDs across distributed servers** (Snowflake IDs).

**Next:** We'll explore Snowflake ID generation and why we chose it over UUIDs.
