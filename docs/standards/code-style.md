# Code Style Guide

> Formatting, linting, and style standards using Biome

**Last Updated**: 2025-10-30
**Tool**: Biome (replaces ESLint + Prettier)
**Config**: `biome.json` (root)

---

## Overview

We use **Biome** for all code formatting and linting. Biome is:
- **Fast** - 25x faster than ESLint + Prettier
- **Zero Config** - Works out of the box
- **All-in-One** - Replaces ESLint + Prettier + Import Sorter
- **TypeScript Native** - Built for TypeScript

**Philosophy**: Let tools handle formatting, focus on logic.

---

## Quick Start

### Run Biome

```bash
# Check and auto-fix all issues (recommended)
pnpm biome:check:fix

# Check only (no changes)
pnpm biome:check

# Format only
pnpm biome:format:fix

# Lint only
pnpm biome:lint:fix
```

### Editor Integration

**VSCode** (recommended):
1. Install extension: `biomejs.biome`
2. Enable format on save:
   ```json
   {
     "editor.formatOnSave": true,
     "editor.defaultFormatter": "biomejs.biome"
   }
   ```

**Result**: Code auto-formats on every save!

---

## Formatting Rules

### Indentation

**Rule**: Tabs (rendered as 2 spaces)

```typescript
// ✅ Correct
function example() {
	const x = 1; // Tab indentation
	if (x) {
		console.log('hello'); // Tab indentation
	}
}

// ❌ Wrong
function example() {
  const x = 1; // Space indentation - Biome will fix
}
```

**Why tabs**: Better accessibility (users can set their preferred width).

### Line Width

**Rule**: Max 100 characters

```typescript
// ✅ Correct - under 100 chars
const result = calculateSomething(param1, param2);

// ✅ Correct - auto-wrapped at 100 chars
const result = calculateSomethingWithVeryLongFunctionNameAndManyParameters(
	param1,
	param2,
	param3,
);

// ❌ Wrong - over 100 chars (Biome will wrap)
const result = calculateSomethingWithVeryLongFunctionNameAndManyParameters(param1, param2, param3);
```

### Quotes

**Rule**: Double quotes for strings (matches JSON, most common in TypeScript)

```typescript
// ✅ Correct
const message = "Hello, world!";
const sql = "SELECT * FROM users WHERE id = 1";

// ❌ Wrong (Biome will fix)
const message = 'Hello, world!';
```

**Exception**: Single quotes to avoid escaping
```typescript
// ✅ OK - avoids escaping
const html = '<div class="container">Content</div>';
```

### Semicolons

**Rule**: Required

```typescript
// ✅ Correct
const x = 1;
const y = 2;

// ❌ Wrong (Biome will fix)
const x = 1
const y = 2
```

**Why**: Prevents ASI (Automatic Semicolon Insertion) bugs.

### Trailing Commas

**Rule**: Required in multiline

```typescript
// ✅ Correct
const obj = {
	foo: 1,
	bar: 2, // Trailing comma
};

const arr = [
	1,
	2,
	3, // Trailing comma
];

// ❌ Wrong (Biome will fix)
const obj = {
	foo: 1,
	bar: 2 // Missing trailing comma
};
```

**Why**: Cleaner diffs when adding new items.

---

## Linting Rules

### No Unused Variables

**Rule**: All variables must be used

```typescript
// ✅ Correct
const x = 1;
console.log(x);

// ❌ Wrong - 'y' is declared but never used
const y = 2;
```

**Exception**: Prefix with underscore
```typescript
// ✅ OK - underscore indicates intentionally unused
function example(_unusedParam: string) {
	// ...
}
```

### No Explicit Any

**Rule**: Avoid `any` type (use `unknown` instead)

```typescript
// ✅ Correct
function processData(data: unknown) {
	if (typeof data === 'string') {
		// Now TypeScript knows data is string
		return data.toUpperCase();
	}
}

// ⚠️ Allowed but discouraged
function processData(data: any) {
	return data.toUpperCase(); // No type safety!
}
```

**When `any` is OK**:
- Third-party library without types
- Temporary during migration
- Type is truly unknowable

**Rule**: Always add comment explaining why:
```typescript
// OK: BigInt.prototype doesn't have toJSON type definition
(BigInt.prototype as any).toJSON = function () {
	return this.toString();
};
```

### No Console in Production

**Rule**: No `console.log` in production code

```typescript
// ✅ Correct - use logger
import { Logger } from '@nestjs/common';

@Injectable()
export class UsersService {
	private readonly logger = new Logger(UsersService.name);

	create(dto: CreateUserDto) {
		this.logger.log('Creating user'); // Proper logging
	}
}

// ❌ Wrong - console.log (removed by Biome)
console.log('Creating user');
```

**Exception**: Scripts and development utilities
```typescript
// scripts/generate-tokens.js
console.log('Generated token:', token); // OK in scripts
```

### Import Organization

**Rule**: Imports auto-sorted by Biome

```typescript
// ✅ Correct - Biome auto-sorts
import { Injectable } from '@nestjs/common';
import type { CreateUserDto } from './dto';
import { PrismaService } from './prisma.service';

// Groups:
// 1. Node built-ins (e.g., 'node:fs')
// 2. External packages (@nestjs, etc.)
// 3. Internal packages (@xidoke/*)
// 4. Relative imports ('./', '../')
```

**Type Imports**: Use `import type` for types/interfaces (Biome will suggest)

```typescript
// ✅ Correct
import type { User } from './types';
import { PrismaService } from './prisma.service'; // Value import for DI

// ❌ Wrong - mixing types and values (Biome will fix)
import { User, PrismaService } from './types';
```

---

## TypeScript Style

### Type Annotations

**Rule**: Use type inference when obvious

```typescript
// ✅ Correct - type inference
const count = 0; // TypeScript infers: number
const users = []; // TypeScript infers: never[] (should add type if used later)

// ✅ Correct - explicit when inference fails
const users: User[] = [];
const result: Promise<string> = fetchData();

// ❌ Wrong - redundant type annotation
const count: number = 0;
```

### Interfaces vs Types

**Rule**: Use `interface` for objects, `type` for unions/aliases

```typescript
// ✅ Correct - interface for object shape
interface User {
	id: bigint;
	email: string;
	name: string;
}

// ✅ Correct - type for union
type Role = 'FREE' | 'PAID' | 'ENTERPRISE';

// ✅ Correct - type for alias
type UserId = bigint;

// ❌ Wrong - type for object (prefer interface)
type User = {
	id: bigint;
	email: string;
};
```

**Why**: Interfaces can be extended/merged, better for public APIs.

### Enums vs Union Types

**Rule**: Prefer string union types over enums

```typescript
// ✅ Correct - string union (better type safety)
type UserTier = 'FREE' | 'PAID' | 'ENTERPRISE';

// ❌ Wrong - enum (less type-safe)
enum UserTier {
	FREE = 'FREE',
	PAID = 'PAID',
	ENTERPRISE = 'ENTERPRISE',
}
```

**Exception**: When you need reverse mapping or const enum

### Null vs Undefined

**Rule**: Prefer `null` for intentional absence, `undefined` for "not set"

```typescript
// ✅ Correct
let user: User | null = null; // Explicitly no user
let cachedData: Data | undefined = undefined; // Not yet set

// Patterns
function findUser(id: string): User | null {
	return database.find(id) || null; // null if not found
}

function getCached(key: string): Data | undefined {
	return cache.get(key); // undefined if not cached
}
```

---

## NestJS-Specific Style

### Decorators

**Rule**: One decorator per line (readability)

```typescript
// ✅ Correct
@Controller('users')
@UseGuards(AuthGuard)
@ApiTags('Users')
export class UsersController {
	@Get()
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Get all users' })
	async findAll() {
		// ...
	}
}

// ❌ Wrong - multiple decorators on one line
@Get() @ApiBearerAuth() @ApiOperation({ summary: '...' })
async findAll() {}
```

### Injectable Services

**Rule**: Use `@Injectable()` decorator, prefer `private readonly` for dependencies

```typescript
// ✅ Correct
@Injectable()
export class UsersService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: Logger,
	) {}
}

// ❌ Wrong - missing readonly
constructor(private prisma: PrismaService) {}
```

### Module Imports

**Rule**: Group imports logically

```typescript
@Module({
	imports: [
		// External modules
		ConfigModule,
		JwtModule,

		// Internal modules
		DatabaseModule,
		CacheModule,
	],
	providers: [UsersService, UsersRepository],
	controllers: [UsersController],
	exports: [UsersService],
})
export class UsersModule {}
```

---

## Prisma Style

### Query Organization

**Rule**: Use select for specific fields, include for relations

```typescript
// ✅ Correct - select specific fields
const user = await prisma.user.findUnique({
	where: { id },
	select: {
		id: true,
		email: true,
		tier: true,
		// Don't select password!
	},
});

// ✅ Correct - include for relations
const user = await prisma.user.findUnique({
	where: { id },
	include: {
		links: true,
	},
});

// ❌ Wrong - fetching all fields including sensitive ones
const user = await prisma.user.findUnique({
	where: { id },
});
```

### BigInt Handling

**Rule**: Convert BigInt to string at serialization boundary

```typescript
// ✅ Correct - convert at API boundary
return {
	id: link.id.toString(),
	userId: link.userId.toString(),
	shortCode: link.shortCode,
};

// ❌ Wrong - returning BigInt directly (JSON serialization fails)
return link; // Error: Do not know how to serialize a BigInt
```

---

## Comments

### When to Comment

**Rule**: Explain WHY, not WHAT

```typescript
// ✅ Good - explains reasoning
// Use LRU cache for hot links (top 1% of traffic)
// Reduces database load by 80% in production
const cache = new LRUCache({ max: 1000 });

// ❌ Bad - obvious comment
// Create an LRU cache with max 1000 items
const cache = new LRUCache({ max: 1000 });
```

### TODOs

**Rule**: Always link to issue

```typescript
// ✅ Good - actionable TODO with issue link
// TODO(#123): Implement rate limiting per user tier
// See: https://github.com/xidoke/url-shortener/issues/123
function createLink() {}

// ❌ Bad - vague TODO
// TODO: Add rate limiting
function createLink() {}
```

### JSDoc (Optional)

**Use for**:
- Public APIs
- Complex algorithms
- Exported functions from packages

```typescript
/**
 * Generate Snowflake ID with embedded timestamp
 *
 * @returns 64-bit unique ID (as BigInt)
 * @throws {Error} If worker ID pool exhausted
 *
 * @example
 * const id = generateId();
 * console.log(id); // 1234567890123456789n
 */
export function generateId(): bigint {
	// ...
}
```

---

## Error Handling

### Throwing Errors

**Rule**: Use NestJS HTTP exceptions

```typescript
// ✅ Correct - NestJS exceptions
import { NotFoundException, BadRequestException } from '@nestjs/common';

if (!user) {
	throw new NotFoundException('User not found');
}

if (!dto.email) {
	throw new BadRequestException('Email is required');
}

// ❌ Wrong - generic Error
throw new Error('User not found');
```

### Try-Catch

**Rule**: Only catch specific errors you can handle

```typescript
// ✅ Correct - specific error handling
try {
	await this.emailService.send(email);
} catch (error) {
	if (error instanceof EmailDeliveryError) {
		// Handle known error
		this.logger.warn('Email delivery failed, queuing for retry');
		await this.queueRetry(email);
	} else {
		// Re-throw unknown errors
		throw error;
	}
}

// ❌ Wrong - swallowing all errors
try {
	await this.emailService.send(email);
} catch {
	// Silently failing
}
```

---

## Performance Patterns

### Avoid N+1 Queries

**Rule**: Use Prisma `include` or batching

```typescript
// ✅ Correct - single query with include
const users = await prisma.user.findMany({
	include: {
		links: true, // Fetched in single query
	},
});

// ❌ Wrong - N+1 queries
const users = await prisma.user.findMany();
for (const user of users) {
	user.links = await prisma.link.findMany({
		where: { userId: user.id }, // N additional queries!
	});
}
```

### Async/Await

**Rule**: Use `Promise.all` for parallel operations

```typescript
// ✅ Correct - parallel execution
const [user, links, stats] = await Promise.all([
	prisma.user.findUnique({ where: { id } }),
	prisma.link.findMany({ where: { userId: id } }),
	getStats(id),
]);

// ❌ Wrong - sequential execution (slow!)
const user = await prisma.user.findUnique({ where: { id } });
const links = await prisma.link.findMany({ where: { userId: id } });
const stats = await getStats(id);
```

---

## Biome Configuration

### Current Settings

Location: `biome.json` (root)

```json
{
	"$schema": "https://biomejs.dev/schemas/1.9.4/schema.json",
	"vcs": {
		"enabled": true,
		"clientKind": "git",
		"useIgnoreFile": true
	},
	"files": {
		"ignoreUnknown": false,
		"ignore": ["**/node_modules", "**/dist", "**/build", "**/.turbo"]
	},
	"formatter": {
		"enabled": true,
		"indentStyle": "tab",
		"lineWidth": 100
	},
	"linter": {
		"enabled": true,
		"rules": {
			"recommended": true,
			"complexity": {
				"noExtraBooleanCast": "error"
			},
			"style": {
				"noNonNullAssertion": "warn"
			}
		}
	},
	"javascript": {
		"formatter": {
			"quoteStyle": "double",
			"semicolons": "always",
			"trailingCommas": "all"
		}
	}
}
```

### Disabled Rules (NestJS Compatibility)

```json
{
	"linter": {
		"rules": {
			"suspicious": {
				"noExplicitAny": "off" // Sometimes needed for NestJS decorators
			}
		}
	}
}
```

---

## IDE Configuration

### VSCode Settings

Location: `.vscode/settings.json`

```json
{
	"editor.formatOnSave": true,
	"editor.defaultFormatter": "biomejs.biome",
	"editor.codeActionsOnSave": {
		"quickfix.biome": "explicit",
		"source.organizeImports.biome": "explicit"
	},
	"[typescript]": {
		"editor.defaultFormatter": "biomejs.biome"
	},
	"[json]": {
		"editor.defaultFormatter": "biomejs.biome"
	}
}
```

### Recommended Extensions

- `biomejs.biome` - Biome formatter/linter
- `Prisma.prisma` - Prisma schema formatting
- `dbaeumer.vscode-eslint` - Not needed! (Biome replaces)
- `esbenp.prettier-vscode` - Not needed! (Biome replaces)

---

## Pre-commit Hooks

### Automatic Formatting

Husky runs Biome before every commit:

```bash
# .husky/pre-commit
#!/bin/sh
pnpm biome:check:fix
pnpm check-types
```

**Result**: No unformatted code can be committed!

---

## FAQ

### Q: Biome vs ESLint + Prettier?

**A**: Biome is 25x faster and combines both tools. We've fully migrated.

### Q: Can I use Prettier for one file?

**A**: No, mixing formatters causes conflicts. Use Biome exclusively.

### Q: How do I ignore a Biome rule?

**A**: Use `// biome-ignore`:
```typescript
// biome-ignore lint/suspicious/noExplicitAny: Third-party library without types
const data: any = externalLib.getData();
```

### Q: Why tabs instead of spaces?

**A**: Accessibility. Users can set their preferred tab width (2, 4, 8 spaces).

---

**Last Updated**: 2025-10-30
**Tool Version**: Biome 2.2.7
**Next Review**: After Biome major version update
