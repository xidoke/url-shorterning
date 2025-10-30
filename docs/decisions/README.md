# Architecture Decision Records (ADRs)

> Central hub for all architectural decisions in the URL shortener project

**Last Updated**: 2025-10-30
**Domain**: ADRs (Domain 2 of 10)
**Total ADRs**: 8 (all accepted and active)

---

## Quick Navigation

### 📋 ADR Template

- **[ADR-TEMPLATE.md](./ADR-TEMPLATE.md)** - Comprehensive template for writing new ADRs

### 📚 Active ADRs

| Number | Title | Date | Status | Impact |
|--------|-------|------|--------|--------|
| [001](./001-monorepo.md) | Monorepo Architecture | 2025-10-25 | ✅ Accepted | High |
| [002](./002-snowflake-ids.md) | Snowflake ID Generation | 2025-10-25 | ✅ Accepted | High |
| [003](./003-cross-platform-env-management.md) | Cross-Platform Env Management | 2025-10-26 | ✅ Accepted | Medium |
| [004](./004-common-directory-elimination.md) | Common Directory Elimination | 2025-10-26 | ✅ Accepted | Critical |
| [005](./005-error-code-design.md) | Error Code Design (RFC 9457) | 2025-10-30 | ✅ Accepted | High |
| [006](./006-authorization-architecture.md) | Authorization Architecture (CASL) | 2025-10-30 | ✅ Accepted | High |
| [007](./007-nestjs-dependency-injection-imports.md) | NestJS DI Import Rules | 2025-10-26 | ✅ Accepted | High |
| [008](./008-ai-first-documentation-strategy.md) | AI-First Documentation Strategy | 2025-10-30 | ✅ Accepted | Critical |

### 📂 ADRs by Category

**Architecture & Design**:
- ADR 001: Monorepo Architecture
- ADR 002: Snowflake ID Generation
- ADR 004: Common Directory Elimination
- ADR 006: Authorization Architecture (CASL)

**Development Workflow**:
- ADR 003: Cross-Platform Env Management
- ADR 007: NestJS DI Import Rules
- ADR 008: AI-First Documentation Strategy

**API Standards**:
- ADR 005: Error Code Design (RFC 9457 + Stripe)

---

## ADR Domain Overview

### Purpose

Architecture Decision Records (ADRs) document:
1. **Why** we made significant architectural decisions
2. **What** alternatives were considered
3. **Trade-offs** accepted in the chosen approach
4. **Context** at the time of the decision

**Philosophy**: ADRs are **immutable historical records**. If a decision changes, create a new ADR that supersedes the old one.

### When to Write an ADR

**DO write an ADR for**:
- ✅ Architectural patterns (monorepo, microservices, etc.)
- ✅ Technology choices (database, framework, library)
- ✅ Significant design patterns (error handling, auth strategy)
- ✅ Development workflow changes (import rules, code organization)
- ✅ API design decisions (response formats, versioning)
- ✅ Decisions with long-term impact (>6 months)
- ✅ Decisions difficult/costly to reverse
- ✅ Decisions requiring team alignment

**DON'T write an ADR for**:
- ❌ Trivial implementation details
- ❌ Temporary workarounds or experiments
- ❌ Routine bug fixes
- ❌ Minor refactoring (unless pattern-changing)
- ❌ Decisions easily reversible (<1 day effort)

---

## ADR Workflow

### 1. Identify Decision

**Triggers**:
- Planning new feature with multiple approaches
- Addressing architectural pain point
- Adopting new technology or pattern
- Changing established convention

**Ask yourself**:
- Will this affect multiple modules/developers?
- Is this hard to reverse?
- Will future developers need context on why we chose this?

If yes to 2+ questions → Write an ADR

### 2. Research & Draft

```bash
# Copy template
cp docs/decisions/ADR-TEMPLATE.md docs/decisions/XXX-your-title.md

# Fill in template (30-60 minutes)
# - Context: What problem are we solving?
# - Decision: What did we choose?
# - Alternatives: What else did we consider?
# - Consequences: What are the tradeoffs?
```

**Research Checklist**:
- [ ] Official documentation (use Context7 MCP)
- [ ] Industry best practices
- [ ] Similar decisions in other projects
- [ ] Team input (discuss in planning meeting)
- [ ] Performance/security implications

### 3. Review

**Required Reviewers**: Minimum 2 team members

**Optional**: Use `plan-reviewer` agent:
```bash
# In Claude Code
Use plan-reviewer agent to validate ADR completeness
```

**Review Checklist**:
- [ ] Problem statement clear?
- [ ] Alternatives sufficiently explored?
- [ ] Consequences (positive/negative) documented?
- [ ] Implementation plan actionable?
- [ ] Success criteria defined?

### 4. Approve

**Criteria for Acceptance**:
- ✅ 2+ team members approve
- ✅ All template sections completed (or marked N/A)
- ✅ No blocking concerns raised
- ✅ Implementation plan feasible

**Update ADR**:
- Change Status: Proposed → ✅ Accepted
- Add final review date
- Commit to repository

### 5. Implement

**During Implementation**:
- Link to ADR in relevant code comments
- Reference ADR number in PR descriptions
- Update ADR if implementation reveals new insights

**After Implementation**:
- Validate success criteria (1-2 weeks post-implementation)
- Document lessons learned (add to "Notes" section)

### 6. Review (Periodic)

**Schedule**:
- **Monthly**: Review ADRs from current sprint
- **Quarterly**: Review all active ADRs for relevance
- **Annually**: Archive deprecated ADRs

**Review Questions**:
- Is this decision still valid?
- Have circumstances changed?
- Did we achieve success criteria?
- Should this be superseded or deprecated?

---

## ADR Lifecycle

### Status Definitions

| Status | Meaning | When to Use |
|--------|---------|-------------|
| **Proposed** | Under consideration | Initial draft, pending review |
| **✅ Accepted** | Active decision | Approved, currently followed |
| **⚠️ Deprecated** | No longer recommended | Better approach found, but old code remains |
| **🔄 Superseded** | Replaced by newer ADR | Explicitly replaced (link to new ADR) |
| **❌ Rejected** | Not adopted | Proposed but rejected after review |

### Lifecycle Flow

```
┌─────────────┐
│  Proposed   │ ← Draft created
└─────┬───────┘
      │
      ├─→ Review & Discussion
      │
      ├─→ Approved ──────────────┐
      │                          │
      ↓                          ↓
┌─────────────┐          ┌─────────────┐
│  ✅ Accepted │          │  ❌ Rejected │
└─────┬───────┘          └─────────────┘
      │
      ├─→ Implementation
      ├─→ Validation
      ├─→ Periodic Review
      │
      ├─→ Still Valid? ───Yes───┐
      │                         │
      ↓                         ↓
┌─────────────┐          Continue Using
│ ⚠️ Deprecated│
│ or Superseded│
└─────────────┘
```

### Updating ADRs

**Rule**: ADRs are **immutable** once accepted.

**If decision changes**:
1. Create new ADR documenting new decision
2. Link new ADR to old ADR ("Supersedes ADR-XXX")
3. Update old ADR status to "🔄 Superseded by ADR-YYY"
4. Keep both ADRs for historical record

**Exception**: Typo fixes and clarifications OK (note in Last Updated)

---

## ADR Best Practices

### Writing Tips

**1. Start with Why**
```markdown
❌ Bad: "We will use PostgreSQL"
✅ Good: "We need ACID guarantees and complex queries for link analytics, so we chose PostgreSQL over NoSQL"
```

**2. Document Trade-offs Honestly**
```markdown
✅ Positive: Fast reads with caching
⚠️ Negative: Cache invalidation complexity
```

**3. Show Alternatives**
```markdown
### Option A: Redis
Pros: Fast, simple
Cons: Limited query capabilities
Why rejected: Need complex analytics queries

### Option B: PostgreSQL
Pros: ACID, complex queries
Cons: Slower than NoSQL for simple reads
Why chosen: Analytics requirements prioritize query flexibility
```

**4. Use Examples**
```typescript
// ✅ Good: Show concrete code
import { PrismaService } from './prisma.service';  // Value import for DI

// ❌ Bad: Just theory
// Services must be imported for dependency injection
```

**5. Define Success**
```markdown
Success Criteria:
- 99.9% uptime within 1 month
- <20ms p50 latency for redirects
- 0 cache invalidation bugs in 2 weeks
```

### Common Mistakes

❌ **Too Vague**:
> "We'll use better error handling"

✅ **Specific**:
> "We'll adopt RFC 9457 Problem Details format with structured error codes"

---

❌ **No Alternatives**:
> "We'll use NestJS" (no justification)

✅ **With Alternatives**:
> "Considered Express, Fastify, NestJS. Chose NestJS for DI and TypeScript-first design"

---

❌ **Implementation Details Only**:
> Here's how to use the new error handler [code dump]

✅ **Context + Decision + Implementation**:
> **Context**: Inconsistent errors hurt debugging
> **Decision**: Standardize with RFC 9457
> **Implementation**: [code example]

---

## ADR Statistics

### By Status

- ✅ **Accepted**: 8 (100%)
- ⚠️ **Deprecated**: 0
- 🔄 **Superseded**: 0
- ❌ **Rejected**: 0

### By Impact

- **Critical**: 2 (ADR-004, ADR-008)
- **High**: 5 (ADR-001, ADR-002, ADR-005, ADR-006, ADR-007)
- **Medium**: 1 (ADR-003)
- **Low**: 0

### By Category

- **Architecture**: 4 ADRs (50%)
- **Development Workflow**: 3 ADRs (37.5%)
- **API Standards**: 1 ADR (12.5%)

### Timeline

```
2025-10-25: ADR-001, ADR-002 (Foundation decisions)
2025-10-26: ADR-003, ADR-004, ADR-007 (Sprint 1-2 learnings)
2025-10-30: ADR-005, ADR-006, ADR-008 (Sprint 3 + doc refactor)
```

**Trend**: Increasing ADR quality and detail over time (ADR-008 most comprehensive)

---

## Integration with Other Domains

### CLAUDE.md
- ADRs affecting development workflow are summarized in CLAUDE.md
- Examples: ADR-004 (no common/), ADR-007 (import rules)
- Critical for AI agent context

### DRAFT.md
- ADR decisions may create follow-up tasks
- Example: ADR-008 created 10 documentation domains to implement
- Tracked in DRAFT.md for sprint planning

### Sprint Planning
- ADRs inform sprint priorities
- Example: ADR-006 (authorization) led to Sprint 3 auth implementation
- Review ADRs during sprint planning

### Testing
- ADR decisions may require new tests
- Example: ADR-005 (error codes) requires E2E error format tests
- Coverage requirements document implications

---

## ADR Review Schedule

### Weekly (Sprint Planning)

**Questions**:
- Are there decisions from last week that need ADRs?
- Are current sprint ADRs still valid?
- Do any ADRs need status updates?

**Time**: 10 minutes

### Monthly (Sprint Retrospective)

**Questions**:
- Did we follow ADR decisions?
- Were ADRs helpful or hindering?
- Should any ADRs be deprecated?
- Lessons learned from ADR process?

**Time**: 15 minutes

### Quarterly (Architecture Review)

**Questions**:
- Review all ADRs for continued relevance
- Identify decisions needing new ADRs
- Update ADR template if needed
- Archive superseded ADRs

**Time**: 1 hour

---

## FAQ

### Q: How long should an ADR be?

**A**:
- **Simple decision**: 200-500 words (use abbreviated template)
- **Standard decision**: 500-1500 words (use full template)
- **Complex decision**: 1500-3000 words (like ADR-008)

**Rule of thumb**: Long enough to explain context and tradeoffs, short enough to read in 5-10 minutes.

### Q: Do I need approval to write an ADR?

**A**: No! Anyone can draft an ADR. Only the **Accepted** status requires team approval.

### Q: What if we disagree on a decision?

**A**:
1. Document all viewpoints in "Alternatives Considered"
2. Discuss in sprint planning or architecture meeting
3. If no consensus, escalate to tech lead
4. Once decided, team commits to the decision (even if disagreed initially)

### Q: Can I update an accepted ADR?

**A**:
- ✅ **Typos/clarifications**: Yes, note in "Last Updated"
- ✅ **Add learnings**: Yes, add to "Notes" section
- ❌ **Change decision**: No, create new ADR that supersedes

### Q: How do I deprecate an ADR?

**A**:
1. Create new ADR with better approach
2. Update old ADR:
   - Status: ⚠️ Deprecated
   - Add note: "Superseded by ADR-XXX on [date]"
   - Keep old ADR for history

### Q: Do I need ADRs for experiments?

**A**: No. Experiments are temporary by nature. Write an ADR only if the experiment becomes permanent.

**Example**:
- ❌ "ADR: Try Redis caching for 1 week" (too temporary)
- ✅ "ADR: Adopt Redis caching after successful experiment" (permanent decision)

---

## Maintenance

### Update Triggers

| Trigger | Action |
|---------|--------|
| New ADR created | Add to README table, update statistics |
| ADR status changed | Update README table, update statistics |
| Template improved | Update ADR-TEMPLATE.md, note in changelog |
| Process improved | Update workflow section in README |
| Quarterly review | Archive old ADRs, update statistics |

### Responsible

- **Primary**: Any team member can draft ADRs
- **Approval**: 2+ team members for acceptance
- **Maintenance**: Tech lead reviews quarterly

### Freshness Requirements

- **README statistics**: Update when ADR added/changed
- **Template**: Review quarterly, update as needed
- **Workflow**: Review after first 10 ADRs, then yearly

---

## Next Steps

### For New Developers

1. **Read Key ADRs** (30 minutes)
   - ADR-001 (Monorepo) - Understand repository structure
   - ADR-004 (No Common/) - Critical for code organization
   - ADR-007 (DI Imports) - Critical for NestJS development
   - ADR-008 (Docs Strategy) - Understand documentation approach

2. **Review Template** (10 minutes)
   - [ADR-TEMPLATE.md](./ADR-TEMPLATE.md)
   - Understand ADR structure

3. **Practice** (when ready)
   - Draft an ADR for your first architectural decision
   - Get team review
   - Iterate based on feedback

### For Sprint Planning

**Review Checklist**:
- [ ] Any decisions last sprint need ADRs?
- [ ] Any proposed ADRs ready for approval?
- [ ] Any accepted ADRs need implementation?
- [ ] Any deprecated ADRs need cleanup?

---

## Resources

### Internal

- [ADR Template](./ADR-TEMPLATE.md) - Full ADR template with guidance
- [CLAUDE.md](../../CLAUDE.md) - Project development guide (references ADRs)
- [DRAFT.md](../planning/DRAFT.md) - Task tracking (includes ADR follow-ups)

### External

- [Architecture Decision Records (ADR)](https://adr.github.io/) - Official ADR documentation
- [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) - Original ADR blog post
- [ADR Tools](https://github.com/npryce/adr-tools) - Command-line tools for managing ADRs
- [When to Write an ADR](https://engineering.atspotify.com/2020/04/when-should-i-write-an-architecture-decision-record/) - Spotify's guidelines

---

**Last Updated**: 2025-10-30
**Domain**: ADRs (2/10 Documentation Domains)
**Status**: ✅ Comprehensive - Template, workflow, and statistics documented
**Next Review**: Sprint 5 planning (early December 2025)
