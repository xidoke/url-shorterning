# test-coverage-analyzer Agent

> Automated identification of test gaps and coverage improvement suggestions

**Agent Type**: Phase 3 - Testing & Quality
**Priority**: High (code quality infrastructure)
**Status**: ✅ Production Ready

---

## Overview

The `test-coverage-analyzer` agent automatically analyzes Jest coverage reports to identify test gaps and suggest improvements:

- **Coverage Analysis**: Parse Jest/lcov coverage reports
- **Gap Detection**: Find files/functions with <80% coverage
- **Prioritization**: Rank gaps by criticality (HIGH/MEDIUM/LOW)
- **Stub Generation**: Create test skeleton code for untested functions
- **Trend Tracking**: Monitor coverage improvements over time

**Purpose**: Systematically improve test coverage without manual analysis.

---

## Quick Start

### Prerequisites

```bash
# Generate coverage reports first
pnpm test:cov

# Or for specific apps
cd apps/api && pnpm test:cov
```

### Run Locally

```bash
# Full analysis (default: 80% threshold)
node scripts/agents/test-coverage-analyzer/index.js

# Verbose output
node scripts/agents/test-coverage-analyzer/index.js --verbose

# Custom threshold (85%)
node scripts/agents/test-coverage-analyzer/index.js --threshold=85

# High-priority gaps only
node scripts/agents/test-coverage-analyzer/index.js --priority=HIGH

# Generate test stubs
node scripts/agents/test-coverage-analyzer/index.js --generate-stubs

# JSON output for CI/CD
node scripts/agents/test-coverage-analyzer/index.js --json
```

### Run in CI/CD

The agent runs automatically on all pull requests via GitHub Actions:
- Workflow: `.github/workflows/test-coverage-check.yml`
- Triggers: Push to main/develop, Pull requests
- Fails PR if coverage drops below threshold

---

## Features

### 1. LCOV Parser

**What it does**:
- Parses Jest coverage reports (`coverage/lcov.info`)
- Extracts line, function, and branch coverage
- Calculates overall coverage percentage
- Identifies untested functions

**Data extracted**:
```javascript
{
  path: 'apps/api/src/modules/users/users.service.ts',
  coverage: 62.5,  // Overall line coverage
  lines: {
    total: 120,
    covered: 75,
    details: [{ line: 45, hitCount: 0 }, ...]
  },
  functions: {
    total: 15,
    covered: 10,
    details: [
      { name: 'updateUserTier', line: 45, covered: false },
      { name: 'deactivateUser', line: 89, covered: false }
    ]
  },
  branches: { total: 20, covered: 15 }
}
```

---

### 2. Gap Finder

**What it does**:
- Identifies files with coverage below threshold
- Finds untested functions/methods
- Filters out test files and node_modules
- Lists missing test coverage

**Example output**:
```
Critical Gaps (High Priority):
--------------------------------------------------
  apps/api/src/modules/users/users.service.ts
    Coverage: 62.5%
    Untested: updateUserTier, deactivateUser, bulkUpdateTiers
    Reason: Critical service with low coverage
```

---

### 3. Prioritizer

**What it does**:
- Ranks gaps by criticality (HIGH, MEDIUM, LOW)
- Considers file type (service, repository, controller, guard)
- Accounts for coverage percentage
- Counts untested functions

**Priority Rules**:

**HIGH Priority**:
- Services/Repositories with <70% coverage
- Guards with <70% coverage (security-critical)
- Any file with >5 untested functions

**MEDIUM Priority**:
- Services/Repositories with 70-80% coverage
- Controllers with <60% coverage
- Interceptors with <70% coverage

**LOW Priority**:
- All other files below threshold
- DTOs, entities, config files

**Example**:
```javascript
{
  file: 'apps/api/src/modules/users/users.service.ts',
  coverage: 62.5,
  priority: 'HIGH',
  reason: 'Critical service with low coverage',
  untestedMethods: ['updateUserTier', 'deactivateUser']
}
```

---

### 4. Stub Generator

**What it does**:
- Generates test skeleton code
- Creates proper describe/it structure
- Includes TODO comments for implementation
- Limits to high-priority gaps (top 5)

**Generated stub example**:
```typescript
/**
 * Generated Test Stub
 *
 * Source: apps/api/src/modules/users/users.service.ts
 * Coverage: 62.5%
 * Priority: HIGH
 *
 * TODO: Implement these tests
 */

import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '../users.service';

describe('UsersService', () => {
  let usersService: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService],
    }).compile();

    usersService = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(usersService).toBeDefined();
  });

  // TODO: Implement test for updateUserTier() (line 45)
  it('should update user tier', async () => {
    // Arrange
    // const input = ...;

    // Act
    // const result = await usersService.updateUserTier(input);

    // Assert
    // expect(result).toBe(...);
    throw new Error('Test not implemented');
  });

  // TODO: Implement test for deactivateUser() (line 89)
  it('should deactivate user', async () => {
    // Arrange

    // Act

    // Assert
    throw new Error('Test not implemented');
  });
});
```

**Output location**: `test-stubs/` directory

---

## CLI Options

| Option | Description | Default |
|--------|-------------|---------|
| `--threshold=N` | Coverage threshold percentage | 80 |
| `--priority=LEVEL` | Filter: HIGH, MEDIUM, LOW | all |
| `--generate-stubs` | Create test skeleton files | false |
| `--json` | Output as JSON (CI/CD) | false |
| `--verbose` | Detailed output | false |
| `--help` | Show help message | - |

---

## Output Format

### Human-Readable (Default)

```
🔍 test-coverage-analyzer Agent
==================================================

📊 Parsing coverage reports...
🔎 Finding test gaps...
📈 Prioritizing gaps...

==================================================
📊 Test Coverage Analysis
==================================================

Overall Coverage:
  ❌ 78.3% (Target: 80%)
  Files analyzed: 87
  Files below threshold: 12

Status: ❌ FAIL (Coverage below 80%)
Duration: 0.45s

Test Gaps by Priority:
  🔴 High:   5 gaps
  🟡 Medium: 4 gaps
  🟢 Low:    3 gaps

Critical Gaps (High Priority):
--------------------------------------------------
  apps/api/src/modules/users/users.service.ts
    Coverage: 62.5%
    Untested: updateUserTier, deactivateUser, bulkUpdateTiers
    Reason: Critical service with low coverage

  apps/api/src/modules/links/links.repository.ts
    Coverage: 71.2%
    Untested: bulkDelete, softDeleteExpired
    Reason: Critical repository with low coverage

  ... and 3 more gaps

💡 Recommendations:
--------------------------------------------------
  1. Focus on high-priority gaps first (critical services)
  2. Use --generate-stubs to create test skeletons
  3. Add integration tests for complex workflows
  4. Review testing documentation: docs/testing/README.md
```

### JSON (for CI/CD)

```json
{
  "timestamp": "2025-10-30T16:45:23.456Z",
  "options": {
    "threshold": 80,
    "priority": null,
    "generateStubs": false,
    "json": true,
    "verbose": false
  },
  "overallCoverage": 78.3,
  "filesAnalyzed": 87,
  "filesBelowThreshold": 12,
  "gaps": [
    {
      "file": "apps/api/src/modules/users/users.service.ts",
      "coverage": 62.5,
      "priority": "HIGH",
      "reason": "Critical service with low coverage",
      "untestedMethods": ["updateUserTier", "deactivateUser"],
      "lines": { "total": 120, "covered": 75 },
      "functions": { "total": 15, "covered": 10 }
    }
  ],
  "stats": {
    "high": 5,
    "medium": 4,
    "low": 3
  },
  "duration": "0.45s"
}
```

---

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | Success (coverage >= threshold) |
| 1 | Failure (coverage < threshold) |

**In CI/CD**:
- Exit code 1 will fail the PR check
- Prevents merging code that decreases coverage

---

## CI/CD Integration

### GitHub Actions Workflow

See `.github/workflows/test-coverage-check.yml`:

```yaml
name: Test Coverage Check

on:
  push:
    branches: [main, develop]
  pull_request:

jobs:
  coverage:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - uses: pnpm/action-setup@v2

      - name: Install dependencies
        run: pnpm install

      - name: Generate coverage
        run: pnpm test:cov

      - name: Analyze coverage
        run: node scripts/agents/test-coverage-analyzer/index.js
```

---

## Architecture

### Directory Structure

```
scripts/agents/test-coverage-analyzer/
├── index.js                # Main CLI entry point
├── lib/
│   ├── lcov-parser.js     # Parse Jest coverage reports
│   ├── gap-finder.js      # Find files with low coverage
│   ├── prioritizer.js     # Rank gaps by criticality
│   └── stub-generator.js  # Generate test skeletons
└── README.md              # This file
```

### Module Responsibilities

**index.js**:
- CLI argument parsing
- Orchestrates 4 modules: parse → find → prioritize → generate
- Formats output (human-readable or JSON)
- Exit code based on threshold

**lcov-parser.js**:
- Reads `coverage/lcov.info` file
- Parses lcov format (SF:, FN:, FNDA:, DA:, BRF:, BRH:)
- Calculates overall coverage percentage
- Extracts function-level coverage details

**gap-finder.js**:
- Filters files below threshold
- Skips test files and node_modules
- Identifies untested functions
- Creates gap objects with details

**prioritizer.js**:
- Calculates priority (HIGH/MEDIUM/LOW)
- Considers file type (service, repository, controller, guard)
- Accounts for coverage percentage
- Sorts gaps by priority then coverage

**stub-generator.js**:
- Generates Jest test skeleton code
- Creates proper NestJS testing structure
- Includes TODO comments
- Limits to high-priority gaps (top 5)

---

## Performance

**Benchmarks** (87 source files, lcov.info ~500KB):
- Full analysis: **~0.45s**
- LCOV parsing: ~0.20s
- Gap finding: ~0.10s
- Prioritization: ~0.05s
- Stub generation: ~0.10s

**Scalability**:
- Linear with coverage report size
- Expected <2s for 500 files

---

## Usage Examples

### Example 1: Daily Development

```bash
# Run tests with coverage
pnpm test:cov

# Analyze gaps
node scripts/agents/test-coverage-analyzer/index.js --verbose

# Generate stubs for high-priority gaps
node scripts/agents/test-coverage-analyzer/index.js --generate-stubs

# Implement tests from stubs
# test-stubs/users.service.stub.spec.ts → apps/api/src/modules/users/users.service.spec.ts
```

### Example 2: Pre-Commit Check

```bash
# Check if coverage improved
pnpm test:cov
node scripts/agents/test-coverage-analyzer/index.js

# If failed (exit code 1), fix tests before committing
```

### Example 3: Sprint Planning

```bash
# Analyze high-priority gaps
node scripts/agents/test-coverage-analyzer/index.js --priority=HIGH --json > coverage-gaps.json

# Use output to create DRAFT.md items:
# [TEST] Improve UsersService coverage to 80%+
```

---

## Known Limitations

### Parser
- ⚠️ Only supports lcov format (not JSON coverage reports)
- ⚠️ Requires Jest coverage to be generated first
- ⚠️ Function names from lcov may be mangled (e.g., `UsersService.prototype.updateUserTier`)

### Prioritizer
- ⚠️ Heuristic-based (file name patterns)
- ⚠️ May miss critical files with non-standard names
- ⚠️ No semantic analysis (can't determine actual criticality)

### Stub Generator
- ⚠️ Basic template only (doesn't infer parameters)
- ⚠️ Limited to high-priority gaps (top 5)
- ⚠️ Requires manual adjustment for complex tests

---

## Troubleshooting

### Issue: "Coverage directory not found"

**Solution**: Run Jest with coverage first:
```bash
pnpm test:cov
# Or: cd apps/api && pnpm test:cov
```

### Issue: "lcov.info not found"

**Solution**: Ensure Jest coverage is configured to generate lcov:
```javascript
// jest.config.js
module.exports = {
  coverageReporters: ['text', 'lcov', 'html'],
};
```

### Issue: Generated stubs don't compile

**Solution**: Stubs are templates - adjust imports and types manually:
```typescript
// Generated
import { UsersService } from '../users.service';

// May need to be
import { UsersService } from '../../modules/users/users.service';
```

### Issue: Many false positives (DTOs flagged as HIGH)

**Solution**: Prioritizer uses file naming conventions. Ensure:
- Services: `*.service.ts`
- Repositories: `*.repository.ts`
- Controllers: `*.controller.ts`
- Guards: `*.guard.ts`

---

## Future Enhancements

### Planned (Phase 3.5)
- [ ] JSON coverage report support
- [ ] Semantic priority analysis (imports, dependencies)
- [ ] Coverage trend tracking (historical data)
- [ ] Auto-fix mode (add missing test describe blocks)
- [ ] Integration test gap detection

### Considered (Phase 4)
- [ ] Claude AI integration (generate test implementations)
- [ ] Mutation testing integration (PIT, Stryker)
- [ ] Code complexity analysis (prioritize complex functions)
- [ ] Visual coverage reports (HTML dashboard)

---

## Contributing

When modifying the agent:

1. **Test locally** with coverage:
   ```bash
   pnpm test:cov
   node scripts/agents/test-coverage-analyzer/index.js --verbose
   ```

2. **Add tests** for new prioritization rules

3. **Update README.md** with new features

4. **Version in commit message**:
   ```bash
   git commit -m "feat(agent): add JSON coverage support to test-coverage-analyzer"
   ```

---

## References

### Internal
- [Phase 3 Progress](../../../docs/planning/PHASE-3-PROGRESS.md) - Agent development plan
- [Testing Documentation](../../../docs/testing/README.md) - Testing standards
- [Coverage Requirements](../../../docs/testing/coverage-requirements.md) - Coverage goals

### External
- [Jest Coverage](https://jestjs.io/docs/configuration#collectcoverage-boolean) - Jest docs
- [LCOV Format](http://ltp.sourceforge.net/coverage/lcov/geninfo.1.php) - LCOV spec
- [Istanbul](https://istanbul.js.org/) - Coverage tool

---

**Created**: 2025-10-30
**Agent**: test-coverage-analyzer (Agent 3.2)
**Phase**: 3 - Agent Development
**Status**: ✅ Production Ready
**Performance**: ~0.45s for 87 files
