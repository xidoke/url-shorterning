# Local Automation Setup Guide

> **Last Updated**: 2025-10-30
> **Purpose**: Best practices for automating quality checks on your local dev machine

---

## 🎯 Overview

Có 3 approaches chính để tự động hóa quality checks locally:

| Approach | Pros | Cons | Best For |
|----------|------|------|----------|
| **Git Hooks** | Tự động, không cần setup phức tạp | Chỉ chạy khi commit | Most developers (⭐ Recommended) |
| **VS Code Tasks** | Integrated vào editor | Manual trigger | Quick manual checks |
| **Just Commands** | Unix-style CLI | Manual trigger | Terminal users |

**Recommendation**: Bắt đầu với **Git Hooks** (simplest, most effective)

---

## Option 1: Git Hooks với Husky (⭐ Recommended)

### **What is it?**

Git hooks tự động chạy scripts trước/sau các git operations (commit, push, etc.)

**Husky** là tool phổ biến nhất để manage git hooks trong Node.js projects.

### **Setup Husky**

```bash
# 1. Install Husky
pnpm add -D husky

# 2. Initialize Husky
pnpm exec husky init

# 3. Husky đã tạo .husky/ directory với hooks
```

### **Pre-commit Hook (Already Created)**

File: `.husky/pre-commit`

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

echo "🔍 Running pre-commit checks..."

# Check 1: DRAFT.md capacity
echo "\n📋 Checking DRAFT.md capacity..."
pnpm draft:check || exit 1

# Check 2: Documentation consistency (if docs changed)
if git diff --cached --name-only | grep -q "^docs/"; then
  echo "\n📚 Checking documentation consistency..."
  node scripts/agents/docs-consistency-checker/index.js || exit 1
fi

# Check 3: Biome lint/format
echo "\n🎨 Running Biome checks..."
pnpm biome:check || exit 1

# Check 4: Type checking
echo "\n📝 Type checking..."
pnpm check-types || exit 1

echo "\n✅ All pre-commit checks passed!"
```

### **How It Works**

```bash
# Khi bạn commit:
git add .
git commit -m "feat: add new feature"

# Tự động chạy:
# 1. ✅ DRAFT.md capacity check
# 2. ✅ Docs consistency (nếu có thay đổi docs)
# 3. ✅ Biome lint/format
# 4. ✅ Type checking

# Nếu có lỗi → commit bị block
# Nếu pass → commit thành công
```

### **Pre-push Hook (Optional)**

Chạy tests trước khi push (chậm hơn nhưng thorough hơn):

```bash
# Create .husky/pre-push
cat > .husky/pre-push << 'EOF'
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

echo "🧪 Running tests before push..."

# Run all tests
pnpm test

# Run test coverage
pnpm test:cov

# Run e2e tests (fast only)
pnpm test:e2e:fast

echo "✅ All tests passed!"
EOF

chmod +x .husky/pre-push
```

### **Skip Hooks (When Needed)**

```bash
# Skip pre-commit hook
git commit -m "WIP: work in progress" --no-verify

# Skip pre-push hook
git push --no-verify
```

### **Pros & Cons**

**Pros** ✅:
- Zero configuration after setup
- Tự động chạy mỗi khi commit/push
- Fast feedback (phát hiện lỗi ngay)
- Không cần nhớ chạy checks manually
- Shared across team (committed to repo)

**Cons** ⚠️:
- Có thể làm chậm commit flow (nếu checks lâu)
- Developers có thể bypass với --no-verify
- Chỉ chạy khi có git operation

---

## Option 2: VS Code Tasks (Lightweight)

### **What is it?**

VS Code tasks cho phép define và chạy commands từ Command Palette.

### **Setup VS Code Tasks**

Create `.vscode/tasks.json`:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "🔍 Run All Quality Checks",
      "type": "shell",
      "command": "pnpm draft:check && node scripts/agents/docs-consistency-checker/index.js && pnpm biome:check && pnpm check-types",
      "group": {
        "kind": "test",
        "isDefault": true
      },
      "presentation": {
        "echo": true,
        "reveal": "always",
        "focus": false,
        "panel": "shared"
      }
    },
    {
      "label": "📋 Check DRAFT.md Capacity",
      "type": "shell",
      "command": "pnpm draft:check"
    },
    {
      "label": "📚 Check Documentation",
      "type": "shell",
      "command": "node scripts/agents/docs-consistency-checker/index.js"
    },
    {
      "label": "🧪 Run Tests with Coverage",
      "type": "shell",
      "command": "pnpm test:cov && node scripts/agents/test-coverage-analyzer/index.js"
    },
    {
      "label": "📊 Generate Sprint Retrospective",
      "type": "shell",
      "command": "node scripts/agents/sprint-retrospective-generator/index.js --start-date=${input:startDate} --end-date=${input:endDate}"
    }
  ],
  "inputs": [
    {
      "id": "startDate",
      "type": "promptString",
      "description": "Sprint start date (YYYY-MM-DD)",
      "default": "2025-10-15"
    },
    {
      "id": "endDate",
      "type": "promptString",
      "description": "Sprint end date (YYYY-MM-DD)",
      "default": "2025-10-30"
    }
  ]
}
```

### **How to Use**

1. Press `Ctrl+Shift+P` (Command Palette)
2. Type "Run Task"
3. Select task from list:
   - 🔍 Run All Quality Checks
   - 📋 Check DRAFT.md Capacity
   - 📚 Check Documentation
   - 🧪 Run Tests with Coverage
   - 📊 Generate Sprint Retrospective

### **Keyboard Shortcut**

Add to `.vscode/keybindings.json`:

```json
[
  {
    "key": "ctrl+shift+t",
    "command": "workbench.action.tasks.runTask",
    "args": "🔍 Run All Quality Checks"
  }
]
```

Now `Ctrl+Shift+T` runs all checks!

---

## Option 3: Make/Just Commands (Unix-style)

### **Setup with Just**

Install Just (https://github.com/casey/just):

```bash
# Install Just
curl --proto '=https' --tlsv1.2 -sSf https://just.systems/install.sh | bash -s -- --to ~/bin
```

Create `justfile`:

```makefile
# justfile

# Run all quality checks
check-all:
    @echo "🔍 Running all quality checks..."
    pnpm draft:check
    node scripts/agents/docs-consistency-checker/index.js
    pnpm biome:check
    pnpm check-types

# Check DRAFT.md capacity
check-draft:
    pnpm draft:check

# Check documentation
check-docs:
    node scripts/agents/docs-consistency-checker/index.js

# Run tests with coverage
test-cov:
    pnpm test:cov
    node scripts/agents/test-coverage-analyzer/index.js

# Generate sprint retrospective
retro start end:
    node scripts/agents/sprint-retrospective-generator/index.js --start-date={{start}} --end-date={{end}}

# Run before commit
pre-commit: check-all
    @echo "✅ Ready to commit!"

# Run before push
pre-push: test-cov
    @echo "✅ Ready to push!"
```

### **Usage**

```bash
# Run all checks
just check-all

# Run specific check
just check-draft
just check-docs

# Run tests
just test-cov

# Generate retrospective
just retro 2025-10-15 2025-10-30

# Pre-commit checks
just pre-commit

# Pre-push checks
just pre-push
```

---

## 📊 Comparison Matrix

| Feature | Git Hooks | VS Code Tasks | Just |
|---------|-----------|---------------|------|
| **Setup Complexity** | ⭐ Easy | ⭐ Easy | ⭐⭐ Easy |
| **Automation Level** | ⭐⭐⭐⭐⭐ Full Auto | ⭐⭐ Manual | ⭐⭐ Manual |
| **Resource Usage** | ⭐⭐⭐⭐⭐ Low | ⭐⭐⭐⭐⭐ Low | ⭐⭐⭐⭐⭐ Low |
| **Editor Integration** | ❌ No | ✅ VS Code | ❌ No |
| **CLI Convenience** | ⚠️ Auto-triggered | ❌ No | ✅ Yes |
| **Team Sharing** | ✅ Yes | ✅ Yes | ✅ Yes |
| **Offline Work** | ✅ Yes | ✅ Yes | ✅ Yes |

---

## 🎯 Recommended Setup

### **Minimal Setup** (Git Hooks Only)

**Best for**: Most developers, zero-configuration automation

```bash
# Install Husky
pnpm add -D husky
pnpm exec husky init

# Use existing .husky/pre-commit (already created)
# Test it
git add .
git commit -m "test: hooks" --allow-empty
```

### **Enhanced Setup** (Git Hooks + VS Code Tasks)

**Best for**: Developers who want both auto + manual checks

```bash
# 1. Setup Git Hooks (as above)
pnpm add -D husky
pnpm exec husky init

# 2. Create .vscode/tasks.json (see Option 2)
# 3. Press Ctrl+Shift+T to run checks manually
```

### **Power User Setup** (All Three)

**Best for**: Terminal power users who want maximum flexibility

```bash
# 1. Setup Git Hooks
pnpm add -D husky

# 2. Setup VS Code Tasks
# Create .vscode/tasks.json

# 3. Install Just
curl --proto '=https' --tlsv1.2 -sSf https://just.systems/install.sh | bash -s -- --to ~/bin

# 4. Create justfile (see Option 3)
```

**Usage**:
- Automatic: Git hooks run on commit/push
- Editor: Press Ctrl+Shift+T in VS Code
- CLI: Run `just check-all` in terminal

---

## 🚀 Quick Start (Recommended Path)

```bash
# Step 1: Setup Git Hooks
pnpm add -D husky
pnpm exec husky init
# .husky/pre-commit already exists ✅

# Step 2: Test pre-commit hook
git add .
git commit -m "test: pre-commit hook" --allow-empty
# Should run all checks automatically

# Step 3: (Optional) Setup VS Code tasks
# Copy tasks.json from above → .vscode/tasks.json
# Press Ctrl+Shift+T to test

# Step 4: (Optional) Install Just commands
curl --proto '=https' --tlsv1.2 -sSf https://just.systems/install.sh | bash -s -- --to ~/bin
# Create justfile (see Option 3)
# Run: just check-all
```

---

## 💡 Best Practices

### **1. Fast Checks in Pre-commit**

Chỉ chạy fast checks trong pre-commit:
- ✅ Linting (< 5s)
- ✅ Type checking (< 10s)
- ✅ DRAFT.md capacity (< 1s)
- ❌ Unit tests (slow - move to pre-push)
- ❌ E2E tests (very slow - run manually or in pre-push)

### **2. Thorough Checks in Pre-push**

Chạy slower checks trong pre-push:
- ✅ All unit tests
- ✅ Test coverage analysis
- ✅ Fast E2E tests
- ⚠️ Full E2E suite (optional, slow)

### **3. Make Hooks Bypassable**

Allow developers to skip khi cần:
```bash
# WIP commit without checks
git commit -m "WIP" --no-verify

# Push without tests (khi gấp)
git push --no-verify
```

### **4. Keep Hooks Fast**

- Pre-commit should complete trong < 30s
- Nếu > 30s → move some checks to pre-push
- Nếu > 1 min → run manually only (too slow for automation)

---

## 🔧 Troubleshooting

### **Hooks Not Running?**

```bash
# Make sure hooks are executable
chmod +x .husky/pre-commit
chmod +x .husky/pre-push

# Check hook exists
ls -la .husky/

# Test hook manually
.husky/pre-commit
```

### **Husky Not Installing?**

```bash
# Reinstall Husky
pnpm remove husky
pnpm add -D husky

# Reinitialize
rm -rf .husky
pnpm exec husky init

# Recreate pre-commit hook
# (copy content from above)
```

---

## 📚 Additional Resources

- **Husky**: https://typicode.github.io/husky/
- **Just**: https://github.com/casey/just
- **VS Code Tasks**: https://code.visualstudio.com/docs/editor/tasks

---

**Status**: Local automation setup complete ✅
**Recommended**: Git Hooks (auto) + VS Code Tasks (manual)
**Next**: Install Husky with `pnpm add -D husky`
