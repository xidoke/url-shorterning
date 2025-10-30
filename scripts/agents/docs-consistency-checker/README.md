# docs-consistency-checker Agent

> Automated validation of documentation freshness, link integrity, and consistency

**Agent Type**: Phase 3 - Documentation Quality
**Priority**: Highest (foundational agent)
**Status**: ✅ Production Ready

---

## Overview

The `docs-consistency-checker` agent automatically validates documentation across multiple dimensions:

- **Link Integrity**: Detects broken internal links (markdown references)
- **Freshness**: Flags stale documentation (>14 days old by default)
- **DRAFT.md Health**: Validates format, capacity, and grooming schedule
- **Consistency**: Detects sprint status mismatches and cross-reference issues

**Purpose**: Prevent documentation drift and maintain high documentation quality without manual audits.

---

## Quick Start

### Run Locally

```bash
# Full check (default: 14-day threshold)
node scripts/agents/docs-consistency-checker/index.js

# Verbose output (show all checks)
node scripts/agents/docs-consistency-checker/index.js --verbose

# Custom stale threshold (30 days)
node scripts/agents/docs-consistency-checker/index.js --threshold=30

# JSON output (for CI/CD)
node scripts/agents/docs-consistency-checker/index.js --json
```

### Run in CI/CD

The agent runs automatically on all pull requests via GitHub Actions:
- Workflow: `.github/workflows/docs-consistency-check.yml`
- Triggers: Push to main/develop, Pull requests
- Fails PR if errors found (broken links, DRAFT.md over capacity)

---

## Features

### 1. Link Checker

**What it does**:
- Scans all markdown files in `docs/` directory
- Extracts markdown links: `[text](url)`
- Validates internal links (relative paths)
- Reports broken links with file and line number

**What it detects**:
- ✅ Broken links (file not found)
- ✅ Invalid relative paths
- ⚠️ Skips external links (http/https) - would need network check
- ⚠️ Skips anchors (#section) - would need HTML parsing

**Example output**:
```
❌ ERROR: Broken link: [ADR-009](../decisions/009-kafka-integration.md)
  File: docs/INDEX.md
  Line: 42
  Suggestion: Create file or fix link: /home/.../docs/decisions/009-kafka-integration.md
```

---

### 2. Date Validator

**What it does**:
- Checks "Last Updated" metadata in docs
- Falls back to git history if metadata missing
- Flags docs older than threshold (default: 14 days)

**What it detects**:
- ⚠️ Stale documentation (>N days old)
- ℹ️ Fresh documentation (in verbose mode)
- ⚠️ Missing "Last Updated" metadata

**Example output**:
```
⚠️  WARNING: Stale documentation (29 days old)
  File: docs/architecture/database-schema.md
  Suggestion: Update document or add "Status: Current" if still accurate
```

**Metadata format**:
```markdown
**Last Updated**: 2025-10-30
```

---

### 3. DRAFT.md Validator

**What it does**:
- Validates DRAFT.md format and structure
- Checks capacity (≤20 total items, ≤5 high, ≤10 medium, ≤5 low)
- Verifies grooming frequency (weekly)

**What it detects**:
- ❌ DRAFT.md missing
- ❌ Over capacity (>20 items)
- ⚠️ Missing header metadata (Last Groomed, Total Items)
- ⚠️ Not groomed recently (>7 days)
- ⚠️ Priority sections over capacity

**Example output**:
```
❌ ERROR: DRAFT.md over capacity (22/20 items)
  File: docs/planning/DRAFT.md
  Suggestion: Groom DRAFT.md - move items to backlog, resolve, or archive
```

---

### 4. Consistency Analyzer

**What it does**:
- Detects sprint status inconsistencies across docs
- Validates ADR cross-references (implemented ADRs should link to code)
- Checks Research → ADR linkage (implemented research should link to ADR)

**What it detects**:
- ⚠️ Sprint status mismatches (e.g., "Sprint 2" mentioned but current is Sprint 3)
- ⚠️ ADRs marked implemented without code references
- ⚠️ Research marked implemented without ADR links

**Example output**:
```
⚠️  WARNING: Possible sprint status inconsistency: mentions "Sprint 2" but current-sprint.md says "Sprint 3"
  File: CLAUDE.md
  Line: 45
  Suggestion: Verify if this should be "Sprint 3" or if it's historical context
```

---

## CLI Options

| Option | Description | Default |
|--------|-------------|---------|
| `--verbose` | Show detailed output (info messages) | false |
| `--fix` | Auto-fix issues (limited support) | false |
| `--threshold=N` | Stale doc threshold in days | 14 |
| `--json` | Output as JSON (for CI/CD) | false |
| `--help` | Show help message | - |

---

## Output Format

### Human-Readable (Default)

```
🔍 docs-consistency-checker Agent
==================================================

📎 Checking links...
📅 Checking freshness...
📋 Checking DRAFT.md...
🔬 Analyzing consistency...

==================================================
📊 Results Summary
==================================================

Statistics:
  Total files scanned: 53
  Stale files (>14 days): 2
  Broken links: 5
  Inconsistencies found: 1

Status: ❌ FAIL (5 errors)
Duration: 0.23s

❌ Errors (Must Fix):
--------------------------------------------------
[... error details ...]

⚠️  Warnings (Should Fix):
--------------------------------------------------
[... warning details ...]

💡 Recommendations:
--------------------------------------------------
1. Update stale docs or add "Status: Current" badge
2. Fix broken links or remove invalid references
```

### JSON (for CI/CD)

```json
{
  "timestamp": "2025-10-30T14:32:15.234Z",
  "options": {
    "verbose": false,
    "fix": false,
    "threshold": 14,
    "json": true,
    "help": false
  },
  "errors": [
    {
      "severity": "ERROR",
      "message": "Broken link: [ADR-009](../decisions/009-kafka-integration.md)",
      "file": "docs/INDEX.md",
      "line": 42,
      "suggestion": "Create file or fix link: ..."
    }
  ],
  "warnings": [...],
  "info": [...],
  "stats": {
    "totalFiles": 53,
    "staleFiles": 2,
    "brokenLinks": 5,
    "inconsistencies": 1
  },
  "duration": "0.23s"
}
```

---

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | Success (no errors, warnings OK) |
| 1 | Failure (errors found) |

**In CI/CD**:
- Exit code 1 will fail the PR check
- Warnings (exit code 0) won't block merge

---

## CI/CD Integration

### GitHub Actions Workflow

See `.github/workflows/docs-consistency-check.yml`:

```yaml
name: Documentation Consistency Check

on:
  push:
    branches: [main, develop]
    paths:
      - 'docs/**'
  pull_request:
    paths:
      - 'docs/**'

jobs:
  docs-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Run docs-consistency-checker
        run: node scripts/agents/docs-consistency-checker/index.js
```

---

## Architecture

### Directory Structure

```
scripts/agents/docs-consistency-checker/
├── index.js                 # Main CLI entry point
├── lib/
│   ├── link-checker.js     # Validate markdown links
│   ├── date-validator.js   # Check "Last Updated" dates
│   ├── draft-validator.js  # Validate DRAFT.md format
│   └── analyzer.js         # Detect inconsistencies
└── README.md               # This file
```

### Module Responsibilities

**index.js**:
- CLI argument parsing
- Orchestrates validation steps
- Formats output (human-readable or JSON)
- Exit code handling

**link-checker.js**:
- Finds all markdown files recursively
- Extracts markdown links with regex
- Resolves relative paths
- Checks file existence

**date-validator.js**:
- Parses "Last Updated" metadata
- Falls back to git history (`git log -1 --format=%cd`)
- Calculates age in days
- Flags stale docs

**draft-validator.js**:
- Validates DRAFT.md header (Last Groomed, Total Items)
- Checks capacity limits (20 total, 5 high, 10 medium, 5 low)
- Validates priority section structure
- Counts items per priority (rough regex count)

**analyzer.js**:
- Sprint status consistency (compares current-sprint.md to other docs)
- ADR cross-reference validation
- Research → ADR linkage validation

---

## Performance

**Benchmarks** (53 markdown files):
- Full check: **~0.23s**
- Link checker: ~0.10s
- Date validator: ~0.08s
- DRAFT.md validator: ~0.02s
- Analyzer: ~0.03s

**Scalability**:
- Linear with number of markdown files
- Expected <2s for 500 files

---

## Known Limitations

### Link Checker
- ❌ External links not validated (would need network requests)
- ❌ Anchor links (#section) not validated (would need HTML parsing)
- ❌ Relative links in code blocks not ignored (regex limitation)

### Date Validator
- ⚠️ Git history fallback may be slow on large repos
- ⚠️ "Last Updated" metadata must be exact format: `**Last Updated**: YYYY-MM-DD`

### Analyzer
- ⚠️ Sprint status detection is heuristic (may have false positives)
- ⚠️ ADR implementation check only looks for code file references (not execution)
- ⚠️ Limited to text-based analysis (no semantic understanding)

---

## Troubleshooting

### Issue: Many false positives for sprint mentions

**Solution**: Analyzer only flags sprint mentions near keywords like "current", "now", "active", "progress". Historical references are ignored.

### Issue: Stale docs flagged but they're still accurate

**Solution**: Add status badge to docs:
```markdown
**Status**: Current (reviewed 2025-10-30)
```
Then update `--threshold` to higher value.

### Issue: Link checker fails on valid links

**Solution**: Check link format:
```markdown
✅ [text](./relative/path.md)
❌ [text](relative/path.md)    # Missing ./
❌ [text]( ./path.md )          # Spaces
```

### Issue: DRAFT.md capacity false positive

**Solution**: Agent counts `###` headings starting with `[`. Ensure DRAFT.md follows template format.

---

## Future Enhancements

### Planned (Phase 3.5)
- [ ] External link validation (with rate limiting)
- [ ] Anchor link validation (parse markdown headings)
- [ ] Auto-fix mode (update dates, fix simple links)
- [ ] Cache results for faster re-runs
- [ ] Ignore patterns (`.docsignore` file)

### Considered (Phase 4)
- [ ] Semantic analysis with Claude API (deeper inconsistency detection)
- [ ] Documentation coverage metrics (code vs docs)
- [ ] Automatic PR comments with fix suggestions
- [ ] Integration with VS Code extension

---

## Contributing

When modifying the agent:

1. **Test locally** before committing:
   ```bash
   node scripts/agents/docs-consistency-checker/index.js --verbose
   ```

2. **Add tests** for new validation rules (TODO: add test suite)

3. **Update README.md** with new features/options

4. **Version in commit message**:
   ```bash
   git commit -m "feat(agent): add external link validation to docs-consistency-checker"
   ```

---

## References

### Internal
- [Phase 3 Progress](../../../docs/planning/PHASE-3-PROGRESS.md) - Agent development plan
- [ADR-008: AI-First Documentation Strategy](../../../docs/decisions/008-ai-first-documentation-strategy.md) - Strategy
- [DRAFT.md](../../../docs/planning/DRAFT.md) - Task tracking system

### External
- [markdown-link-check](https://github.com/tcort/markdown-link-check) - Similar tool (inspiration)
- [remark-lint](https://github.com/remarkjs/remark-lint) - Markdown linting
- [GitHub Actions docs](https://docs.github.com/en/actions) - CI/CD integration

---

**Created**: 2025-10-30
**Agent**: docs-consistency-checker (Agent 3.1)
**Phase**: 3 - Agent Development
**Status**: ✅ Production Ready
**Performance**: ~0.23s for 53 files
