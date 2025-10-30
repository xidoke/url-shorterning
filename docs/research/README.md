# Research Framework

> Structured approach for researching best practices before implementing features

**Last Updated**: 2025-10-30
**Domain**: Research (Domain 9 of 10)
**Purpose**: Prevent premature implementation by researching alternatives first

---

## Quick Navigation

### 📚 Research Documentation

- **[Research Template](./TEMPLATE.md)** - Template for conducting research
- **[Caching Strategies](./caching-strategies-research.md)** - Example: Multi-tier caching research

### 🔗 Related Documentation

- **[DRAFT.md](../planning/DRAFT.md)** - Task tracking (research tasks go here first)
- **[ADRs](../decisions/)** - Research results become ADRs
- **[Architecture](../architecture/)** - Implementation guidance after research

---

## Overview

### Purpose

Research documentation helps teams:
1. **Explore Alternatives** - Compare multiple approaches before committing
2. **Make Informed Decisions** - Evidence-based technology choices
3. **Avoid Mistakes** - Learn from others' experiences
4. **Document Context** - Preserve reasoning for future reference
5. **Speed Up Implementation** - Clear direction after research phase

### Philosophy

**"Research Before Coding"** - Spend time researching to save implementation time.

**Key Principles**:
- ✅ **Evidence-Based** - Cite sources, benchmarks, and examples
- ✅ **Comparative** - Evaluate at least 3 alternatives
- ✅ **Practical** - Focus on real-world tradeoffs, not theory
- ✅ **Time-Boxed** - Limit research to prevent analysis paralysis
- ✅ **Actionable** - End with clear recommendation

---

## When to Research

### Research Required

Write a research document when:
- **New Technology** - Evaluating a library/framework not used before
- **Architecture Decision** - Choosing between multiple design patterns
- **Performance Critical** - Optimization with measurable impact (e.g., caching strategy)
- **High Risk** - Costly to reverse later (e.g., database choice)
- **Team Disagreement** - Multiple opinions on approach

### Skip Research

Don't write research docs for:
- **Standard Patterns** - Well-established practices (e.g., REST CRUD)
- **Trivial Choices** - Low-impact decisions (e.g., variable naming)
- **Urgent Fixes** - Hotfixes with clear solution
- **Already Decided** - When ADR already exists

---

## Research Workflow

### 1. Identify Need

**Trigger**: Discover a technical decision that needs research

**Action**: Add to DRAFT.md with `[RESEARCH]` tag

**Example**:
```markdown
## DRAFT.md
- [ ] [RESEARCH] Evaluate caching strategies for redirect endpoint (Priority: High)
```

### 2. Conduct Research

**Time Box**: 2-8 hours depending on complexity

**Process**:
1. Use the [Research Template](./TEMPLATE.md)
2. Explore at least 3 alternatives
3. Gather evidence (benchmarks, case studies, docs)
4. Compare tradeoffs (pros/cons table)
5. Test prototypes if needed
6. Document findings

**Tools**:
- Official documentation (via MCP Context7)
- GitHub discussions and issues
- Blog posts from credible sources
- Benchmarks and case studies
- Prototype implementations

### 3. Review & Decide

**Participants**: Team discussion or async review

**Process**:
1. Share research document with team
2. Discuss alternatives and tradeoffs
3. Reach consensus on recommendation
4. Mark decision status in research doc

**Outcome**: Clear decision or need for more research

### 4. Create ADR

**Action**: Convert research findings to an ADR

**Process**:
1. Use research doc as "Context" and "Alternatives" sections
2. Document final decision in ADR
3. Link ADR to original research doc
4. Update research doc status to "Implemented"

**Example**:
```markdown
**Status**: ✅ Implemented in [ADR-003](../decisions/../architecture/system-design.md#multi-tier-caching)
```

### 5. Implement

**Action**: Build the feature based on research + ADR

**Process**:
1. Reference ADR in implementation PRs
2. Follow recommended approach from research
3. Add comments linking back to ADR
4. Update research doc with actual results

---

## Research Document Structure

### Required Sections

All research documents must include:

1. **Overview** - Problem statement and goals
2. **Requirements** - Must-haves and constraints
3. **Alternatives** - At least 3 options compared
4. **Comparison** - Side-by-side analysis (table format)
5. **Recommendation** - Clear choice with rationale
6. **Next Steps** - Actions to take (usually "Create ADR")

### Optional Sections

Include when relevant:
- **Prototypes** - Code experiments and findings
- **Benchmarks** - Performance measurements
- **Case Studies** - How others solved this problem
- **Migration Plan** - If replacing existing solution
- **Risk Analysis** - Potential downsides

### Status Tracking

Each research doc has a status badge:

- **⏳ In Progress** - Actively researching
- **📊 Under Review** - Awaiting team feedback
- **✅ Decided** - Recommendation accepted
- **🚧 Implemented** - Decision implemented (link to ADR)
- **❌ Rejected** - Research findings rejected
- **📦 Archived** - No longer relevant

---

## Research Categories

### Performance Research

**Focus**: Latency, throughput, resource usage

**Examples**:
- Caching strategies (L1 vs L2 vs L3)
- Database indexing approaches
- API serialization formats (JSON vs Protocol Buffers)
- Load balancing algorithms

**Deliverables**: Benchmarks, latency measurements, cost analysis

### Technology Evaluation

**Focus**: Choosing between libraries/frameworks

**Examples**:
- ORM comparison (Prisma vs TypeORM vs Drizzle)
- Queue systems (BullMQ vs Bee-Queue)
- Monitoring tools (Datadog vs New Relic vs Prometheus)
- Authentication libraries (Passport vs Auth.js)

**Deliverables**: Feature matrix, ecosystem analysis, migration cost

### Architecture Design

**Focus**: System design patterns

**Examples**:
- Microservices vs modular monolith
- Event-driven vs request/response
- CQRS pattern applicability
- Database sharding strategies

**Deliverables**: Architecture diagrams, tradeoff analysis, scalability path

### Security Research

**Focus**: Security best practices and threat mitigation

**Examples**:
- JWT vs session-based auth
- Rate limiting algorithms
- API key management
- Data encryption approaches

**Deliverables**: Threat model, security comparison, compliance checklist

---

## Time Budgets

### Research Complexity

| Complexity | Time Budget | Example |
|------------|-------------|---------|
| **Simple** | 2-4 hours | Library comparison (3 options) |
| **Medium** | 4-8 hours | Architecture pattern research + prototype |
| **Complex** | 8-16 hours | Performance optimization with benchmarks |
| **Critical** | 16-24 hours | Database migration strategy |

**Rule**: If research exceeds time budget, split into phases or reduce scope.

### Warning Signs

Stop and reassess if:
- ❌ Research takes >3x estimated time
- ❌ No clear alternatives emerging
- ❌ Analysis paralysis (too many options)
- ❌ Requirements keep changing

**Solution**: Timebox decision, prototype fastest option, iterate later.

---

## Research Quality Checklist

Before finalizing research:

**Evidence Quality**:
- [ ] Cited at least 3 credible sources
- [ ] Included official documentation references
- [ ] Benchmarks from similar production environments
- [ ] Real-world case studies (not just theory)

**Comparison Completeness**:
- [ ] Evaluated at least 3 alternatives
- [ ] Pros/cons table with concrete tradeoffs
- [ ] Cost analysis (developer time, infrastructure, maintenance)
- [ ] Compatibility with existing tech stack

**Decision Clarity**:
- [ ] Clear recommendation with rationale
- [ ] Recommendation addresses all requirements
- [ ] Risks and mitigation strategies documented
- [ ] Next steps actionable

**Documentation**:
- [ ] Follows research template structure
- [ ] Status badge current
- [ ] Links to related docs (ADRs, DRAFT.md)
- [ ] Code examples if applicable

---

## Integration with Other Systems

### DRAFT.md Integration

**Research tasks in DRAFT.md**:
```markdown
## DRAFT.md
- [ ] [RESEARCH] Evaluate caching strategies (Priority: High) → docs/research/caching-strategies-research.md
- [ ] [RESEARCH] Compare queue systems for async jobs (Priority: Medium)
```

**Workflow**:
1. Add `[RESEARCH]` tag to DRAFT.md item
2. Create research doc in `docs/research/`
3. Link research doc in DRAFT.md item
4. After research, create ADR and mark DRAFT item complete

### ADR Integration

**Research feeds ADRs**:
- Research doc = Context + Alternatives sections
- ADR = Final decision + Implementation plan
- Link ADR back to research doc

**Example research doc footer**:
```markdown
---
**Status**: ✅ Implemented in [ADR-003](../decisions/../architecture/system-design.md#multi-tier-caching)
**Created**: 2025-10-20
**Decided**: 2025-10-25
**Implemented**: 2025-10-30
```

### Sprint Planning Integration

**Research in sprints**:
- **Sprint N**: Conduct research (2-8 hours)
- **Sprint N or N+1**: Create ADR based on findings
- **Sprint N+1**: Implement decision

**Time allocation**: Reserve 10-20% of sprint capacity for research tasks.

---

## Common Research Patterns

### Pattern 1: Library Comparison

**Use Case**: Choosing between 3+ similar libraries

**Structure**:
1. Requirements (must-haves, nice-to-haves)
2. Alternatives (library A, B, C)
3. Comparison table (features, performance, ecosystem)
4. Recommendation (winner with rationale)

**Example**: ORM comparison (Prisma vs TypeORM vs Drizzle)

### Pattern 2: Performance Optimization

**Use Case**: Improving latency/throughput

**Structure**:
1. Current state (baseline metrics)
2. Bottleneck analysis (profiling results)
3. Optimization strategies (3+ approaches)
4. Benchmarks (before/after measurements)
5. Recommendation (strategy with best ROI)

**Example**: Caching strategies research

### Pattern 3: Architecture Decision

**Use Case**: Choosing design pattern or system architecture

**Structure**:
1. Problem statement (what we're trying to solve)
2. Requirements (scalability, maintainability, cost)
3. Alternatives (pattern A, B, C with diagrams)
4. Tradeoff matrix (complexity vs scalability vs cost)
5. Recommendation (pattern with migration plan)

**Example**: Microservices vs modular monolith

### Pattern 4: Migration Research

**Use Case**: Replacing existing technology

**Structure**:
1. Current state (what we have now, pain points)
2. Migration drivers (why change?)
3. Alternatives (keep current, migrate to A, migrate to B)
4. Migration cost (time, risk, downtime)
5. Recommendation (stay or migrate, with phased plan)

**Example**: Moving from REST to GraphQL

---

## FAQ

### Q: How detailed should research be?

**A**: Enough to make an informed decision, not exhaustive. Focus on practical tradeoffs that matter for this project.

**Good**: "Library A has 10x better performance for our use case (benchmarked with 10K req/s)"

**Too Detailed**: "Library A was created in 2015 by developer X, uses algorithm Y invented in 1982..."

### Q: What if research doesn't yield a clear winner?

**A**: Document the tradeoffs and pick based on:
1. Best fit for current requirements (not future hypotheticals)
2. Lowest risk option (easiest to change later)
3. Team familiarity (fastest to implement)

Then create ADR documenting the decision criteria.

### Q: Should we prototype during research?

**A**: Only if:
- Documentation is unclear or contradictory
- Performance claims need validation
- Integration complexity is uncertain
- Time budget allows (prototype = 20-40% of research time)

Keep prototypes minimal (prove one concept, not full implementation).

### Q: How long do we keep research docs?

**A**: Forever. Even if decision is superseded, research provides historical context.

**Update status**:
- ✅ Implemented → 🚧 Superseded by [ADR-XXX]
- Add note: "This research is historical. See ADR-XXX for current approach."

### Q: What if the team disagrees with research recommendation?

**A**: Research is input, not mandate. Team discussion decides. If disagreement:
1. Document alternative viewpoints in research doc
2. Schedule team discussion to debate
3. Vote or defer to tech lead
4. Document final decision in ADR with "We considered X but chose Y because..."

---

## Maintenance

### Update Triggers

| Trigger | Action |
|---------|--------|
| Research completed | Update status to "Decided" or "Under Review" |
| ADR created from research | Link ADR, update status to "Implemented" |
| Decision superseded | Update status to "Superseded", link new ADR |
| Technology landscape changes | Add note with updated context |

### Review Schedule

- **Weekly**: Review in-progress research (prevent stalling)
- **Monthly**: Review decided-but-not-implemented (prioritize ADR creation)
- **Quarterly**: Archive obsolete research docs

### Responsible

- **Research Author**: Create and maintain research doc
- **Tech Lead**: Review and facilitate decision
- **Team**: Participate in decision discussion

---

## Resources

### Internal

- **[Research Template](./TEMPLATE.md)** - Copy this to start new research
- **[DRAFT.md](../planning/DRAFT.md)** - Add research tasks here
- **[ADRs](../decisions/)** - Final decisions from research
- **[CLAUDE.md](../../CLAUDE.md)** - Project context for research

### External

- **[MCP Context7](https://context7.ai/)** - Official library documentation
- **[GitHub](https://github.com/)** - Real-world implementations and issues
- **[Stack Overflow](https://stackoverflow.com/)** - Community solutions
- **[Hacker News](https://news.ycombinator.com/)** - Industry discussions

---

**Last Updated**: 2025-10-30
**Domain**: Research (9/10 Documentation Domains)
**Status**: ✅ Comprehensive - Template, examples, workflow documented
**Next Review**: Sprint 5 (after team conducts first research using this framework)
