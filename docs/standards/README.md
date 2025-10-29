# Code Standards

> Central hub for all code standards, conventions, and best practices

**Last Updated**: 2025-10-30
**Domain**: Code Standards (Domain 10 of 10)
**Purpose**: Ensure consistent, maintainable, high-quality codebase

---

## Quick Navigation

### 📚 Standards Documentation

- **[Code Style Guide](./code-style.md)** - Biome, TypeScript, formatting standards
- **[Naming Conventions](./naming-conventions.md)** - File, variable, function naming
- **[Git Workflow](./git-workflow.md)** - Branch strategy, commit messages, PR process

### 🔗 Related Documentation

- **[ADR Template](../decisions/ADR-TEMPLATE.md)** - Architecture decision format
- **[Testing Guide](../guides/testing.md)** - Testing standards and patterns
- **[Development Guide](../guides/development.md)** - Development workflow

---

## Standards Overview

### Purpose

Code standards ensure:
1. **Consistency** - Code looks like it was written by one person
2. **Maintainability** - Easy to understand and modify
3. **Quality** - Fewer bugs, better performance
4. **Collaboration** - Clear expectations for all contributors
5. **Scalability** - Standards that grow with the project

### Philosophy

**"Convention over Configuration"** - Follow established patterns unless there's a compelling reason to deviate.

**Key Principles**:
- ✅ **Clarity over Cleverness** - Readable code > clever code
- ✅ **Explicit over Implicit** - Clear intentions > hidden magic
- ✅ **Simple over Complex** - Simplest solution that works
- ✅ **Consistent over Perfect** - Consistent patterns > perfect solutions

---

## Quick Reference

### Code Style

**Formatter**: Biome (replaces ESLint + Prettier)

```bash
# Check and fix all issues
pnpm biome:check:fix

# Lint only
pnpm biome:lint:fix

# Format only
pnpm biome:format:fix
```

**Key Rules**:
- Tabs for indentation (2 spaces width)
- Semicolons required
- Single quotes for strings
- Trailing commas in multiline
- Max line length: 100 characters

**See**: [code-style.md](./code-style.md) for full guide

### Naming Conventions

**Files**:
- `kebab-case.ts` for most files
- `PascalCase.tsx` for React components (future)
- `*.spec.ts` for unit tests
- `*.e2e-spec.ts` for E2E tests

**Code**:
- `PascalCase` for classes, interfaces, types, enums
- `camelCase` for variables, functions, methods
- `UPPER_SNAKE_CASE` for constants
- `_prefixed` for private class members

**See**: [naming-conventions.md](./naming-conventions.md) for full guide

### Git Workflow

**Branches**:
- `main` - Production-ready code
- `develop` - Integration branch (if using GitFlow)
- `feature/description` - New features
- `fix/description` - Bug fixes
- `chore/description` - Maintenance tasks
- `docs/description` - Documentation only

**Commits**:
```
type(scope): subject

body (optional)

footer (optional)
```

**Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

**See**: [git-workflow.md](./git-workflow.md) for full guide

---

## Standards by Area

### TypeScript

**Strict Mode**: Enabled globally

```json
{
  "compilerOptions": {
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

**Type Imports**:
```typescript
// ✅ Use type imports for types/interfaces
import type { User } from './types';

// ✅ Use value imports for classes (NestJS DI)
import { PrismaService } from './prisma.service';
```

**See**: [ADR-007](../decisions/007-nestjs-dependency-injection-imports.md) for DI import rules

### NestJS

**Module Organization**:
```
src/modules/feature/
├── feature.module.ts
├── feature.controller.ts
├── feature.service.ts
├── feature.repository.ts
├── dto/
│   ├── create-feature.dto.ts
│   └── update-feature.dto.ts
├── entities/
│   └── feature.entity.ts
└── interfaces/
    └── feature.interface.ts
```

**Patterns**:
- Repository pattern for database access
- Service layer for business logic
- DTO validation with class-validator
- Guards for authentication/authorization

### Testing

**Coverage Targets**:
- Overall: 80%+
- Services: 80%+
- Controllers: 60%+ (via E2E)
- Utilities: 90%+

**File Naming**:
- Unit: `*.spec.ts` (co-located with source)
- E2E: `*.e2e-spec.ts` (in `test/` directory)

**Patterns**:
- AAA pattern (Arrange, Act, Assert)
- Mock all external dependencies
- One assertion per test (when possible)

**See**: [Testing Guide](../guides/testing.md) for comprehensive standards

### Documentation

**ADRs Required For**:
- Architectural decisions
- Technology choices
- Significant design patterns
- Long-term implications (>6 months)

**Comments**:
```typescript
// ✅ Good: Explain WHY, not WHAT
// Use LRU cache for hot links (top 1% traffic)
const cache = new LRUCache({ max: 1000 });

// ❌ Bad: Obvious comment
// Create a new cache
const cache = new LRUCache({ max: 1000 });
```

**JSDoc** (when helpful):
```typescript
/**
 * Generate Snowflake ID with timestamp, region, worker, and sequence
 *
 * @returns 64-bit unique ID (as BigInt)
 * @throws {Error} If worker ID pool exhausted
 */
export function generateId(): bigint {
  // ...
}
```

---

## Enforcement

### Pre-commit Hooks

**Husky** hooks automatically run before commits:

```bash
# .husky/pre-commit
#!/bin/sh
pnpm biome:check:fix
pnpm check-types
```

**What Gets Checked**:
- ✅ Code formatting (Biome)
- ✅ Linting errors (Biome)
- ✅ TypeScript type errors

### CI/CD

**GitHub Actions** runs on all PRs:

```yaml
- name: Check code quality
  run: |
    pnpm biome:check
    pnpm check-types
    pnpm test:cov
```

**Blocks Merge If**:
- ❌ Linting errors
- ❌ Type errors
- ❌ Test failures
- ❌ Coverage drops below threshold

### Code Review

**Required Checks**:
- [ ] Follows naming conventions
- [ ] Has appropriate tests (80%+ coverage)
- [ ] Updates documentation if needed
- [ ] No console.log() in production code
- [ ] Error handling present
- [ ] Type safety maintained

**See**: [PR Template](../../.github/pull_request_template.md) for full checklist

---

## Standard Violations

### When to Deviate

**Valid Reasons**:
- ✅ Framework requirements (NestJS patterns)
- ✅ Performance optimization (with benchmark proof)
- ✅ External library constraints
- ✅ Temporary workaround (with TODO and issue link)

**Process**:
1. Document reason in code comment
2. Create issue to revisit
3. Get approval in code review
4. Consider writing ADR if pattern might repeat

### Common Exceptions

**NestJS Decorators**:
```typescript
// Exception: Parameter decorators require value imports
import { PrismaService } from './prisma.service'; // Not type import!

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {} // DI requires value import
}
```

**See**: [ADR-007](../decisions/007-nestjs-dependency-injection-imports.md)

**Test Fixtures**:
```typescript
// Exception: Test data can have relaxed naming
const TEST_USER_FREE_TIER = { tier: 'FREE' }; // UPPER_SNAKE_CASE OK in tests
```

**Legacy Code**:
- Don't refactor everything at once
- Apply standards to new code
- Refactor gradually when touching old code

---

## Onboarding Checklist

### For New Developers

**Setup** (30 minutes):
- [ ] Read [Quick Start Guide](../guides/quick-start.md)
- [ ] Install recommended VSCode extensions
- [ ] Set up Biome in editor
- [ ] Configure git hooks (automatic via `pnpm install`)

**Standards Review** (1 hour):
- [ ] Read [Code Style Guide](./code-style.md)
- [ ] Read [Naming Conventions](./naming-conventions.md)
- [ ] Read [Git Workflow](./git-workflow.md)
- [ ] Review recent PRs for examples

**Practice** (first PR):
- [ ] Follow standards in first contribution
- [ ] Get feedback in code review
- [ ] Iterate based on feedback

### For Code Reviewers

**Focus Areas**:
1. **Standards Compliance** - Follows documented standards
2. **Test Coverage** - Appropriate tests present
3. **Documentation** - Updated if needed
4. **Security** - No obvious vulnerabilities
5. **Performance** - No obvious bottlenecks

**Provide**:
- ✅ Specific feedback with examples
- ✅ Links to relevant standards docs
- ✅ Suggestions, not demands (when appropriate)

---

## Maintenance

### Update Triggers

| Trigger | Action |
|---------|--------|
| New tool adopted (e.g., formatter) | Update code-style.md |
| Naming pattern changes | Update naming-conventions.md |
| Git workflow changes | Update git-workflow.md |
| New team standards agreed | Add to appropriate doc |
| Framework update (breaking) | Review and update all standards |

### Review Schedule

- **Monthly**: Review for outdated patterns
- **Quarterly**: Team discussion on standards improvements
- **On onboarding**: Validate standards with fresh eyes

### Responsible

- **Primary**: Development Team
- **Approval**: Tech Lead
- **Maintenance**: Update docs within 7 days of standard changes

---

## FAQ

### Q: What if standards conflict with framework best practices?

**A**: Framework best practices win. Document the exception and rationale.

Example: NestJS requires value imports for DI (see ADR-007).

### Q: Can I propose a new standard?

**A**: Yes! Process:
1. Create RFC (Request for Comments) in team discussion
2. Prototype the standard in your code
3. Get team feedback
4. Update standards docs if approved
5. Announce change to team

### Q: What if I disagree with a standard?

**A**: Bring it up in team discussion or retrospective. We can change standards, but need team consensus.

### Q: How strict are these standards?

**A**: **Strict for new code**, lenient for legacy code. Apply standards when:
- Writing new features
- Refactoring existing code
- Fixing bugs in old code

Don't refactor entire codebase just to apply standards.

### Q: What if I'm working on a prototype/experiment?

**A**: Experiments can be more relaxed, but:
- Still run Biome (auto-format)
- Still use TypeScript strict mode
- Mark clearly as "experimental" or "prototype"
- Apply full standards if experiment becomes production code

---

## Tools & Configuration

### Biome Configuration

Location: `biome.json` (root)

Key settings:
```json
{
  "formatter": {
    "indentStyle": "tab",
    "lineWidth": 100
  },
  "linter": {
    "rules": {
      "recommended": true
    }
  }
}
```

**See**: `biome.json` for complete configuration

### TypeScript Configuration

**Workspace configs**:
- `packages/typescript-config/base.json` - Base config
- `packages/typescript-config/nestjs.json` - NestJS apps
- `packages/typescript-config/library.json` - Shared packages

**Inheritance**:
```json
{
  "extends": "@xidoke/typescript-config/nestjs.json"
}
```

### VSCode Extensions

**Recommended** (`.vscode/extensions.json`):
- Biome (`biomejs.biome`)
- Prisma (`Prisma.prisma`)
- GitLens (`eamodio.gitlens`)
- Error Lens (`usernamehw.errorlens`)

---

## Resources

### Internal

- [ADRs](../decisions/) - Architecture decisions
- [Testing Guide](../guides/testing.md) - Testing standards
- [Development Guide](../guides/development.md) - Development workflow
- [CLAUDE.md](../../CLAUDE.md) - Project overview

### External

- [Biome Documentation](https://biomejs.dev/) - Formatter/linter
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html) - TypeScript guide
- [NestJS Documentation](https://docs.nestjs.com/) - NestJS best practices
- [Conventional Commits](https://www.conventionalcommits.org/) - Commit message format

---

**Last Updated**: 2025-10-30
**Domain**: Code Standards (10/10 Documentation Domains)
**Status**: ✅ Comprehensive - Style, naming, git workflow documented
**Next Review**: Sprint 5 (after team grows or major framework update)
