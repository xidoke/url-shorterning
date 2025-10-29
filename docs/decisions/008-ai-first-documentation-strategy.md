# ADR 008: AI-First Documentation Strategy

**Status:** Accepted
**Date:** 2025-10-30
**Deciders:** Development Team
**Related:** [ADR 004: Common Directory Elimination](./004-common-directory-elimination.md)

---

## Context

Our URL shortener project uses AI-assisted development extensively (Claude Code). After multiple sprints, we discovered documentation was lagging behind code reality:

**Problem Identified (Oct 30, 2025)**:
- Documentation claimed "Sprint 2" but code was at Sprint 3 (70% complete)
- Not a staleness issue (all docs updated within 5 days)
- **Content accuracy issue**: Dates current, information wrong
- Tasks discovered during development often forgotten
- No systematic way to track improvements deferred for later

**Root Cause**: Missing processes for AI-first development workflow where:
- Development moves fast (AI-assisted coding)
- Context switches between AI conversations lose task continuity
- Documentation updates lag behind implementation
- Discovered improvements slip through cracks

**Impact**:
- AI assistants get wrong context (Sprint 2 vs Sprint 3)
- Developers onboarding get outdated information
- Technical debt accumulates invisibly
- Trust in documentation erodes

---

## Decision

Implement a **multi-layered documentation strategy** optimized for AI-first development:

### 1. DRAFT.md Task Tracking System (Core Innovation)

**Location**: `/docs/planning/DRAFT.md`

**Purpose**: Capture tasks/improvements discovered during development but not fixed immediately.

**Key Features**:
```markdown
## Priority-Based Organization
🔴 High Priority (max 5 items)
🟡 Medium Priority (max 10 items)
🟢 Low Priority (max 5 items)

## Required Fields Per Task
- **Type**: [BUG|IMPROVEMENT|REFACTOR|DOCS|TEST|TECH-DEBT|RESEARCH]
- **Discovered In**: Branch/PR/Context
- **Context**: What were you doing?
- **Problem**: What's the issue?
- **Impact**: Who/what affected?
- **Files**: Affected paths
- **Effort**: S/M/L/XL (1-2h / 3-6h / 1-2d / 3-5d)
- **Related**: Links to ADRs, Issues, PRs
- **Proposed Sprint**: Next/Future/Research

## Capacity Limits
- **Hard limit**: 20 total items (forces prioritization)
- **Grooming**: Weekly (Monday sprint planning)
- **Migration**: High priority → next sprint automatically
```

**Workflow Integration**:
1. During feature work: Discover issue → Add to DRAFT.md
2. Weekly grooming: Review → Promote/Archive/Keep
3. Sprint planning: Review DRAFT.md → Populate sprint backlog
4. Agent integration: plan-reviewer checks DRAFT.md for related issues

### 2. Sprint Documentation Flexibility

**Philosophy**: Detailed planning only for immediate work (1-2 weeks).

**Files**:
- `current-sprint.md` - Detailed tasks, updated every 2-3 days
- `next-sprint-draft.md` - High-level goals ONLY (3-5 bullets)
- `BACKLOG.md` - Long-term ideas, rough estimates
- `DRAFT.md` - Discovered tasks (described above)

**Anti-Pattern We Avoid**:
❌ Detailed planning for future sprints (becomes stale)
❌ Batch documentation updates at sprint end (lose details)

**Best Practice**:
✅ Update current-sprint.md as work progresses
✅ Capture discoveries immediately in DRAFT.md
✅ Flexible sprint planning adapts to reality

### 3. Documentation Domains

**10 domains identified**:
1. Personal Knowledge Book (`book/`) - Learning capture
2. ADRs (`docs/decisions/`) - Architecture decisions
3. Sprint Planning (`docs/planning/`) - Current work
4. Testing Docs (`docs/testing/`) - Strategy guides
5. API Docs (Swagger + Postman) - Automated sync
6. Agents (`agents/`) - AI automation
7. Developer Experience (`docs/guides/`) - DX improvements
8. Dependencies (`docs/planning/DEPENDENCY-UPDATES.md`) - Version tracking
9. Research (`docs/research/`) - Pre-decision investigation
10. Code Standards (`docs/standards/`) - Conventions

Each domain has specific:
- Update triggers
- Responsible maintainer
- Freshness requirements
- Integration points

### 4. Agent-Based Automation

**Agents Planned**:
- `docs-consistency-checker` - Validate freshness, links, accuracy
- `test-coverage-analyzer` - Find test gaps
- `sprint-retrospective-generator` - Auto-generate retrospectives
- `api-standards-validator` - Check API compliance

**Philosophy**: Automate repetitive checks, free humans for creative work.

### 5. Success Metrics

| Metric | Baseline | Target | Timeline |
|--------|----------|--------|----------|
| Docs Freshness | 100% <5 days | 90% <14 days | Week 6 |
| Sprint Accuracy | ❌ 2 sprints behind | 100% current | Week 1 |
| DRAFT.md Health | 3 items | <10 items | Week 4 |
| Test Coverage | 52% | 80%+ services | Week 8 |

---

## Consequences

### Positive

✅ **Context Continuity**: DRAFT.md prevents forgotten tasks between AI conversations
✅ **Accurate AI Context**: AI assistants always get current sprint information
✅ **Developer Trust**: Documentation matches code reality
✅ **Systematic Improvement**: Discovered issues tracked, not lost
✅ **Flexible Planning**: Adapt to discoveries without stale docs
✅ **Automation**: Agents maintain doc quality automatically
✅ **Scalability**: Process works as team grows

### Negative

⚠️ **Initial Overhead**: Setting up agents and processes takes time (~15 days)
⚠️ **Discipline Required**: Must update DRAFT.md during development (not batch later)
⚠️ **Weekly Grooming**: Requires consistent weekly review of DRAFT.md
⚠️ **Learning Curve**: Team needs to adopt new workflows

### Neutral

🔹 **DRAFT.md is critical**: If neglected, system breaks down
🔹 **Agent maintenance**: Agents need updates as project evolves
🔹 **Documentation still manual**: Agents help, but writing is still human work

---

## Alternatives Considered

### Option 1: Traditional Issue Tracking (GitHub Issues)

**Pros**:
- Familiar to developers
- Good for bug tracking
- Well-integrated with PRs

**Cons**:
- ❌ High friction (create issue vs add line to DRAFT.md)
- ❌ Context scattered across issues
- ❌ Doesn't serve as AI context source
- ❌ Harder to groom/prioritize quickly

**Why Rejected**: Too much overhead for small discovered tasks. DRAFT.md is lightweight.

### Option 2: TODO Comments in Code

```typescript
// TODO: Fix HTTP status codes (use 401 not 200)
```

**Pros**:
- Zero friction (inline with code)
- Close to problem location

**Cons**:
- ❌ Not visible during sprint planning
- ❌ No prioritization mechanism
- ❌ Scattered across codebase (hard to aggregate)
- ❌ AI can't easily access as context

**Why Rejected**: Good for small notes, bad for task management.

### Option 3: No Systematic Tracking

**Current state before this ADR**.

**Pros**:
- No process overhead
- Maximum flexibility

**Cons**:
- ❌ Tasks forgotten between conversations
- ❌ Technical debt invisible
- ❌ No sprint planning input
- ❌ Context loss on AI conversation switches

**Why Rejected**: This is the problem we're solving.

### Option 4: Full Project Management Tool (Jira, Linear)

**Pros**:
- Feature-rich
- Good for large teams
- Detailed tracking

**Cons**:
- ❌ Overkill for 1-3 person team
- ❌ High friction for small tasks
- ❌ Not optimized for AI context
- ❌ Expensive/complex

**Why Rejected**: Over-engineering for current scale.

---

## Implementation

### Phase 0: Discovery & Baseline ✅ COMPLETE

**Duration**: 1 day
**Status**: Complete (Oct 30, 2025)

**Deliverables**:
- ✅ PHASE-0-AUDIT-REPORT.md - Baseline audit
- ✅ Sprint status confirmed (Sprint 3, 70% complete)
- ✅ Documentation freshness baseline (100% <5 days)
- ✅ Book branch assessment (43k words ready to merge)
- ✅ Success metrics baseline established

### Phase 1: Critical Fixes (In Progress)

**Duration**: 2-3 days
**Status**: 60% complete (3/5 tasks done)

**Completed**:
- ✅ Task 1.1: Fix sprint status (8 files updated)
- ✅ Task 1.2: Create DRAFT.md with specification (3 items added)
- ✅ Task 1.5: Merge book content (19 files, 11,544 lines)

**Remaining**:
- ⏳ Task 1.3: Create ADR-008 (this document)
- ⏳ Task 1.4: Enhance testing documentation
- ⏳ Task 1.6: Update ADR system with new template

### Phase 2: Quick Wins

**Duration**: 3-4 days

**Tasks**:
1. Automate Postman sync (Swagger → Postman)
2. Add root-level convenience scripts
3. Create docs/standards/ hub
4. Create research framework
5. Enhance developer experience guide
6. Create PR template with comprehensive checklist

### Phase 3: Agent Development

**Duration**: 5-7 days

**Agents to Build**:
1. docs-consistency-checker (highest priority)
2. test-coverage-analyzer
3. sprint-retrospective-generator

### Phase 4: CI Integration

**Duration**: Ongoing

**Automations**:
- Markdown link checker
- Docs freshness warnings
- Test coverage gates
- Monthly dependency check reminders

---

## Validation

### Success Criteria (12 weeks)

**Week 1**: Sprint status accurate (100% current)
**Week 3**: Swagger 100% documented, Postman synced
**Week 4**: DRAFT.md healthy (<10 items consistently)
**Week 6**: Docs freshness maintained (90%+ <14 days)
**Week 8**: Test coverage 80%+ on services, ADRs current
**Week 10**: AI answer rate 90%+ (can answer from docs)
**Week 12**: Developer velocity 20% improved (PR cycle time)

### Metrics Collection

**Responsibility**: Project owner reviews weekly during sprint planning

**Tools**:
- Git log analysis for doc update dates
- DRAFT.md item count (automated check)
- Jest coverage reports
- Manual AI question sampling (20 questions/week)
- GitHub Insights for PR metrics

### Review Schedule

- **Weekly**: DRAFT.md grooming, sprint docs updates
- **Monthly**: Documentation domain health check
- **Quarterly**: ADR review, success metrics analysis, agent effectiveness

---

## References

### Internal

- [Phase 0 Audit Report](../planning/PHASE-0-AUDIT-REPORT.md) - Baseline findings
- [DRAFT.md Specification](../planning/DRAFT.md) - Task tracking system
- [Phase 1 Progress](../planning/PHASE-1-PROGRESS.md) - Implementation status
- [Documentation Refactoring Plan v2.0](../planning/) - Complete strategy

### External

- [Documentation as Code](https://www.writethedocs.org/guide/docs-as-code/)
- [The Twelve-Factor App - Admin Processes](https://12factor.net/admin-processes)
- [GitHub's Docs Philosophy](https://github.blog/2020-12-10-bringing-docs-to-code-how-github-got-1-million-views/)

---

## Notes

### Why "AI-First"?

This strategy is optimized for **AI-assisted development**:
1. **Context is king**: AI needs accurate context (Sprint 3 not Sprint 2)
2. **Conversation continuity**: DRAFT.md bridges AI conversation switches
3. **Documentation as data**: Structured docs (DRAFT.md schema) are machine-readable
4. **Agent integration**: Automated checks reduce human burden
5. **Living documentation**: Updates match development pace

### Key Innovation: DRAFT.md

The **DRAFT.md** system is the cornerstone:
- **Problem**: Tasks discovered during development get forgotten
- **Solution**: Lightweight tracking with capacity limits (20 max)
- **Integration**: Feeds sprint planning, provides AI context
- **Discipline**: Weekly grooming prevents bloat

Without DRAFT.md, this strategy would fail.

### Lessons from Sprints 1-3

**What went wrong**:
- Sprint planning too detailed for future sprints (became stale)
- Documentation updated in batches (lost details)
- No system for discovered tasks (forgotten improvements)
- AI got outdated context (wrong sprint information)

**What this fixes**:
- Flexible sprint planning (only current sprint detailed)
- Continuous documentation updates (as work happens)
- DRAFT.md captures discoveries (nothing forgotten)
- Accuracy-first (content matches reality)

---

**Last Updated**: 2025-10-30
**Status**: ✅ Accepted - Implementation 60% Complete
**Impact**: Critical - Enables sustainable AI-first development workflow
**Next Review**: 2025-12-01 (after Phase 4 completion)
