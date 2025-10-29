# ADR [NUMBER]: [Title - Clear, Action-Oriented]

**Status:** [Proposed | Accepted | Deprecated | Superseded by ADR-XXX]
**Date:** YYYY-MM-DD
**Deciders:** [Development Team | Tech Lead | Stakeholder Names]
**Related:** [Links to related ADRs, Issues, PRs]
**Tags:** #tag1 #tag2 #tag3

---

## Context

> **Problem Statement**: What issue or decision are we facing?

[Describe the context and background that led to this decision]

### Current State

[What is the current situation?]
- Current implementation (if any)
- Limitations or problems with current approach
- Why change is needed now

### Requirements

[What must the solution provide?]
- Functional requirements
- Non-functional requirements (performance, security, maintainability)
- Constraints (technical, organizational, timeline)

### Impact

[Who/what is affected by this decision?]
- **Users**: How does this affect end users?
- **Developers**: How does this affect the development workflow?
- **System**: How does this affect architecture/performance/scalability?
- **Operations**: How does this affect deployment/monitoring?

---

## Decision

> **Chosen Approach**: [One-sentence summary of the decision]

**We will:** [Action verb - implement, adopt, eliminate, refactor, etc.]

### Solution Overview

[High-level description of the chosen solution]

### Key Principles

1. **Principle 1**: [Core principle guiding this decision]
2. **Principle 2**: [Supporting principle]
3. **Principle 3**: [Additional principle]

### Rationale

**Why this approach?**

1. **Reason 1**: [Primary justification]
2. **Reason 2**: [Supporting justification]
3. **Reason 3**: [Additional justification]

---

## Implementation

### Technical Details

[Detailed technical specification of how this will be implemented]

#### Code Examples

**Before** (if applicable):
```typescript
// Current/old pattern
```

**After**:
```typescript
// New pattern
```

### Migration Path

[If changing existing system, how do we migrate?]

1. **Phase 1**: [Initial steps]
2. **Phase 2**: [Migration steps]
3. **Phase 3**: [Completion steps]

**Timeline**: [Estimated completion date or sprint]

### Integration Points

[What other systems/modules are affected?]

- **Module A**: [How it integrates]
- **Module B**: [How it integrates]
- **External Systems**: [API changes, etc.]

---

## Consequences

### Positive ✅

[Benefits of this decision]

- ✅ **Benefit 1**: [Improvement gained]
- ✅ **Benefit 2**: [Problem solved]
- ✅ **Benefit 3**: [Future opportunity enabled]

### Negative ⚠️

[Drawbacks or limitations]

- ⚠️ **Tradeoff 1**: [What we're giving up]
- ⚠️ **Complexity 1**: [Added complexity]
- ⚠️ **Risk 1**: [Potential risk]

### Neutral 🔹

[Neutral effects that don't fit positive/negative]

- 🔹 **Consideration 1**: [Neutral observation]
- 🔹 **Consideration 2**: [Neither good nor bad]

### Mitigation Strategies

[How do we address the negative consequences?]

1. **For Tradeoff 1**: [Mitigation approach]
2. **For Complexity 1**: [Simplification strategy]
3. **For Risk 1**: [Risk management approach]

---

## Alternatives Considered

### Option 1: [Alternative Name]

**Description**: [What is this alternative?]

**Pros**:
- ✅ Advantage 1
- ✅ Advantage 2

**Cons**:
- ❌ Disadvantage 1
- ❌ Disadvantage 2

**Why Rejected**: [Clear reason for rejection]

### Option 2: [Alternative Name]

**Description**: [What is this alternative?]

**Pros**:
- ✅ Advantage 1
- ✅ Advantage 2

**Cons**:
- ❌ Disadvantage 1
- ❌ Disadvantage 2

**Why Rejected**: [Clear reason for rejection]

### Option 3: Do Nothing

**Description**: Keep current approach unchanged

**Pros**:
- ✅ No migration cost
- ✅ No new complexity

**Cons**:
- ❌ Problems remain unsolved
- ❌ Technical debt accumulates

**Why Rejected**: [Why status quo is insufficient]

---

## Validation

### Success Criteria

[How do we measure if this decision was successful?]

**Quantitative Metrics**:
- **Metric 1**: [Target value] by [date]
- **Metric 2**: [Target value] by [date]
- **Metric 3**: [Target value] by [date]

**Qualitative Indicators**:
- **Indicator 1**: [Observable outcome]
- **Indicator 2**: [Observable outcome]

### Review Schedule

- **Short-term** (1-2 weeks): [Quick validation checkpoint]
- **Medium-term** (1-2 months): [Effectiveness review]
- **Long-term** (3-6 months): [Impact assessment]

### Rollback Plan

[If this decision proves wrong, how do we reverse it?]

**Triggers for Rollback**:
- ❌ Trigger 1: [Critical failure condition]
- ❌ Trigger 2: [Performance degradation threshold]
- ❌ Trigger 3: [Unacceptable cost/complexity]

**Rollback Steps**:
1. Step 1
2. Step 2
3. Step 3

---

## References

### Internal

- [Link to design doc]
- [Link to related ADR]
- [Link to implementation PR]
- [Link to test results]

### External

- [Official documentation]
- [Industry best practices article]
- [Research paper or case study]
- [Community discussion]

---

## Notes

### Key Insights

[Important learnings or context for future readers]

### Open Questions

[Unresolved questions or areas for future investigation]

1. **Question 1**: [Open question]
2. **Question 2**: [Open question]

### Future Work

[Related work that should be done later]

- [ ] **Task 1**: [Future improvement]
- [ ] **Task 2**: [Deferred enhancement]

---

**Last Updated**: YYYY-MM-DD
**Status**: [Proposed | ✅ Accepted | ⚠️ Deprecated | 🔄 Superseded by ADR-XXX]
**Impact**: [Low | Medium | High | Critical]
**Next Review**: YYYY-MM-DD (or Sprint X)

---

## Template Usage Notes

### When to Write an ADR

Write an ADR for decisions that:
- ✅ Affect architecture or system design
- ✅ Have long-term implications (>6 months)
- ✅ Involve significant tradeoffs
- ✅ Change established patterns or standards
- ✅ Are difficult or costly to reverse
- ✅ Require team alignment

**Don't write ADRs for**:
- ❌ Trivial implementation details
- ❌ Temporary workarounds
- ❌ Routine bug fixes
- ❌ Minor refactoring

### How to Use This Template

1. **Copy this template** to `docs/decisions/XXX-your-title.md`
2. **Fill in all sections** - Don't skip sections, write "N/A" if not applicable
3. **Start with Status: Proposed** - Get team review before marking Accepted
4. **Get review** from at least 2 team members (use plan-reviewer agent)
5. **Update Status to Accepted** once approved
6. **Link from CLAUDE.md** if it affects development workflow

### Section Priorities

**Must have** (critical sections):
- Context (problem statement)
- Decision (chosen approach)
- Consequences (positive/negative)
- Alternatives Considered

**Should have** (important sections):
- Implementation (technical details)
- Validation (success criteria)
- References

**Nice to have** (if applicable):
- Migration Path
- Rollback Plan
- Open Questions

### Writing Tips

**Be Clear**:
- Use active voice
- Write for future readers who lack context
- Define acronyms and technical terms

**Be Concise**:
- Bullet points > paragraphs
- Code examples > long explanations
- Diagrams > text (when helpful)

**Be Honest**:
- Document tradeoffs clearly
- Don't hide negative consequences
- Explain why alternatives were rejected

**Be Actionable**:
- Include concrete examples
- Provide implementation guidance
- Define clear success metrics

---

## Example: Quick ADR

For simple decisions, you can use this abbreviated format:

```markdown
# ADR XXX: [Title]

**Status:** Accepted | **Date:** 2025-XX-XX | **Deciders:** Team

## Context
[2-3 sentences: What problem are we solving?]

## Decision
[1-2 sentences: What did we decide?]

## Consequences
- ✅ Benefit 1
- ⚠️ Tradeoff 1

## Alternatives
- **Option A**: Rejected because [reason]
- **Option B**: Rejected because [reason]

**Last Updated:** 2025-XX-XX
```

Use the abbreviated format only for:
- Low-impact decisions
- Obvious choices with minimal tradeoffs
- Temporary decisions pending future review
