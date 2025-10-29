## Summary

<!-- Provide a brief description of what this PR does (1-3 sentences) -->

**Related Issue(s)**: <!-- Link to GitHub issue(s) if applicable: #123, #456 -->
**DRAFT.md Item**: <!-- If this PR resolves a DRAFT.md item, reference it here -->

---

## Type of Change

<!-- Check all that apply -->

- [ ] 🐛 **Bug fix** (non-breaking change which fixes an issue)
- [ ] ✨ **New feature** (non-breaking change which adds functionality)
- [ ] 💥 **Breaking change** (fix or feature that would cause existing functionality to not work as expected)
- [ ] 🔧 **Refactor** (code change that neither fixes a bug nor adds a feature)
- [ ] 📝 **Documentation** (changes to documentation only)
- [ ] 🎨 **Style** (formatting, missing semicolons, etc; no code change)
- [ ] ⚡ **Performance** (code change that improves performance)
- [ ] ✅ **Test** (adding missing tests or correcting existing tests)
- [ ] 🔨 **Chore** (build process, dependencies, or auxiliary tools)

---

## Changes Made

<!-- Describe the changes in detail. Include: -->
<!-- - What was changed and why -->
<!-- - Implementation approach and key decisions -->
<!-- - Any tradeoffs or alternatives considered -->

### Files Changed

<!-- List key files and what changed in each -->

- `path/to/file1.ts` - Description of changes
- `path/to/file2.ts` - Description of changes

### New Files Added

<!-- List any new files created -->

- `path/to/new-file.ts` - Purpose of this file

---

## Testing

### Test Coverage

- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] E2E tests added/updated
- [ ] Manual testing performed

### Test Results

<!-- Paste test output or screenshot -->

```bash
# Example:
pnpm test
# PASS  apps/api/src/modules/auth/auth.service.spec.ts
# PASS  apps/api/src/modules/auth/auth.controller.spec.ts
# Test Suites: 2 passed, 2 total
# Tests:       12 passed, 12 total
```

### Test Plan

<!-- How should reviewers test this change? -->

1. Step 1
2. Step 2
3. Expected result

---

## Documentation

### Documentation Updated

- [ ] CLAUDE.md updated (if developer workflows changed)
- [ ] API documentation updated (Swagger/OpenAPI)
- [ ] README updated (if setup/usage changed)
- [ ] Architecture docs updated (`docs/architecture/`)
- [ ] Code comments added/updated
- [ ] ADR created/updated (for architectural decisions)

### Related ADRs

<!-- Link to Architecture Decision Records if this PR implements a decision -->

- [ADR-XXX: Title](../docs/decisions/XXX-title.md) - Brief description

### Related Research

<!-- Link to research documents if this PR was informed by research -->

- [Research: Topic](../docs/research/topic-research.md) - Brief description

---

## Code Quality

### Standards Compliance

- [ ] Code follows [code style guide](../docs/standards/code-style.md)
- [ ] Naming follows [naming conventions](../docs/standards/naming-conventions.md)
- [ ] Git commits follow [Conventional Commits](../docs/standards/git-workflow.md)
- [ ] `pnpm biome:check` passes with no errors
- [ ] `pnpm check-types` passes with no type errors
- [ ] No console.log or debugging code left in

### Code Review

- [ ] Self-reviewed my own code
- [ ] Added comments for complex logic
- [ ] Removed commented-out code
- [ ] No unnecessary dependencies added

---

## Breaking Changes

<!-- If this is a breaking change, describe the impact and migration path -->

### What breaks?

<!-- Describe what will break for existing users/code -->

### Migration Guide

<!-- Provide step-by-step migration instructions -->

1. Step 1
2. Step 2

**None** - This PR has no breaking changes.

---

## Database Changes

<!-- If this PR includes database changes, check all that apply -->

- [ ] Prisma schema updated
- [ ] Migration created (`pnpm db:migrate`)
- [ ] Seed data updated (if needed)
- [ ] Migration tested locally
- [ ] Migration is reversible
- [ ] Database indexes added/updated

**Migration Command**:
```bash
# Example:
pnpm db:migrate
# Migration name: 20251030_add_refresh_tokens
```

**None** - This PR has no database changes.

---

## Deployment Considerations

### Environment Variables

<!-- List any new or changed environment variables -->

- `NEW_VAR` - Description and default value
- `CHANGED_VAR` - What changed and why

**None** - No environment variables changed.

### Dependencies

<!-- List any new dependencies added -->

- `package-name@version` - Why this dependency was added

**None** - No new dependencies added.

### Infrastructure

<!-- Note any infrastructure changes needed (Redis, PostgreSQL, etc.) -->

- Infrastructure change 1
- Infrastructure change 2

**None** - No infrastructure changes required.

---

## Performance Impact

<!-- Describe any performance implications -->

- [ ] Performance benchmarks run (if applicable)
- [ ] No significant performance regression
- [ ] Performance improvements documented

**Benchmarks**:
<!-- Include before/after metrics if applicable -->

```
Before: 50ms p50 latency
After:  20ms p50 latency
Improvement: 60% faster
```

**None** - No significant performance impact.

---

## Security Considerations

<!-- Describe any security implications -->

- [ ] No secrets or credentials in code
- [ ] Input validation added/updated
- [ ] Authorization checks added/updated
- [ ] Sensitive data properly handled
- [ ] No SQL injection vulnerabilities
- [ ] Dependencies scanned for vulnerabilities

**Security Notes**:
<!-- Describe any security-related changes or considerations -->

**None** - No security implications.

---

## Screenshots / Videos

<!-- If UI changes, add screenshots or videos -->

### Before

<!-- Screenshot or description of before state -->

### After

<!-- Screenshot or description of after state -->

**N/A** - This PR has no UI changes.

---

## Checklist

### Pre-Review

- [ ] PR title follows [Conventional Commits](../docs/standards/git-workflow.md) format
- [ ] Branch name follows naming convention (`type/description`)
- [ ] All commits are meaningful and follow commit message guidelines
- [ ] Code compiles and runs locally without errors
- [ ] All tests pass locally (`pnpm test` and `pnpm test:e2e`)
- [ ] No merge conflicts with target branch
- [ ] Self-review completed

### Code Quality

- [ ] Code follows [coding standards](../docs/standards/)
- [ ] No code smells or anti-patterns introduced
- [ ] Error handling is robust
- [ ] Logging is appropriate (no sensitive data logged)
- [ ] Code is DRY (Don't Repeat Yourself)

### Testing

- [ ] New code has unit tests (minimum 80% coverage)
- [ ] Integration tests added for new endpoints/features
- [ ] E2E tests added for critical user flows
- [ ] All existing tests still pass
- [ ] Manual testing completed

### Documentation

- [ ] Code is self-documenting with clear naming
- [ ] Complex logic has explanatory comments
- [ ] Public APIs have JSDoc comments
- [ ] User-facing changes documented
- [ ] Architecture decisions documented (ADRs if needed)

### Review Ready

- [ ] PR description is clear and complete
- [ ] All sections of this template are filled out
- [ ] Ready for team review

---

## Reviewer Notes

<!-- Add any specific notes for reviewers -->

### Focus Areas

<!-- What should reviewers pay special attention to? -->

1. Area 1 - Why this needs careful review
2. Area 2 - Specific concern or question

### Questions for Reviewers

<!-- Any specific questions you want reviewers to answer? -->

1. Question 1?
2. Question 2?

---

## Additional Context

<!-- Add any other context, background, or references -->

### Related PRs

<!-- Link to related PRs -->

- #123 - Description
- #456 - Description

### External References

<!-- Links to external resources, RFCs, blog posts, etc. -->

- [Link 1](https://example.com) - Description
- [Link 2](https://example.com) - Description

---

**Merge Strategy**: <!-- Squash and merge (default) | Merge commit | Rebase and merge -->

**Target Branch**: `main`

---

<!-- Thank you for contributing! 🎉 -->
