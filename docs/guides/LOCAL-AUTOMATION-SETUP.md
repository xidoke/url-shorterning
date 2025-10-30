# Local Automation Setup Guide

> **Last Updated**: 2025-10-30
> **Purpose**: Best practices for automating quality checks on your local dev machine

---

## 🎯 Overview

Có 3 approaches chính để tự động hóa quality checks locally:

| Approach | Pros | Cons | Best For |
|----------|------|------|----------|
| **Git Hooks** | Tự động, không cần setup phức tạp | Chỉ chạy khi commit | Most developers |
| **Self-hosted Runners** | Giống GitHub Actions 100% | Phức tạp, resource-intensive | CI/CD testing |
| **Act (Local Actions)** | Test workflows locally | Cần Docker, có limitations | Workflow development |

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

## Option 2: Self-hosted GitHub Actions Runners

### **What is it?**

Chạy GitHub Actions workflows trên máy của bạn thay vì GitHub's servers.

### **Setup Self-hosted Runner**

#### **Step 1: Create Runner on GitHub**

1. Vào GitHub repo → **Settings** → **Actions** → **Runners**
2. Click **"New self-hosted runner"**
3. Select **Linux** (cho WSL)
4. Follow instructions:

```bash
# Download runner
mkdir actions-runner && cd actions-runner
curl -o actions-runner-linux-x64-2.311.0.tar.gz -L https://github.com/actions/runner/releases/download/v2.311.0/actions-runner-linux-x64-2.311.0.tar.gz
tar xzf ./actions-runner-linux-x64-2.311.0.tar.gz

# Configure runner
./config.sh --url https://github.com/xidoke/url-shorterner --token YOUR_TOKEN

# Run runner as service
sudo ./svc.sh install
sudo ./svc.sh start
```

#### **Step 2: Update Workflows to Use Self-hosted**

```yaml
# .github/workflows/test-coverage-check.yml
jobs:
  test-coverage:
    runs-on: self-hosted  # Instead of ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      # ... rest of workflow
```

### **Pros & Cons**

**Pros** ✅:
- Workflows chạy trên local machine (fast, no GitHub minutes)
- Access to local resources (databases, files, etc.)
- Giống production GitHub Actions 100%
- Có thể cache dependencies locally

**Cons** ⚠️:
- Machine phải online 24/7 để chạy workflows
- Resource intensive (CPU, RAM, disk)
- Security risks (workflows chạy code from PRs)
- Phức tạp để setup và maintain
- Không scale cho team (mỗi người cần own runner)

**Best For**:
- Testing workflows trước khi deploy production
- Private repos với limited GitHub Actions minutes
- Workflows cần access local resources

---

## Option 3: Act - Run GitHub Actions Locally

### **What is it?**

**Act** (https://github.com/nektos/act) cho phép chạy GitHub Actions workflows locally trong Docker containers.

### **Setup Act**

```bash
# Install Act (on WSL)
curl -s https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash

# Or with package manager
sudo apt install act  # Ubuntu/Debian
brew install act      # macOS
```

### **Run Workflows Locally**

```bash
# List all workflows
act -l

# Run all workflows
act

# Run specific workflow
act -j test-coverage

# Run with specific event
act pull_request

# Run with secrets
act -s GITHUB_TOKEN=your_token

# Run with custom platform (larger containers)
act -P ubuntu-latest=catthehacker/ubuntu:act-latest
```

### **Example: Test Coverage Workflow**

```bash
# Test the test-coverage-check workflow locally
act -j test-coverage -P ubuntu-latest=catthehacker/ubuntu:act-latest

# If it works locally → will work on GitHub
```

### **Pros & Cons**

**Pros** ✅:
- Test workflows locally trước khi push
- Faster iteration (no push → wait → check)
- Works offline
- Không tốn GitHub Actions minutes
- Detect workflow errors early

**Cons** ⚠️:
- Requires Docker (resource intensive)
- Not 100% compatible với GitHub Actions (some actions không work)
- Large Docker images (3-5GB)
- Slower than native execution
- Environment khác với GitHub's runners (có thể có subtle differences)

**Best For**:
- Workflow development và debugging
- Testing workflows trước major changes
- Learning GitHub Actions

---

## Option 4: VS Code Tasks (Lightweight)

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

## Option 5: Make/Just Commands (Unix-style)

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

| Feature | Git Hooks | Self-hosted | Act | VS Code Tasks | Just |
|---------|-----------|-------------|-----|---------------|------|
| **Setup Complexity** | ⭐ Easy | ⭐⭐⭐⭐⭐ Hard | ⭐⭐⭐ Medium | ⭐ Easy | ⭐⭐ Easy |
| **Automation Level** | ⭐⭐⭐⭐⭐ Full | ⭐⭐⭐⭐⭐ Full | ⭐⭐⭐ Manual | ⭐⭐ Manual | ⭐⭐ Manual |
| **Resource Usage** | ⭐⭐⭐⭐⭐ Low | ⭐⭐ High | ⭐⭐ High | ⭐⭐⭐⭐⭐ Low | ⭐⭐⭐⭐⭐ Low |
| **GitHub Actions Compat** | ❌ No | ✅ 100% | ⭐⭐⭐ ~90% | ❌ No | ❌ No |
| **Team Sharing** | ✅ Yes | ❌ No | ✅ Yes | ✅ Yes | ✅ Yes |
| **Offline Work** | ✅ Yes | ❌ No | ✅ Yes | ✅ Yes | ✅ Yes |

---

## 🎯 Recommended Setup

### **For Most Developers** (Best Balance)

**1. Git Hooks (Primary)** - Automatic checks
```bash
pnpm add -D husky
pnpm exec husky init
# Use .husky/pre-commit (already created)
```

**2. VS Code Tasks (Secondary)** - Manual testing
```bash
# Create .vscode/tasks.json (see above)
# Press Ctrl+Shift+T to run all checks
```

**3. Just Commands (Optional)** - CLI convenience
```bash
# Install Just
# Create justfile (see above)
# Run: just check-all
```

### **For CI/CD Testing**

**Use Act** để test workflows locally:
```bash
# Install Act
curl -s https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash

# Test workflow
act -j test-coverage

# If passes → workflow will work on GitHub
```

### **For Advanced Users**

**Self-hosted Runner** nếu:
- Need to test workflows với local resources
- Want to save GitHub Actions minutes
- Have dedicated machine có thể online 24/7

---

## 🚀 Quick Start (Recommended Path)

```bash
# Step 1: Setup Git Hooks
pnpm add -D husky
pnpm exec husky init
# .husky/pre-commit already exists ✅

# Step 2: Test pre-commit hook
git add .
git commit -m "test: pre-commit hook"
# Should run all checks automatically

# Step 3: (Optional) Setup VS Code tasks
# Copy tasks.json from above → .vscode/tasks.json
# Press Ctrl+Shift+T to test

# Step 4: (Optional) Install Act for workflow testing
curl -s https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash
act -l  # List workflows
```

---

## 💡 Best Practices

### **1. Fast Checks in Pre-commit**

Chỉ chạy fast checks trong pre-commit:
- ✅ Linting (< 5s)
- ✅ Type checking (< 10s)
- ✅ DRAFT.md capacity (< 1s)
- ❌ Unit tests (slow - move to pre-push)
- ❌ E2E tests (very slow - CI only)

### **2. Thorough Checks in Pre-push**

Chạy slower checks trong pre-push:
- ✅ All unit tests
- ✅ Test coverage analysis
- ✅ Fast E2E tests
- ❌ Full E2E suite (CI only)

### **3. Full Suite in CI**

GitHub Actions chạy everything:
- ✅ All tests (unit + E2E)
- ✅ Test coverage
- ✅ Documentation checks
- ✅ Security scans
- ✅ Build verification

### **4. Make Hooks Bypassable**

Allow developers to skip khi cần:
```bash
# WIP commit without checks
git commit -m "WIP" --no-verify

# Push without tests (khi gấp)
git push --no-verify
```

### **5. Keep Hooks Fast**

- Pre-commit should complete trong < 30s
- Nếu > 30s → move some checks to pre-push
- Nếu > 1 min → move to CI only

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

### **Act Fails with Docker Error?**

```bash
# Make sure Docker is running
sudo service docker start

# Check Docker status
docker ps

# Pull required images
docker pull catthehacker/ubuntu:act-latest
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
- **Act**: https://github.com/nektos/act
- **Just**: https://github.com/casey/just
- **Self-hosted Runners**: https://docs.github.com/en/actions/hosting-your-own-runners

---

**Status**: Git hooks setup complete ✅
**Recommended**: Use Git Hooks + VS Code Tasks
**Next**: Test pre-commit hook with a commit
