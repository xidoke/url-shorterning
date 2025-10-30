# CodeRabbit + Claude Code Workflow Guide

> **Last Updated**: 2025-10-30
> **Purpose**: Comprehensive guide for using CodeRabbit with Claude Code for AI-powered code reviews

---

## 🎯 Overview

**CodeRabbit** là AI code review tool có thể tự động review PRs và generate prompts cho Claude Code.

**Workflow**: CodeRabbit reviews PR → Generates prompts → Claude Code executes fixes → Repeat

**Key Feature**: `--prompt-only` mode generates actionable prompts without making changes.

---

## 🚀 Quick Start

### **Step 1: Enable CodeRabbit on GitHub**

1. Go to https://coderabbit.ai
2. Sign in with GitHub
3. Install CodeRabbit app on your repository
4. Select `xidoke/url-shorterner`
5. Grant required permissions

### **Step 2: Configuration**

Configuration file already created: `.coderabbit.yaml`

**Key settings**:
- ✅ Auto-review enabled for PRs
- ✅ Prompt generation enabled (`prompt_only: true`)
- ✅ Custom prompts for code review, tests, docs
- ✅ Path-based review instructions
- ✅ Issue detection patterns
- ✅ Security scanning

### **Step 3: Test Integration**

```bash
# Create a test PR
git checkout -b test/coderabbit-integration
echo "// Test change" >> apps/api/src/main.ts
git add apps/api/src/main.ts
git commit -m "test: coderabbit integration"
git push origin test/coderabbit-integration

# Create PR on GitHub
# CodeRabbit will automatically review it
```

---

## 🔄 Workflow: CodeRabbit → Claude Code

### **Scenario 1: PR Review with Auto-fixes**

#### **1. Create PR**
```bash
git checkout -b feature/add-user-endpoint
# ... make changes ...
git push origin feature/add-user-endpoint
# Create PR on GitHub
```

#### **2. CodeRabbit Reviews**

Within minutes, CodeRabbit posts:
- 📋 **Summary**: High-level overview of changes
- 🎨 **Walkthrough**: Detailed file-by-file analysis
- ⚠️ **Issues**: Detected problems with severity
- 💡 **Suggestions**: Improvements and best practices
- 🤖 **Claude Prompts**: Ready-to-use commands

**Example CodeRabbit Comment**:
```markdown
## Issues Found

### High Priority
1. **Missing input validation** (src/users/users.controller.ts:45)
   - User input not validated before database query
   - Risk: SQL injection

### Medium Priority
2. **Missing error handling** (src/users/users.service.ts:67)
   - Database operation without try-catch
   - Risk: Unhandled promise rejection

## Claude Code Prompts

Run these commands to fix issues:

```bash
# Fix 1: Add input validation
claude code --prompt "Add input validation to createUser endpoint using class-validator DTOs"

# Fix 2: Add error handling
claude code --prompt "Wrap database operations in try-catch and throw proper AppException"

# Fix 3: Add tests
claude code --prompt "Add unit tests for createUser method covering success, validation errors, and database errors"
```
```

#### **3. Apply Fixes with Claude Code**

**Option A: Copy-paste prompts directly**
```bash
# In your terminal with Claude Code
claude code --prompt "Add input validation to createUser endpoint using class-validator DTOs"
```

**Option B: Use --prompt-only mode**
```bash
# Get prompts without executing
coderabbit review --prompt-only pr-number

# This generates prompts.md file with all suggestions
# Review and execute selectively
```

**Option C: Batch execute (careful!)**
```bash
# Execute all CodeRabbit suggestions
coderabbit review pr-number --auto-fix
```

#### **4. Verify Fixes**

```bash
# Run local quality checks
pnpm draft:check
pnpm biome:check
pnpm check-types
pnpm test

# Commit fixes
git add .
git commit -m "fix: apply CodeRabbit suggestions"
git push
```

#### **5. CodeRabbit Re-reviews**

CodeRabbit automatically reviews the new commit and confirms fixes.

---

### **Scenario 2: Local Review Before PR**

Review code locally trước khi tạo PR:

```bash
# Stage your changes
git add .

# Generate CodeRabbit review locally
coderabbit review-local --prompt-only

# Output: coderabbit-review.md with:
# - Issues found
# - Claude Code prompts
# - Test suggestions
# - Documentation needs

# Apply suggestions
claude code --prompt "$(cat coderabbit-review.md | grep 'Prompt:')"

# Verify
pnpm test

# Commit
git commit -m "feat: implement feature with CodeRabbit review"
```

---

### **Scenario 3: Test Coverage Improvement**

CodeRabbit can suggest missing tests:

```bash
# After PR creation, CodeRabbit analyzes test coverage
# Look for "Test Suggestions" section

# Example prompt from CodeRabbit:
claude code --prompt "Add test cases:
1. UsersService.createUser - should throw ValidationException for invalid email
2. UsersService.createUser - should throw ConflictException for duplicate email
3. UsersService.createUser - should return created user with proper structure
4. UsersController.createUser - should return 201 status code
5. UsersController.createUser - should return 400 for validation errors"

# Run tests to verify
pnpm test src/modules/users/users.service.spec.ts
```

---

### **Scenario 4: Documentation Review**

CodeRabbit checks if documentation is updated:

```bash
# CodeRabbit detects missing docs
# Example prompt:

claude code --prompt "Update documentation for new user management feature:
1. Add API endpoints to docs/guides/api-documentation.md
2. Create ADR for user tier-based access control decision
3. Update CHANGELOG.md with new endpoints
4. Add JSDoc comments to UsersService methods"

# Verify docs
node scripts/agents/docs-consistency-checker/index.js
```

---

## 🛠️ Advanced Usage

### **Custom Prompts**

Create custom prompts in `.coderabbit.yaml`:

```yaml
custom_prompts:
  fix_types: |
    Review TypeScript code and fix type issues:
    1. Replace 'any' with proper types
    2. Add missing return types
    3. Fix type inference issues
    4. Add generic type constraints

  improve_tests: |
    Improve test quality:
    1. Add missing test cases
    2. Improve test names (descriptive)
    3. Add edge case tests
    4. Improve assertions (specific, not just toBeTruthy)

  optimize_performance: |
    Analyze code for performance issues:
    1. Identify N+1 query problems
    2. Find unnecessary loops or computations
    3. Suggest caching opportunities
    4. Flag synchronous operations in async code
```

### **Workflow Integration**

Add CodeRabbit to GitHub Actions:

```yaml
# .github/workflows/coderabbit-review.yml
name: CodeRabbit Review

on:
  pull_request:
    types: [opened, synchronize]

jobs:
  coderabbit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: CodeRabbit Review
        uses: coderabbit-ai/coderabbit-action@v1
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          review_mode: prompt-only
          output_file: coderabbit-review.md

      - name: Upload Review
        uses: actions/upload-artifact@v4
        with:
          name: coderabbit-review
          path: coderabbit-review.md
```

### **Local Review with Act**

Test CodeRabbit workflow locally:

```bash
# Install Act (if not already)
curl -s https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash

# Run CodeRabbit workflow locally
act pull_request -j coderabbit

# Review output
cat coderabbit-review.md
```

---

## 📋 Best Practices

### **1. Review Before Auto-fix**

```bash
# ❌ Bad: Blindly apply all suggestions
coderabbit review pr --auto-fix

# ✅ Good: Review suggestions first
coderabbit review pr --prompt-only
# Review coderabbit-review.md
# Apply selectively with Claude Code
```

### **2. Iterative Fixes**

```bash
# Fix one category at a time
# 1. Security issues first
claude code --prompt "Fix security issues from CodeRabbit review"

# 2. Then type safety
claude code --prompt "Fix type safety issues from CodeRabbit review"

# 3. Then tests
claude code --prompt "Add missing tests suggested by CodeRabbit"

# 4. Finally documentation
claude code --prompt "Update documentation as suggested by CodeRabbit"
```

### **3. Verify Each Change**

```bash
# After each fix
pnpm biome:check
pnpm check-types
pnpm test

# Don't commit until all pass
```

### **4. Use Path Filters**

Configure `.coderabbit.yaml` to skip irrelevant files:

```yaml
reviews:
  path_filters:
    - "!**/*.md"  # Skip markdown (we have docs-consistency-checker)
    - "!**/package-lock.json"
    - "!**/pnpm-lock.yaml"
    - "!**/coverage/**"
```

### **5. Leverage Knowledge Base**

Update `.coderabbit.yaml` with project context:

```yaml
knowledge_base:
  learnings:
    - "We use NestJS with Turborepo monorepo"
    - "Authentication uses JWT with refresh tokens"
    - "Test coverage target is 80%+"
    - "We follow Conventional Commits"
```

---

## 🎨 CodeRabbit + Claude Code Commands

### **Code Review**
```bash
# Get review prompts
coderabbit review pr-123 --prompt-only

# Apply all security fixes
claude code --prompt "$(coderabbit review pr-123 --filter=security --prompt-only)"

# Apply type fixes
claude code --prompt "$(coderabbit review pr-123 --filter=types --prompt-only)"
```

### **Test Generation**
```bash
# Get test suggestions
coderabbit suggest-tests src/users/users.service.ts

# Generate tests with Claude
claude code --prompt "$(coderabbit suggest-tests src/users/users.service.ts)"
```

### **Documentation**
```bash
# Check documentation gaps
coderabbit check-docs pr-123

# Generate missing docs
claude code --prompt "$(coderabbit check-docs pr-123 --prompt-only)"
```

### **Refactoring**
```bash
# Get refactoring suggestions
coderabbit suggest-refactor src/modules/users/

# Apply refactorings
claude code --prompt "$(coderabbit suggest-refactor src/modules/users/)"
```

---

## 🔌 Integration with Existing Tools

### **With Git Hooks**

Add CodeRabbit check to pre-push hook:

```bash
# .husky/pre-push
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

echo "🐰 Running CodeRabbit review..."

# Review staged changes
coderabbit review-local --prompt-only --output=review.txt

# Check for critical issues
if grep -q "severity: error" review.txt; then
  echo "❌ Critical issues found. Review review.txt"
  cat review.txt
  exit 1
fi

echo "✅ CodeRabbit review passed"
```

### **With VS Code Tasks**

Add to `.vscode/tasks.json`:

```json
{
  "label": "🐰 CodeRabbit Review",
  "type": "shell",
  "command": "coderabbit review-local --prompt-only && cat coderabbit-review.md",
  "problemMatcher": []
}
```

### **With Test Coverage Agent**

Combine CodeRabbit test suggestions with coverage analyzer:

```bash
# 1. Run coverage analyzer
pnpm test:cov
node scripts/agents/test-coverage-analyzer/index.js --priority=high

# 2. Get CodeRabbit test suggestions
coderabbit suggest-tests --coverage-gaps

# 3. Apply with Claude Code
claude code --prompt "Generate tests for high-priority coverage gaps identified by test-coverage-analyzer, incorporating CodeRabbit's suggestions"
```

---

## 📊 Metrics & Tracking

### **CodeRabbit Dashboard**

View metrics at https://coderabbit.ai/dashboard:
- PRs reviewed
- Issues found
- Suggestions applied
- Time saved

### **Local Metrics**

Track CodeRabbit impact:

```bash
# Count issues found
coderabbit metrics --since=2025-10-01

# Track fix rate
coderabbit metrics --fix-rate

# Compare before/after test coverage
coderabbit metrics --coverage-improvement
```

---

## 🛡️ Security Considerations

### **Review Generated Prompts**

**Always review** prompts before executing:

```bash
# ❌ Dangerous: Execute blindly
claude code --prompt "$(coderabbit review pr-123 --prompt-only)"

# ✅ Safe: Review first
coderabbit review pr-123 --prompt-only > review.md
cat review.md  # Review carefully
# Then execute manually or selectively
```

### **Sensitive Data**

Configure CodeRabbit to skip sensitive files:

```yaml
# .coderabbit.yaml
reviews:
  path_filters:
    - "!**/.env*"
    - "!**/secrets/**"
    - "!**/credentials/**"
```

### **API Keys**

CodeRabbit should never see API keys:

```bash
# Use .gitignore
echo ".env" >> .gitignore
echo "secrets/" >> .gitignore

# Verify not committed
git ls-files | grep -E "\\.env|secrets"
# Should return nothing
```

---

## 🐛 Troubleshooting

### **CodeRabbit Not Reviewing PR**

```bash
# Check CodeRabbit is installed
# Go to: https://github.com/xidoke/url-shorterner/settings/installations

# Check .coderabbit.yaml is valid
coderabbit validate-config

# Manually trigger review
coderabbit review pr-123 --force
```

### **Prompts Not Generated**

```bash
# Ensure prompt_only is enabled
cat .coderabbit.yaml | grep prompt_only
# Should show: prompt_only: true

# Check output format
cat .coderabbit.yaml | grep prompt_format
# Should show: prompt_format: "markdown"
```

### **Claude Code Can't Parse Prompts**

```bash
# Use explicit format
coderabbit review pr-123 --format=claude --output=prompts.md

# Each line will be a valid Claude Code command
cat prompts.md | while read cmd; do
  claude code --prompt "$cmd"
done
```

---

## 💡 Tips & Tricks

### **1. Batch Reviews**

Review multiple files at once:

```bash
# Review entire module
coderabbit review src/modules/users/ --prompt-only

# Get consolidated prompts
claude code --prompt "Apply all CodeRabbit suggestions for users module"
```

### **2. Incremental Improvement**

Focus on one aspect per iteration:

```bash
# Week 1: Fix all security issues
coderabbit review --filter=security --all-prs

# Week 2: Improve type safety
coderabbit review --filter=types --all-prs

# Week 3: Boost test coverage
coderabbit review --filter=tests --all-prs
```

### **3. Learning Mode**

Use CodeRabbit to learn best practices:

```bash
# Get explanations with suggestions
coderabbit review pr-123 --explain

# Review shows:
# - What's wrong
# - Why it's wrong
# - How to fix it
# - Best practice alternatives
```

### **4. Custom Workflows**

Create aliases for common operations:

```bash
# Add to ~/.bashrc or ~/.zshrc
alias crr='coderabbit review-local --prompt-only'
alias crf='coderabbit review-local --prompt-only && claude code --prompt "$(cat coderabbit-review.md)"'
alias crt='coderabbit suggest-tests'
alias crd='coderabbit check-docs'

# Usage
crr     # Quick local review
crf     # Review and auto-fix
crt     # Test suggestions
crd     # Doc suggestions
```

---

## 📚 Resources

- **CodeRabbit Docs**: https://docs.coderabbit.ai
- **Claude Code Docs**: https://docs.claude.com/claude-code
- **Configuration Reference**: https://docs.coderabbit.ai/guides/configure-coderabbit
- **Prompt Engineering**: https://docs.coderabbit.ai/guides/prompts

---

## ✅ Quick Reference

```bash
# Setup
# 1. Install CodeRabbit: https://coderabbit.ai
# 2. Config file: .coderabbit.yaml (already created ✅)

# Basic usage
coderabbit review pr-123 --prompt-only          # Review PR
coderabbit review-local --prompt-only           # Review local changes
coderabbit suggest-tests src/file.ts            # Test suggestions
coderabbit check-docs pr-123                    # Doc gaps

# With Claude Code
claude code --prompt "$(coderabbit review pr-123 --filter=security)"
claude code --prompt "$(coderabbit suggest-tests src/file.ts)"

# Integration
act pull_request -j coderabbit                  # Test locally
coderabbit validate-config                      # Validate config
coderabbit metrics --since=2025-10-01           # View metrics
```

---

**Status**: CodeRabbit configured and ready ✅
**Config File**: `.coderabbit.yaml`
**Next Step**: Install CodeRabbit app on GitHub repository
**Documentation**: This guide + https://docs.coderabbit.ai
