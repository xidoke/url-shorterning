# sprint-retrospective-generator Agent

> Automated generation of sprint retrospectives from git history and DRAFT.md

**Agent Type**: Phase 3 - Sprint Management & Automation
**Priority**: Medium (productivity improvement)
**Status**: ✅ Production Ready

---

## Overview

The `sprint-retrospective-generator` agent automatically generates comprehensive sprint retrospectives by analyzing:

- **Git History**: Commits, authors, file changes, lines added/removed
- **Commit Types**: Categorizes by Conventional Commits types (feat, fix, docs, etc.)
- **DRAFT.md Status**: Current items, capacity, priorities
- **Velocity Metrics**: Commits per day, files per commit
- **Auto-Analysis**: "What went well" and "What needs improvement" based on metrics

**Purpose**: Save time on sprint retrospectives while providing data-driven insights.

---

## Quick Start

### Basic Usage

```bash
# Generate retrospective for Sprint 3 (Oct 15-30)
node scripts/agents/sprint-retrospective-generator/index.js \
  --sprint=3 \
  --start-date=2025-10-15 \
  --end-date=2025-10-30

# Output: docs/planning/sprints/sprint-3-retro.md
```

### Auto-Detect Sprint

```bash
# Reads sprint number from current-sprint.md
node scripts/agents/sprint-retrospective-generator/index.js \
  --start-date=2025-10-15 \
  --end-date=2025-10-30
```

### Custom Output

```bash
# Save to custom location
node scripts/agents/sprint-retrospective-generator/index.js \
  --sprint=3 \
  --start-date=2025-10-15 \
  --output=custom-retro.md
```

### JSON Output

```bash
# Machine-readable format
node scripts/agents/sprint-retrospective-generator/index.js \
  --sprint=3 \
  --start-date=2025-10-15 \
  --json > sprint-3-data.json
```

---

## Features

### 1. Git Analysis

**What it does**:
- Analyzes commits between start and end dates
- Extracts commit types (Conventional Commits)
- Counts commits per author
- Calculates file changes and lines added/removed

**Data collected**:
```javascript
{
  commits: [
    {
      hash: '21d5efd...',
      author: 'xidoke',
      date: '2025-10-30T10:00:00Z',
      message: 'feat(agent): implement docs-consistency-checker',
      type: 'feat'
    }
  ],
  authors: ['xidoke', 'Turbobot'],
  types: { feat: 24, docs: 13, fix: 5 },
  stats: {
    filesChanged: 679,
    insertions: 93783,
    deletions: 0
  }
}
```

---

### 2. DRAFT.md Parsing

**What it does**:
- Reads DRAFT.md for current items
- Extracts capacity (X/20 items)
- Categorizes by type ([BUG], [IMPROVEMENT], [DOCS])
- Identifies priority levels (HIGH, MEDIUM, LOW)

**Note**: Currently reports current state. Historical "resolved items" require git history analysis (future enhancement).

---

### 3. Metrics Calculator

**What it does**:
- Calculates commits per day
- Calculates files per commit
- Breaks down commits by type and author
- Counts DRAFT items by type and priority

**Example metrics**:
```
Velocity: 3.5 commits/day, 12.1 files/commit
Commits: 56 total (feat: 43%, docs: 23%, fix: 9%)
DRAFT.md: 4/20 items (20% capacity)
```

---

### 4. Retrospective Generator

**What it does**:
- Generates comprehensive markdown retrospective
- Includes all metrics and analysis
- Auto-generates "What went well" based on data
- Auto-generates "What needs improvement" based on thresholds
- Suggests action items for next sprint

**Generated sections**:
1. Summary (sprint info, team, key metrics)
2. Commit Analysis (by type, by author)
3. Code Changes (stats, recent commits)
4. DRAFT.md Status (capacity, items breakdown)
5. What Went Well (auto-generated from metrics)
6. What Needs Improvement (auto-generated warnings)
7. Action Items for Next Sprint (auto-suggested)
8. References (git commands, doc links)

---

## CLI Options

| Option | Description | Default |
|--------|-------------|---------|
| `--sprint=N` | Sprint number | Auto-detect from current-sprint.md |
| `--start-date=YYYY-MM-DD` | Sprint start date | **Required** |
| `--end-date=YYYY-MM-DD` | Sprint end date | Today |
| `--output=FILE` | Output file path | `docs/planning/sprints/sprint-N-retro.md` |
| `--json` | JSON output (CI/CD) | false |
| `--verbose` | Detailed output | false |
| `--help` | Show help | - |

---

## Generated Retrospective Format

```markdown
# Sprint 3 Retrospective

**Sprint**: Sprint 3
**Duration**: 2025-10-15 to 2025-10-30

## Summary
**Team**: xidoke, Turbobot
**Commits**: 56, **Files**: 679, **Lines**: +93783

## Commit Analysis
### Commits by Type
- feat: 24 (42.9%)
- docs: 13 (23.2%)

### Commits by Author
- xidoke: 47 (83.9%)

## Code Changes
[Statistics and recent commits]

## DRAFT.md Status
- Current Items: 4/20 (20% capacity)

## What Went Well ✅
1. **High Velocity**: 56 commits shows strong development activity
2. **Documentation**: 13 documentation commits improved project clarity

## What Needs Improvement ⚠️
1. **Test Coverage**: Only 4 test commits - need more testing focus

## Action Items for Next Sprint
- [ ] Increase test coverage - aim for 80%+ on new code
- [ ] Review sprint 3 retrospective with team
- [ ] Plan sprint 4 goals
```

---

## Auto-Generated Insights

### "What Went Well" Logic

Agent automatically identifies positives:

| Condition | Generated Insight |
|-----------|-------------------|
| Commits > 20 | High Velocity: strong development activity |
| Net lines added > removed | Feature Development: significant feature additions |
| feat commits > 5 | Feature Focus: delivered new functionality |
| docs commits > 5 | Documentation: improved project clarity |
| DRAFT items < 15 | DRAFT.md Health: good task management |

### "What Needs Improvement" Logic

Agent flags issues:

| Condition | Generated Warning |
|-----------|-------------------|
| Commits < 10 | Low Activity: consider increasing velocity |
| test commits < 10% | Test Coverage: need more testing focus |
| DRAFT items > 15 | DRAFT.md Capacity: should groom to reduce backlog |
| fix commits > 30% | Bug Fixes: investigate root causes |

---

## Performance

**Benchmarks** (Sprint 3: 56 commits, 15 days):
- Full generation: **~0.30s**
- Git analysis: ~0.15s
- DRAFT parsing: ~0.05s
- Metrics calculation: ~0.05s
- Markdown generation: ~0.05s

**Scalability**:
- Linear with commit count
- Expected <2s for 200 commits

---

## Usage Examples

### Example 1: End of Sprint

```bash
# Generate retrospective on last day of sprint
node scripts/agents/sprint-retrospective-generator/index.js \
  --sprint=3 \
  --start-date=2025-10-15 \
  --end-date=2025-10-30 \
  --verbose

# Review generated file
cat docs/planning/sprints/sprint-3-retro.md

# Discuss in team meeting
```

### Example 2: Weekly Check-in

```bash
# Generate mid-sprint retrospective
node scripts/agents/sprint-retrospective-generator/index.js \
  --sprint=3 \
  --start-date=2025-10-15 \
  --end-date=$(date +%Y-%m-%d) \
  --output=mid-sprint-3-check.md
```

### Example 3: CI/CD Integration

```bash
# Generate JSON for dashboard
node scripts/agents/sprint-retrospective-generator/index.js \
  --sprint=3 \
  --start-date=2025-10-15 \
  --json > sprint-metrics.json

# Post to Slack/Discord
```

---

## GitHub Actions Integration

### Automated Weekly Retrospectives

The agent includes a GitHub Actions workflow for automated retrospective generation.

**Workflow File**: `.github/workflows/sprint-retrospective.yml`

**Features**:
- ✅ **Scheduled Runs**: Every Friday at 5 PM UTC (end of work week)
- ✅ **Manual Trigger**: On-demand with custom date ranges
- ✅ **Auto-Commit**: Commits generated retrospective to repository
- ✅ **Artifact Upload**: Saves retrospective as workflow artifact
- ✅ **Summary Report**: Posts generation status to workflow summary

### Manual Trigger (GitHub UI)

1. Go to **Actions** → **Sprint Retrospective** workflow
2. Click **Run workflow**
3. Fill in parameters:
   - **sprint_number**: (Optional) Sprint number, or leave blank to auto-detect
   - **start_date**: (Required) Sprint start date (YYYY-MM-DD)
   - **end_date**: (Optional) Sprint end date, defaults to today
   - **verbose**: (Optional) Enable detailed output
4. Click **Run workflow**

**Example**:
```
sprint_number: 3
start_date: 2025-10-15
end_date: 2025-10-30
verbose: true
```

### Scheduled Runs

The workflow automatically runs every Friday at 5 PM UTC:
- Analyzes commits from the past 7 days
- Generates weekly retrospective
- Commits to `docs/planning/sprints/sprint-N-retro.md`
- Uses `[skip ci]` to prevent infinite loops

### Integration with Sprint Planning

**Workflow**:
1. Friday 5 PM: Auto-generate retrospective
2. Monday AM: Review retrospective in team meeting
3. Monday PM: Plan next sprint based on insights

### CI/CD Commands

```bash
# Test workflow locally (requires act or similar)
act workflow_dispatch \
  -s GITHUB_TOKEN=$GITHUB_TOKEN \
  --input start_date=2025-10-15 \
  --input end_date=2025-10-30

# Generate retrospective in CI/CD pipeline
node scripts/agents/sprint-retrospective-generator/index.js \
  --start-date=$START_DATE \
  --end-date=$END_DATE \
  --json | tee sprint-metrics.json

# Post metrics to monitoring system
curl -X POST https://metrics.example.com/api/sprint \
  -H "Content-Type: application/json" \
  -d @sprint-metrics.json
```

---

## Architecture

### Directory Structure

```
scripts/agents/sprint-retrospective-generator/
├── index.js                # Main CLI entry point
├── lib/
│   ├── git-analyzer.js    # Parse git log, extract commits
│   ├── draft-parser.js    # Parse DRAFT.md for items
│   ├── metrics-calculator.js  # Calculate velocity, stats
│   └── generator.js       # Generate markdown retrospective
└── README.md              # This file
```

### Module Responsibilities

**index.js**:
- CLI argument parsing
- Orchestrates 4 modules: git → draft → metrics → generate
- Saves retrospective to file
- Outputs summary statistics

**git-analyzer.js**:
- Runs `git log` with date range
- Parses Conventional Commit types
- Extracts author, message, date
- Calculates file changes and lines (git show --stat)

**draft-parser.js**:
- Reads `docs/planning/DRAFT.md`
- Extracts total capacity (X/20)
- Categorizes items by type ([BUG], [IMPROVEMENT])
- Identifies priority from section headings

**metrics-calculator.js**:
- Calculates velocity (commits/day, files/commit)
- Groups commits by type and author
- Groups DRAFT items by type and priority
- Computes percentages

**generator.js**:
- Generates markdown retrospective
- Auto-generates "What went well" based on metrics
- Auto-generates "What needs improvement" based on thresholds
- Creates action items for next sprint

---

## Known Limitations

### Git Analysis
- ⚠️ Requires Conventional Commits format for type detection
- ⚠️ Merge commits excluded (--no-merges flag)
- ⚠️ May miss commits if date range incorrect

### DRAFT.md Parsing
- ⚠️ Current state only (no historical "resolved items")
- ⚠️ Rough parsing (regex-based, may miss edge cases)
- ⚠️ Requires DRAFT.md to follow template format

### Auto-Generated Insights
- ⚠️ Heuristic-based (fixed thresholds)
- ⚠️ May not capture nuanced context
- ⚠️ Requires manual review and adjustment

---

## Future Enhancements

### Planned (Phase 3.5)
- [ ] Historical DRAFT.md analysis (git history diff)
- [ ] Test coverage trend integration (from Agent 3.2)
- [ ] Comparison to previous sprints
- [ ] Custom insight templates
- [ ] Team feedback integration

### Considered (Phase 4)
- [ ] Claude AI for intelligent insights
- [ ] Integration with Jira/Linear/GitHub Issues
- [ ] Automated sprint planning suggestions
- [ ] Visual charts and graphs

---

## Troubleshooting

### Issue: "Could not detect sprint number"

**Solution**: Specify explicitly:
```bash
--sprint=3
```

Or ensure `docs/planning/current-sprint.md` contains "Sprint N" text.

### Issue: No commits found

**Solution**: Check date range:
```bash
git log --since="2025-10-15" --until="2025-10-30"
```

Ensure dates are correct and in YYYY-MM-DD format.

### Issue: Generated insights seem wrong

**Solution**: Insights are auto-generated with fixed thresholds. Manually edit the generated retrospective markdown to adjust.

---

## Contributing

When modifying the agent:

1. **Test with real sprints**:
   ```bash
   node scripts/agents/sprint-retrospective-generator/index.js \
     --sprint=3 --start-date=2025-10-15 --verbose
   ```

2. **Adjust thresholds** in `generator.js` for "What went well" logic

3. **Update README.md** with changes

4. **Version in commit**:
   ```bash
   git commit -m "feat(agent): add custom templates to sprint-retrospective-generator"
   ```

---

## References

### Internal
- [Phase 3 Progress](../../../docs/planning/PHASE-3-PROGRESS.md) - Agent development plan
- [DRAFT.md](../../../docs/planning/DRAFT.md) - Task tracking system
- [Sprint Planning](../../../docs/planning/current-sprint.md) - Current sprint

### External
- [Conventional Commits](https://www.conventionalcommits.org/) - Commit format
- [Git Log](https://git-scm.com/docs/git-log) - Git documentation
- [Sprint Retrospectives](https://www.scrum.org/resources/what-is-a-sprint-retrospective) - Agile practices

---

**Created**: 2025-10-30
**Agent**: sprint-retrospective-generator (Agent 3.3)
**Phase**: 3 - Agent Development
**Status**: ✅ Production Ready
**Performance**: ~0.30s for 56 commits
