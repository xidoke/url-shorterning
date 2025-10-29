# Git Workflow

> Branch strategy, commit messages, and pull request process

**Last Updated**: 2025-10-30
**Strategy**: Trunk-based development with feature branches

---

## Branch Strategy

### Main Branches

**`main`** - Production-ready code
- Always deployable
- Protected branch (no direct pushes)
- All changes via pull requests
- Tagged with version numbers

**`develop`** - Integration branch (optional)
- Use if you need staging environment
- Merges to `main` after QA approval
- Not currently used in this project

### Feature Branches

**Naming**: `type/description`

```bash
# ✅ Correct
feature/user-authentication
feature/api-key-system
fix/redirect-cache-bug
chore/update-dependencies
docs/api-documentation
hotfix/auth-security-issue

# ❌ Wrong
userAuthentication           # No type prefix
feature-user-auth            # Wrong separator
feature/User_Authentication  # Wrong case
```

**Types**:
- `feature/` - New features
- `fix/` - Bug fixes
- `chore/` - Maintenance (dependencies, config)
- `docs/` - Documentation only
- `refactor/` - Code refactoring
- `test/` - Adding/fixing tests
- `hotfix/` - Urgent production fixes

### Branch Lifecycle

```bash
# 1. Create branch from main
git checkout main
git pull origin main
git checkout -b feature/new-feature

# 2. Make changes and commit
git add .
git commit -m "feat: add new feature"

# 3. Push to remote
git push origin feature/new-feature

# 4. Create pull request on GitHub

# 5. After approval and merge, delete branch
git checkout main
git pull origin main
git branch -d feature/new-feature
git push origin --delete feature/new-feature
```

---

## Commit Messages

### Format

**Structure**: Conventional Commits

```
type(scope): subject

body (optional)

footer (optional)
```

### Type

**Required**: One of:
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation only
- `style` - Code style (formatting, semicolons)
- `refactor` - Code refactoring
- `perf` - Performance improvement
- `test` - Adding/fixing tests
- `chore` - Maintenance (dependencies, build)
- `ci` - CI/CD changes
- `revert` - Revert previous commit

### Scope

**Optional**: Feature or module affected

```bash
feat(auth): add JWT refresh token rotation
fix(redirect): handle expired links correctly
docs(testing): add E2E testing guide
chore(deps): update NestJS to v11
```

**Common scopes**:
- `auth` - Authentication/authorization
- `links` - Link management
- `redirect` - Redirect service
- `users` - User management
- `database` - Database/Prisma
- `api` - API layer
- `docs` - Documentation
- `deps` - Dependencies

### Subject

**Rules**:
- ✅ Imperative mood ("add" not "added")
- ✅ Lowercase
- ✅ No period at end
- ✅ Max 50 characters
- ✅ Describe WHAT changed

```bash
# ✅ Correct
feat(auth): add refresh token rotation
fix(redirect): handle cache miss gracefully
docs: update API documentation

# ❌ Wrong
feat(auth): Added refresh token rotation  # Past tense, capitalized
fix(redirect): Handles cache miss.        # Present tense, period
docs: Updated the API documentation for the auth endpoints with examples  # Too long
```

### Body

**Optional**: Explain WHY and HOW

```bash
feat(auth): add refresh token rotation

Implements automatic refresh token rotation to improve security.
Old refresh tokens are invalidated after use.

Closes #123
```

**Guidelines**:
- Wrap at 72 characters
- Separate from subject with blank line
- Explain motivation for change
- Reference issues: `Closes #123`, `Fixes #456`

### Footer

**Optional**: Breaking changes, issue references

```bash
feat(auth): change JWT payload structure

BREAKING CHANGE: JWT payload now includes `tier` field.
Clients must update token parsing logic.

Closes #789
```

### Examples

**Simple feature**:
```bash
feat(links): add custom alias support
```

**Bug fix**:
```bash
fix(redirect): prevent infinite loop on circular redirects
```

**Documentation**:
```bash
docs(testing): add E2E testing guide with examples
```

**Breaking change**:
```bash
feat(api): standardize error response format

BREAKING CHANGE: Error responses now follow RFC 9457 Problem Details.
Old error format: { error: string }
New error format: { error: { type, title, status, detail } }

Closes #456
```

**Multi-file change**:
```bash
refactor(auth): extract token logic to separate service

Move JWT generation and validation to TokenService for better
separation of concerns and testability.

- Created TokenService with generate() and validate()
- Updated AuthService to use TokenService
- Added unit tests for TokenService

Related: #234
```

---

## Pull Requests

### PR Title

**Format**: Same as commit message

```
feat(auth): add refresh token rotation
fix(redirect): handle expired links correctly
docs: update API documentation
```

### PR Description

**Template**: See `.github/pull_request_template.md`

**Sections**:
1. **Summary** - What does this PR do?
2. **Type** - Feature, fix, docs, etc.
3. **Testing** - How was it tested?
4. **Breaking Changes** - Any breaking changes?
5. **Checklist** - Pre-merge requirements

**Example**:
```markdown
## Summary
Adds automatic refresh token rotation for improved security.

## Type
- [x] Feature
- [ ] Bug fix
- [ ] Documentation
- [ ] Refactoring

## Changes
- Implemented refresh token rotation in AuthService
- Added database migration for refresh token blacklist
- Updated authentication middleware to validate tokens
- Added E2E tests for token rotation flow

## Testing
- [x] Unit tests passing
- [x] E2E tests passing
- [x] Manually tested in development

## Breaking Changes
None

## Checklist
- [x] Tests added/updated
- [x] Documentation updated
- [x] No console.log() left
- [x] TypeScript strict mode passing
```

### Review Process

**Requirements**:
1. ✅ At least 1 approval (2 for major changes)
2. ✅ All CI checks passing
3. ✅ No merge conflicts
4. ✅ Up-to-date with `main`

**Reviewer Responsibilities**:
- Check code follows standards
- Verify tests are comprehensive
- Ensure documentation is updated
- Review for security issues
- Check for performance concerns

### Merge Strategy

**Squash and Merge** (preferred)

```
Main:     A --- B --- C --- D
                     \     /
Feature Branch:       E-F-G

After Squash:
Main:     A --- B --- C --- D --- H
(H is squashed commits E+F+G)
```

**Benefits**:
- Clean linear history
- One commit per PR
- Easy to revert
- Clear changelog

**Alternatives** (when to use):
- **Rebase and Merge**: When commits in PR are already clean and logical
- **Merge Commit**: Never (creates messy history)

---

## Git Commands Reference

### Daily Workflow

```bash
# Update your local main
git checkout main
git pull origin main

# Create feature branch
git checkout -b feature/my-feature

# Make changes...
# Stage changes
git add .

# Commit with message
git commit -m "feat(scope): add feature"

# Push to remote
git push origin feature/my-feature

# Create PR on GitHub
```

### Sync with Main

```bash
# While on feature branch
git fetch origin main
git rebase origin/main

# If conflicts, resolve then:
git rebase --continue

# Force push (rebase rewrites history)
git push origin feature/my-feature --force-with-lease
```

**Note**: Use `--force-with-lease` instead of `--force` (safer).

### Amend Last Commit

```bash
# Made a mistake in last commit?
git add .
git commit --amend --no-edit

# Or edit commit message
git commit --amend -m "new message"

# Push (must force since history changed)
git push origin feature/my-feature --force-with-lease
```

### Interactive Rebase

```bash
# Clean up last 3 commits
git rebase -i HEAD~3

# In editor:
# - pick: keep commit as-is
# - reword: change commit message
# - squash: merge with previous commit
# - drop: remove commit

# After editing, force push
git push origin feature/my-feature --force-with-lease
```

### Stash Changes

```bash
# Temporarily save uncommitted changes
git stash

# List stashes
git stash list

# Apply most recent stash
git stash pop

# Apply specific stash
git stash apply stash@{1}
```

---

## Protected Branch Rules

### Main Branch

**Settings** (enforced by GitHub):
- ✅ Require pull request before merging
- ✅ Require 1 approval
- ✅ Require status checks to pass
  - CI/CD tests
  - Code quality checks
  - TypeScript type checking
- ✅ Require branches to be up to date
- ✅ No force pushes
- ✅ No deletions

**Who Can Bypass**: Repository admins only (for hotfixes)

---

## Release Process

### Versioning

**Semantic Versioning**: `MAJOR.MINOR.PATCH`

- `MAJOR` - Breaking changes
- `MINOR` - New features (backward compatible)
- `PATCH` - Bug fixes

**Examples**:
- `1.0.0` → `1.0.1` - Bug fix
- `1.0.1` → `1.1.0` - New feature
- `1.1.0` → `2.0.0` - Breaking change

### Tagging Releases

```bash
# After merging to main
git checkout main
git pull origin main

# Create tag
git tag -a v1.2.0 -m "Release v1.2.0: Add API key system"

# Push tag
git push origin v1.2.0
```

### Changelog

**Update CHANGELOG.md** with each release:

```markdown
# Changelog

## [1.2.0] - 2025-10-30

### Added
- API key system for programmatic access
- Rate limiting per user tier
- Refresh token rotation

### Fixed
- Redirect cache expiration bug
- BigInt JSON serialization

### Changed
- Updated NestJS to v11
- Improved error response format

### Removed
- Deprecated `/api/v1/legacy` endpoint
```

---

## Hotfix Process

**For urgent production bugs**:

```bash
# 1. Create hotfix branch from main
git checkout main
git pull origin main
git checkout -b hotfix/critical-bug

# 2. Fix bug and commit
git commit -m "fix: critical security vulnerability"

# 3. Push and create PR
git push origin hotfix/critical-bug

# 4. Fast-track review and merge
# (Skip normal review process if truly urgent)

# 5. Tag immediately
git tag -a v1.2.1 -m "Hotfix: Security patch"
git push origin v1.2.1

# 6. Deploy to production
```

**Hotfix criteria**:
- Security vulnerability
- Data loss risk
- Critical functionality broken
- Affecting >50% of users

---

## Common Issues

### Merge Conflicts

**Symptom**: Git can't automatically merge changes

**Solution**:
```bash
# 1. Update your branch
git fetch origin main
git rebase origin/main

# 2. Git will pause at conflicts
# Edit conflicted files (marked with <<<<<<)

# 3. After resolving, stage files
git add .

# 4. Continue rebase
git rebase --continue

# 5. Force push
git push origin feature/my-branch --force-with-lease
```

### Accidental Commit to Main

**Symptom**: Committed directly to `main` instead of feature branch

**Solution**:
```bash
# 1. Create feature branch at current commit
git branch feature/my-feature

# 2. Reset main to remote
git checkout main
git reset --hard origin/main

# 3. Continue work on feature branch
git checkout feature/my-feature
```

### Pushed Sensitive Data

**Symptom**: Accidentally committed secrets/API keys

**Solution**:
```bash
# ⚠️ URGENT - Rotate all exposed secrets FIRST!

# Then, rewrite history (if not yet merged to main)
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch path/to/secret/file" \
  --prune-empty --tag-name-filter cat -- --all

# Force push
git push origin feature/my-branch --force-with-lease

# If already in main, contact admin immediately
```

**Prevention**: Use `.gitignore` and pre-commit hooks

---

## Best Practices

### Commit Frequently

✅ **Small, focused commits**
```bash
git commit -m "feat(auth): add user model"
git commit -m "feat(auth): add authentication service"
git commit -m "feat(auth): add login endpoint"
```

❌ **One giant commit**
```bash
git commit -m "feat(auth): implement entire auth system"
```

### Write Meaningful Messages

✅ **Descriptive**
```bash
feat(redirect): add LRU cache for hot links

Implements in-memory LRU cache to reduce database load.
Cache size: 1000 entries, ~1ms latency vs 20ms database.
```

❌ **Vague**
```bash
fix: bug fix
feat: update code
chore: changes
```

### Keep PRs Small

✅ **Good PR size**: <400 lines changed
✅ **Max PR size**: <1000 lines changed

**Why**: Easier to review, faster to merge, less risky

**How**: Break large features into smaller PRs

### Test Before Pushing

```bash
# Always run before pushing
pnpm biome:check:fix
pnpm check-types
pnpm test
pnpm test:e2e
```

---

## FAQ

### Q: Should I commit often or once at the end?

**A**: Commit often! Small commits are easier to review and revert if needed.

### Q: Can I force push to my feature branch?

**A**: Yes! Force push (with `--force-with-lease`) is fine for feature branches. Never force push to `main`.

### Q: What if I forgot to create a branch?

**A**: See "Accidental Commit to Main" above. Create the branch, then reset main.

### Q: How do I write a good commit message?

**A**: Answer these:
1. **What** changed? (subject line)
2. **Why** did it change? (body)
3. **How** does it affect users? (footer if needed)

---

**Last Updated**: 2025-10-30
**Next Review**: After team growth or workflow issues arise
