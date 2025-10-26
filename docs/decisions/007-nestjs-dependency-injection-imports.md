# ADR 007: NestJS Dependency Injection Import Strategy

**Date:** 2025-10-26
**Status:** ✅ Accepted
**Deciders:** Development Team
**Tags:** #nestjs #typescript #biome #dependency-injection

---

## Context

NestJS uses **Dependency Injection (DI)** based on TypeScript metadata and decorators. For DI to work correctly, classes injected via constructor must be imported as **value imports**, not **type-only imports**.

### The Problem

TypeScript and linters (including Biome) automatically optimize imports by converting them to `type` imports when they appear to be used only for type annotations:

```typescript
// ❌ WRONG - Breaks NestJS DI
import type { PrismaService } from './prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {} // DI will FAIL!
}
```

When using `type` imports:
- The import is **erased at runtime** (TypeScript emits no JavaScript)
- NestJS **cannot resolve** the dependency at runtime
- Results in error: `Nest can't resolve dependencies of UsersService (?)`

### Why This Happens

Biome's `organizeImports` feature (and TypeScript's auto-import) see this pattern:
```typescript
constructor(private prisma: PrismaService) {}
```

They interpret `PrismaService` as only used for typing (parameter annotation), not realizing NestJS uses it as a **runtime token** for dependency injection.

---

## Decision

**We will:**

1. **NEVER use `type` imports for NestJS DI dependencies**
   - Services, repositories, providers → **value imports**
   - DTOs, interfaces, types → **type imports** ✅

2. **Disable automatic conversion in critical files**
   - Add `// biome-ignore` comments where needed
   - Keep organizeImports enabled globally for benefits (sorting, cleanup)

3. **Document this pattern in code**
   - Add comments explaining why value imports are required
   - Include in PR review checklist

4. **Educate team**
   - Update CLAUDE.md with this guideline
   - Add to onboarding documentation

---

## Implementation

### ✅ Correct Pattern

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';        // Value import for DI
import { SnowflakeService } from './snowflake.service';  // Value import for DI
import type { CreateUserDto } from './dto';              // Type import OK

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,      // DI works!
    private readonly snowflake: SnowflakeService // DI works!
  ) {}
}
```

### Import Rules Summary

| Import Type | Use Value Import | Use Type Import |
|-------------|------------------|-----------------|
| Injectable services (`@Injectable()`) | ✅ **YES** | ❌ Never |
| Repositories | ✅ **YES** | ❌ Never |
| Providers (in constructor) | ✅ **YES** | ❌ Never |
| DTOs (Data Transfer Objects) | ❌ No | ✅ **YES** |
| Interfaces | ❌ No | ✅ **YES** |
| Types | ❌ No | ✅ **YES** |
| Enums (if used only as types) | ❌ No | ✅ **YES** |

### Preventing Auto-Conversion

**Biome Configuration (DONE)**

We have disabled the `useImportType` rule in `biome.json`:

```json
{
  "linter": {
    "rules": {
      "style": {
        "useImportType": "off"  // Prevents auto-conversion to type imports
      }
    }
  }
}
```

**Why this is safe:**
- Biome's `useImportType` rule assumes all constructor parameter types should be type-only imports
- In NestJS, these are **runtime dependency injection tokens**, not just types
- Disabling this rule prevents accidental breaking of DI

**Scripts Updated:**
```bash
# Check without auto-fixing
pnpm biome:check

# Apply fixes (safe with useImportType disabled)
pnpm biome:check:fix
```

---

## Consequences

### Positive ✅

1. **DI always works** - No runtime errors from missing dependencies
2. **Clear distinction** - Easy to identify DI vs pure types
3. **Self-documenting** - Import style indicates DI usage
4. **Type safety maintained** - TypeScript still provides full type checking

### Negative ❌

1. **IDE warnings** - May show "unused import" warnings (can be ignored)
2. **Bundle size** - Slightly larger bundles (minimal impact)
3. **Manual vigilance** - Developers must resist IDE auto-fixes

### Mitigation

- **Code review**: Check for `type` imports in service constructors
- **Testing**: E2E tests will catch DI failures immediately
- **Documentation**: Keep this ADR updated and referenced

---

## Examples

### ❌ WRONG Examples

```typescript
// WRONG 1: Type import for DI dependency
import type { PrismaService } from './prisma.service';
@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {} // FAILS at runtime!
}

// WRONG 2: Type import for repository
import type { UsersRepository } from './users.repository';
@Injectable()
export class UsersService {
  constructor(private repo: UsersRepository) {} // FAILS at runtime!
}
```

### ✅ CORRECT Examples

```typescript
// CORRECT 1: Value import for DI
import { PrismaService } from './prisma.service';
import { CacheService } from './cache.service';
import type { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,   // ✅ DI works
    private readonly cache: CacheService,     // ✅ DI works
  ) {}

  async create(dto: CreateUserDto) {          // ✅ Type import OK (DTO)
    return this.prisma.user.create({ data: dto });
  }
}

// CORRECT 2: Mixed imports
import { Injectable } from '@nestjs/common';
import { CustomAliasTakenException } from '@xidoke/api-standards';  // ✅ Value (exception class)
import { LocalCacheService } from './cache.service';                 // ✅ Value (DI)
import { LinksRepository } from './links.repository';                // ✅ Value (DI)
import type { CreateLinkDto, UpdateLinkDto } from './dto';           // ✅ Type (DTOs)
import type { LinkResponse } from './interfaces';                    // ✅ Type (interface)

@Injectable()
export class LinksService {
  constructor(
    private readonly cache: LocalCacheService,
    private readonly repo: LinksRepository,
  ) {}
}
```

---

## Related

- **NestJS Dependency Injection**: https://docs.nestjs.com/providers#dependency-injection
- **TypeScript Type-Only Imports**: https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-8.html#type-only-imports-and-export
- **Biome organizeImports**: https://biomejs.dev/reference/configuration/#organizeimports

---

## Revision History

- **2025-10-26**: Initial decision - Never use `type` imports for DI dependencies
