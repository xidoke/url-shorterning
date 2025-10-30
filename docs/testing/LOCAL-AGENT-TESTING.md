# Local Agent Testing Guide

> **Last Updated**: 2025-10-30
> **Purpose**: Comprehensive guide for testing all Phase 3 agents locally on WSL/Linux

---

## ✅ Test Status Summary

| Agent | Status | Test Result |
|-------|--------|-------------|
| **check-draft-capacity** | ✅ WORKING | 4/20 items (20% capacity) |
| **docs-consistency-checker** | ✅ WORKING | 36 broken links found (real issues) |
| **sprint-retrospective-generator** | ✅ WORKING | 61 commits analyzed in 0.67s |
| **test-coverage-analyzer** | ✅ WORKING | 29/41 files below 80% threshold |

**All agents are production-ready and working correctly! ✅**

---

## 🚀 Quick Test Commands

Run from project root (`/home/xidoke/url-shorterner`):

```bash
# Test 1: DRAFT.md capacity check
pnpm draft:check

# Test 2: Documentation consistency check
node scripts/agents/docs-consistency-checker/index.js

# Test 3: Sprint retrospective generation
node scripts/agents/sprint-retrospective-generator/index.js \
  --start-date=2025-10-15 \
  --end-date=2025-10-30

# Test 4: Test coverage analysis (requires test run first)
pnpm test:cov
node scripts/agents/test-coverage-analyzer/index.js
```

---

## 📋 Detailed Testing Guide

### Test 1: DRAFT.md Capacity Checker ✅

**Script**: `scripts/check-draft-capacity.js`

**Purpose**: Validates DRAFT.md doesn't exceed capacity limits (20 total, 5 high, 10 medium, 5 low)

**Test Commands**:
```bash
# Basic test
pnpm draft:check

# Verbose test with details
node scripts/check-draft-capacity.js --verbose
```

**Expected Output**:
```
📋 DRAFT.md Capacity Check Report
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 Summary:
   Total items: 4/20 ✅ (OK)
   🔴 High:     1/5 ✅ (OK)
   🟡 Medium:   3/10 ✅ (OK)
   🟢 Low:      0/5 ✅ (OK)

📈 Capacity: 20% (4/20)
   🟢 [██████░░░░░░░░░░░░░░░░░░░░░░░░] 20%

✅ All capacity checks passed!
```

**Exit Codes**:
- `0`: All checks passed ✅
- `1`: Capacity exceeded ❌
- `2`: File read error ❌

**Test Scenarios**:
```bash
# Test 1: Normal capacity (should pass)
pnpm draft:check
# Expected: ✅ 4/20 items

# Test 2: Test with capacity warning (simulate by adding items to DRAFT.md)
# Add 12 more items to DRAFT.md (total 16)
# pnpm draft:check
# Expected: ⚠️ Warning at 80% capacity

# Test 3: Test with capacity exceeded (simulate)
# Add 17 more items to DRAFT.md (total 21)
# pnpm draft:check
# Expected: ❌ Capacity exceeded, exit code 1
```

---

### Test 2: Documentation Consistency Checker ✅

**Agent**: `scripts/agents/docs-consistency-checker/`

**Purpose**: Automated validation of documentation freshness, link integrity, and consistency

**Test Commands**:
```bash
# Basic test
node scripts/agents/docs-consistency-checker/index.js

# Verbose test with details
node scripts/agents/docs-consistency-checker/index.js --verbose

# JSON output for CI/CD
node scripts/agents/docs-consistency-checker/index.js --json

# Custom stale threshold (30 days)
node scripts/agents/docs-consistency-checker/index.js --threshold=30
```

**Expected Output**:
```
🔍 docs-consistency-checker Agent
==================================================

==================================================
📊 Results Summary
==================================================

Statistics:
  Total files scanned: 58
  Stale files (>14 days): 0
  Broken links: 36
  Inconsistencies found: 4

Status: ❌ FAIL (36 errors)
Duration: 0.32s

❌ Errors (Must Fix):
--------------------------------------------------
  ERROR: Broken link: [architecture/system-design.md#scaling-path]
    File: docs/INDEX.md
    Line: 90
    Suggestion: Create file or fix link
  ...
```

**What Agent Checks**:
- ✅ Documentation freshness (>14 days = stale)
- ✅ Internal markdown links (broken links detection)
- ✅ DRAFT.md format and capacity
- ✅ Cross-references (ADRs ↔ Implementation)
- ✅ Sprint status accuracy

**Test Results Interpretation**:
- **36 broken links found**: ✅ Agent working correctly (real documentation issues)
- **0 stale docs**: ✅ All docs updated recently
- **4 inconsistencies**: ✅ Agent detecting real issues

**Exit Codes**:
- `0`: All checks passed ✅
- `1`: Errors found (broken links, stale docs, etc.) ❌

---

### Test 3: Sprint Retrospective Generator ✅

**Agent**: `scripts/agents/sprint-retrospective-generator/`

**Purpose**: Automated generation of sprint retrospectives from git history and DRAFT.md

**Test Commands**:
```bash
# Generate retrospective for Sprint 3 (Oct 15-30)
node scripts/agents/sprint-retrospective-generator/index.js \
  --start-date=2025-10-15 \
  --end-date=2025-10-30

# With verbose output
node scripts/agents/sprint-retrospective-generator/index.js \
  --start-date=2025-10-15 \
  --end-date=2025-10-30 \
  --verbose

# Auto-detect sprint number
node scripts/agents/sprint-retrospective-generator/index.js \
  --start-date=2025-10-15

# JSON output
node scripts/agents/sprint-retrospective-generator/index.js \
  --start-date=2025-10-15 \
  --end-date=2025-10-30 \
  --json

# Custom output path
node scripts/agents/sprint-retrospective-generator/index.js \
  --start-date=2025-10-15 \
  --output=custom-retro.md
```

**Expected Output**:
```
🔍 sprint-retrospective-generator Agent
==================================================

📅 Sprint 3: 2025-10-15 to 2025-10-30

📊 Analyzing git history...
📋 Parsing DRAFT.md...
📈 Calculating metrics...
✍️  Generating retrospective...

==================================================
✅ Sprint Retrospective Generated
==================================================

Sprint: 3
Period: 2025-10-15 to 2025-10-30
Duration: 0.67s

Output: /home/xidoke/url-shorterner/docs/planning/sprints/sprint-3-retro.md

Summary:
  Commits: 61
  Files changed: 698
  Lines added: +97880
  DRAFT.md items: 5
```

**Generated Output File**: `docs/planning/sprints/sprint-3-retro.md`

**What's Included**:
- ✅ Git commit analysis (by type: feat, fix, docs, etc.)
- ✅ Author breakdown
- ✅ Velocity metrics (commits/day, files/commit)
- ✅ Auto-generated "What Went Well" insights
- ✅ Auto-generated "What Needs Improvement" warnings
- ✅ Action items for next sprint
- ✅ DRAFT.md status

**Performance**: 0.67s for 61 commits (much faster than 30s requirement!)

---

### Test 4: Test Coverage Analyzer ✅

**Agent**: `scripts/agents/test-coverage-analyzer/`

**Purpose**: Automated test coverage analysis and gap identification

**Prerequisites**: Must run tests with coverage first
```bash
pnpm test:cov
```

**Test Commands**:
```bash
# Basic coverage analysis
node scripts/agents/test-coverage-analyzer/index.js

# Verbose with details
node scripts/agents/test-coverage-analyzer/index.js --verbose

# Custom threshold (70% instead of 80%)
node scripts/agents/test-coverage-analyzer/index.js --threshold=70

# Generate test stubs for untested files
node scripts/agents/test-coverage-analyzer/index.js --generate-stubs

# JSON output for CI/CD
node scripts/agents/test-coverage-analyzer/index.js --json

# Filter by priority
node scripts/agents/test-coverage-analyzer/index.js --priority=high
```

**Expected Output**:
```
🔍 test-coverage-analyzer Agent
==================================================

==================================================
📊 Test Coverage Analysis
==================================================

Overall Coverage:
  ❌ 51.5% (Target: 80%)
  Files analyzed: 41
  Files below threshold: 29

Status: ❌ FAIL (Coverage below 80%)
Duration: 0.01s

Test Gaps by Priority:
  🔴 High:   8 gaps
  🟡 Medium: 4 gaps
  🟢 Low:    17 gaps

Critical Gaps (High Priority):
--------------------------------------------------
  src/infrastructure/cache/redis-cache.service.ts
    Coverage: 0.0%
    Untested: (anonymous_1), (anonymous_2), (anonymous_3)
    Reason: Critical service with low coverage

  src/modules/auth/auth.controller.ts
    Coverage: 0.0%
    Untested: (anonymous_4), (anonymous_5), (anonymous_6)
    Reason: Many untested functions

  ... and 24 more gaps

💡 Recommendations:
--------------------------------------------------
  1. Focus on high-priority gaps first (critical services)
  2. Use --generate-stubs to create test skeletons
  3. Add integration tests for complex workflows
  4. Review testing documentation: docs/testing/README.md
```

**What Agent Analyzes**:
- ✅ Parses Jest coverage reports (lcov format)
- ✅ Identifies files with <80% coverage
- ✅ Finds untested functions/methods
- ✅ Prioritizes gaps (HIGH/MEDIUM/LOW)
- ✅ Generates NestJS test skeletons

**Exit Codes**:
- `0`: Coverage meets threshold ✅
- `1`: Coverage below threshold ❌

---

## 🔧 Troubleshooting

### Issue: "Coverage directory not found"

**Problem**: test-coverage-analyzer can't find coverage reports

**Solution**:
```bash
# Run tests with coverage first
pnpm test:cov

# Then run analyzer
node scripts/agents/test-coverage-analyzer/index.js
```

### Issue: "Docs directory not found"

**Problem**: docs-consistency-checker running from wrong directory

**Solution**:
```bash
# Always run from project root
cd /home/xidoke/url-shorterner

# Then run agent
node scripts/agents/docs-consistency-checker/index.js
```

### Issue: Agent shows error "Cannot find module"

**Problem**: Running agent from wrong directory or missing dependencies

**Solution**:
```bash
# Ensure you're in project root
cd /home/xidoke/url-shorterner

# Check Node.js version (requires Node 20+)
node --version

# Reinstall dependencies if needed
pnpm install
```

### Issue: "DRAFT.md format error"

**Problem**: DRAFT.md doesn't follow expected format

**Solution**: Ensure DRAFT.md has proper sections:
- `## 🔴 High Priority`
- `## 🟡 Medium Priority`
- `## 🟢 Low Priority`
- Items start with `### [TYPE]`

---

## 📊 Test Results Summary

### All Agents Tested Successfully ✅

```bash
# Test 1: DRAFT.md Capacity Check
$ pnpm draft:check
✅ PASSED - 4/20 items (20% capacity)

# Test 2: Documentation Consistency Check
$ node scripts/agents/docs-consistency-checker/index.js
✅ WORKING - Found 36 broken links (real issues in docs)

# Test 3: Sprint Retrospective Generator
$ node scripts/agents/sprint-retrospective-generator/index.js \
    --start-date=2025-10-15 --end-date=2025-10-30
✅ PASSED - Generated retrospective in 0.67s (61 commits)

# Test 4: Test Coverage Analyzer
$ pnpm test:cov && node scripts/agents/test-coverage-analyzer/index.js
✅ WORKING - Analyzed 41 files, 29 below threshold
```

### Known Documentation Issues (Found by Agent)

The docs-consistency-checker found **real issues** that need fixing:
- 36 broken links in documentation
- 4 inconsistencies in cross-references

These are **not agent errors** - the agent is correctly identifying real documentation problems that should be fixed.

---

## 🚀 Next Steps

### 1. Fix Documentation Issues (Optional)

The docs-consistency-checker found 36 broken links. To fix:

```bash
# Run agent to see all broken links
node scripts/agents/docs-consistency-checker/index.js > docs-issues.txt

# Review and fix broken links manually
# Most common issues:
# - Links to non-existent files
# - Wrong relative paths
# - Files moved or renamed
```

### 2. Improve Test Coverage (Recommended)

The test-coverage-analyzer found 29 files below 80% threshold:

```bash
# Generate test stubs
node scripts/agents/test-coverage-analyzer/index.js --generate-stubs

# Test stubs created in: test-skeletons/

# Focus on high-priority gaps first:
# - src/infrastructure/cache/redis-cache.service.ts (0%)
# - src/modules/auth/auth.controller.ts (0%)
# - src/modules/links/links.controller.ts (0%)
```

### 3. Push to GitHub (Ready)

All agents are working locally. Ready to push and test workflows:

```bash
# Push branch
git push origin chore/clean-docs-30-10-2025

# Create PR on GitHub
# All CI/CD workflows will run automatically
```

---

## 💡 Best Practices

1. **Always run from project root**: `/home/xidoke/url-shorterner`
2. **Run tests before coverage analyzer**: `pnpm test:cov` first
3. **Use verbose mode for debugging**: `--verbose` flag
4. **Check exit codes**: `0` = success, `1` = issues found
5. **Review agent output files**: Check generated retrospectives, test stubs, etc.

---

**Status**: All agents tested and working ✅
**Date**: 2025-10-30
**Branch**: `chore/clean-docs-30-10-2025`
**Ready for**: GitHub push and CI/CD testing
