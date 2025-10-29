# Naming Conventions

> Consistent naming standards for files, variables, functions, and more

**Last Updated**: 2025-10-30
**Principle**: **Clear, Consistent, Descriptive**

---

## File Naming

### Source Files

**Rule**: `kebab-case.ts` for most files

```
✅ Correct:
users.service.ts
create-user.dto.ts
snowflake-generator.ts
api-response.interface.ts

❌ Wrong:
UsersService.ts
createUser.dto.ts
snowflake_generator.ts
```

**Exception**: React components (future)
```
UserProfile.tsx
LinkCard.tsx
```

### Test Files

**Rule**: Match source file name + suffix

```
✅ Correct:
users.service.spec.ts          # Unit test
users.e2e-spec.ts              # E2E test
snowflake-generator.spec.ts    # Unit test

❌ Wrong:
users.test.ts
users-spec.ts
test-users.ts
```

### Module Files

**Rule**: Feature name + type

```
✅ Correct:
users.module.ts
users.controller.ts
users.service.ts
users.repository.ts

❌ Wrong:
users-module.ts
usersModule.ts
users.ts
```

### Directory Names

**Rule**: `kebab-case` for directories

```
✅ Correct:
src/modules/url-shortener/
src/infrastructure/id-generator/
docs/architecture/

❌ Wrong:
src/modules/urlShortener/
src/infrastructure/idGenerator/
docs/Architecture/
```

---

## Code Naming

### Variables

**Rule**: `camelCase`, descriptive

```typescript
// ✅ Correct - clear, descriptive
const userId = 123n;
const accessToken = 'jwt...';
const isAuthenticated = true;
const userCount = 42;

// ❌ Wrong - unclear or wrong case
const uid = 123n;               // Too abbreviated
const AccessToken = 'jwt...';   // Wrong case (PascalCase)
const auth = true;              // Too vague
```

**Booleans**: Start with `is`, `has`, `can`, `should`

```typescript
// ✅ Correct
const isValid = true;
const hasPermission = false;
const canEdit = true;
const shouldRetry = false;

// ❌ Wrong
const valid = true;
const permission = false;
```

### Constants

**Rule**: `UPPER_SNAKE_CASE`

```typescript
// ✅ Correct
const MAX_RETRY_ATTEMPTS = 3;
const API_BASE_URL = 'https://api.example.com';
const DEFAULT_PAGE_SIZE = 20;

// ❌ Wrong
const maxRetryAttempts = 3;
const apiBaseUrl = 'https://api.example.com';
```

**Exception**: Object constants use camelCase

```typescript
// ✅ Correct - object with many properties
const config = {
	maxRetries: 3,
	baseUrl: 'https://api.example.com',
	timeout: 5000,
};

// Only use UPPER_SNAKE_CASE for simple constants
const MAX_RETRIES = 3;
```

### Functions

**Rule**: `camelCase`, verb-based

```typescript
// ✅ Correct - starts with verb
function getUser(id: bigint): User {}
function createLink(dto: CreateLinkDto): Link {}
function validateEmail(email: string): boolean {}
function isExpired(link: Link): boolean {}

// ❌ Wrong - noun-based or wrong case
function User(id: bigint) {}        // Wrong case
function link(dto) {}               // Not descriptive
function emailValidation(email) {}  // Noun-based
```

**Common verbs**:
- `get/fetch` - Retrieve data
- `create/add` - Create new entity
- `update/modify` - Update existing
- `delete/remove` - Delete entity
- `validate/check` - Validation
- `calculate/compute` - Computation
- `format/transform` - Transformation

### Classes

**Rule**: `PascalCase`, noun-based

```typescript
// ✅ Correct
class UsersService {}
class CreateUserDto {}
class SnowflakeGenerator {}
class AuthGuard {}

// ❌ Wrong
class usersService {}      // Wrong case
class createUser {}        // Verb-based
class Users_Service {}     // Snake case
```

### Interfaces

**Rule**: `PascalCase`, no `I` prefix

```typescript
// ✅ Correct
interface User {
	id: bigint;
	email: string;
}

interface CreateUserDto {
	email: string;
	password: string;
}

// ❌ Wrong - Hungarian notation (don't use 'I' prefix)
interface IUser {}
interface ICreateUserDto {}
```

### Types

**Rule**: `PascalCase`, descriptive

```typescript
// ✅ Correct
type UserId = bigint;
type UserTier = 'FREE' | 'PAID' | 'ENTERPRISE';
type ApiResponse<T> = {
	success: boolean;
	data: T;
};

// ❌ Wrong
type userid = bigint;           // Wrong case
type Tier = 'FREE' | ...;       // Too vague
type Response = { ... };        // Too generic
```

### Enums

**Rule**: `PascalCase` for enum, `UPPER_SNAKE_CASE` for values

```typescript
// ✅ Correct
enum HttpStatus {
	OK = 200,
	CREATED = 201,
	BAD_REQUEST = 400,
	UNAUTHORIZED = 401,
}

// ❌ Wrong
enum httpStatus {}              // Wrong case
enum HttpStatus {
	Ok = 200,                   // Wrong case
	badRequest = 400,           // Wrong case
}
```

**Note**: Prefer string union types over enums (see code-style.md).

---

## NestJS-Specific

### Controllers

**Rule**: `FeatureController`

```typescript
// ✅ Correct
@Controller('users')
export class UsersController {}

@Controller('links')
export class LinksController {}

// ❌ Wrong
export class UserController {}    // Singular
export class Users {}              // Missing suffix
```

### Services

**Rule**: `FeatureService`

```typescript
// ✅ Correct
@Injectable()
export class UsersService {}

@Injectable()
export class AuthService {}

// ❌ Wrong
export class UserService {}       // Singular
export class Auth {}               // Missing suffix
```

### Repositories

**Rule**: `FeatureRepository`

```typescript
// ✅ Correct
@Injectable()
export class UsersRepository {}

@Injectable()
export class LinksRepository {}

// ❌ Wrong
export class UserRepo {}          // Abbreviated
export class UsersData {}         // Wrong suffix
```

### DTOs

**Rule**: `Action + Feature + Dto`

```typescript
// ✅ Correct
export class CreateUserDto {}
export class UpdateLinkDto {}
export class LoginDto {}
export class RefreshTokenDto {}

// ❌ Wrong
export class UserDto {}           // Not specific
export class UserCreateDto {}    // Wrong order
export class CreateUser {}        // Missing Dto
```

### Guards

**Rule**: `FeatureGuard`

```typescript
// ✅ Correct
@Injectable()
export class AuthGuard {}

@Injectable()
export class RolesGuard {}

// ❌ Wrong
export class Authentication {}    // Not descriptive
export class AuthenticationGuard {}  // Too verbose
```

### Decorators

**Rule**: `PascalCase` or `camelCase` depending on usage

```typescript
// ✅ Correct - PascalCase for class decorators
@Public()
@CurrentUser()

// ✅ Correct - camelCase for parameter decorators
function handler(@currentUser() user: User) {}

// Convention: Match NestJS style
@Get()      // PascalCase
@Param()    // PascalCase
@Body()     // PascalCase
```

---

## Database (Prisma)

### Models

**Rule**: `PascalCase`, singular

```prisma
// ✅ Correct
model User {
  id    BigInt  @id
  email String  @unique
}

model Link {
  id        BigInt  @id
  shortCode String  @unique
}

// ❌ Wrong
model users {}        // Lowercase, plural
model user {}         // Lowercase
```

### Fields

**Rule**: `camelCase`

```prisma
// ✅ Correct
model User {
  id        BigInt   @id
  email     String   @unique
  firstName String
  createdAt DateTime @default(now())
}

// ❌ Wrong
model User {
  ID         BigInt   // PascalCase
  Email      String   // PascalCase
  first_name String   // snake_case
}
```

### Relations

**Rule**: Descriptive, matches model name

```prisma
// ✅ Correct
model User {
  links      Link[]
  collections Collection[]
}

model Link {
  user   User   @relation(fields: [userId], references: [id])
  userId BigInt
}

// ❌ Wrong
model User {
  link Link[]              // Singular
  userCollections Collection[]  // Redundant prefix
}
```

---

## API Endpoints

### Routes

**Rule**: `kebab-case`, plural nouns

```typescript
// ✅ Correct
@Controller('users')              // GET /users
@Get('short-codes')               // GET /users/short-codes

// ❌ Wrong
@Controller('Users')              // PascalCase
@Controller('user')               // Singular
@Get('shortCodes')                // camelCase
```

### Path Parameters

**Rule**: `camelCase` in code, `kebab-case` in URL

```typescript
// ✅ Correct
@Get(':shortCode')
async redirect(@Param('shortCode') shortCode: string) {}
// URL: /abc123

@Get('users/:userId/links')
async getUserLinks(@Param('userId') userId: string) {}
// URL: /users/123/links

// ❌ Wrong
@Get(':short_code')               // snake_case
@Get(':ShortCode')                // PascalCase
```

### Query Parameters

**Rule**: `camelCase`

```typescript
// ✅ Correct
@Get()
async findAll(
  @Query('pageSize') pageSize: number,
  @Query('sortBy') sortBy: string,
) {}
// URL: /users?pageSize=20&sortBy=createdAt

// ❌ Wrong
@Query('page_size')               // snake_case
@Query('PageSize')                // PascalCase
```

---

## Environment Variables

**Rule**: `UPPER_SNAKE_CASE`

```env
# ✅ Correct
DATABASE_URL=postgresql://...
JWT_SECRET=secret123
REDIS_HOST=localhost
NODE_ENV=development

# ❌ Wrong
databaseUrl=postgresql://...
JwtSecret=secret123
redis-host=localhost
```

---

## Test Naming

### Test Suites

**Rule**: Match source file structure

```typescript
// users.service.spec.ts

// ✅ Correct
describe('UsersService', () => {
  describe('create', () => {
    it('should create a user with hashed password', () => {});
  });
});

// ❌ Wrong
describe('users service', () => {});  // Lowercase
describe('test users', () => {});     // Not descriptive
```

### Test Cases

**Rule**: `should + action + condition`

```typescript
// ✅ Correct
it('should create user successfully', () => {});
it('should throw ConflictException when email exists', () => {});
it('should return null when user not found', () => {});

// ❌ Wrong
it('creates user', () => {});         // Not descriptive
it('test user creation', () => {});   // Not specific
it('user creation works', () => {});  // Vague
```

### Test Data

**Rule**: `camelCase` with descriptive prefix

```typescript
// ✅ Correct
const testUser = { email: 'test@example.com' };
const mockPrismaService = { findUnique: jest.fn() };
const expectedResult = { id: 1n, email: 'test@example.com' };

// ❌ Wrong
const user = {};                      // Not clear it's test data
const data = {};                      // Too vague
const TEST_USER = {};                 // Constants are for actual constants
```

---

## Common Abbreviations

### Allowed

- `dto` - Data Transfer Object
- `id` - Identifier
- `url` - Uniform Resource Locator
- `api` - Application Programming Interface
- `http` - HyperText Transfer Protocol
- `jwt` - JSON Web Token
- `db` - Database (in variable names)

### Avoid

- ❌ `usr` - Use `user`
- ❌ `btn` - Use `button`
- ❌ `msg` - Use `message`
- ❌ `err` - Use `error` (exception: catch blocks)
- ❌ `req` - Use `request` (exception: Express/NestJS params)
- ❌ `res` - Use `response` (exception: Express/NestJS params)

### Exceptions (Framework Conventions)

```typescript
// ✅ OK - Framework conventions
export class AppController {
  @Get()
  getHello(@Req() req: Request, @Res() res: Response) {
    // req/res are NestJS conventions
  }
}

try {
  // ...
} catch (err) {
  // err is common in catch blocks
}
```

---

## Private Members

**Rule**: Prefix with underscore `_`

```typescript
// ✅ Correct
class UsersService {
  private _cache: Map<string, User> = new Map();

  private _getCached(id: string): User | undefined {
    return this._cache.get(id);
  }
}

// ❌ Wrong
private cache: Map<string, User>;    // Missing underscore
```

**Exception**: NestJS injected dependencies (no underscore)

```typescript
// ✅ Correct - NestJS convention
@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,  // No underscore
    private readonly logger: Logger,
  ) {}

  private _cache = new Map();  // Underscore for non-injected private
}
```

---

## Workspace Packages

**Rule**: `@xidoke/feature-name`

```json
// ✅ Correct
{
  "name": "@xidoke/auth",
  "name": "@xidoke/rate-limit",
  "name": "@xidoke/api-standards"
}

// ❌ Wrong
{
  "name": "auth",               // Missing scope
  "name": "@xidoke/Auth",       // PascalCase
  "name": "@xidoke/rateLimit"   // camelCase
}
```

---

## FAQ

### Q: What if a name is too long?

**A**: Descriptive > short. Use abbreviations only if widely known.

```typescript
// ✅ Better - clear
const userAuthenticationToken = '...';

// ❌ Worse - unclear
const uaToken = '...';
```

### Q: Plural or singular for collections?

**A**: Plural for arrays/collections, singular for single items.

```typescript
// ✅ Correct
const users: User[] = [];        // Plural
const user: User = {};           // Singular
const userList: User[] = [];     // Explicit list

// ❌ Wrong
const user: User[] = [];         // Singular name for plural data
```

### Q: When to use `get` vs `fetch`?

**A**:
- `get` - Synchronous or cached data
- `fetch` - Async data from external source

```typescript
getUser(id) {}           // From local state/cache
fetchUser(id) {}         // From database/API
```

---

**Last Updated**: 2025-10-30
**Next Review**: After team feedback or naming conflicts
