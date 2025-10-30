# Research: [Topic Name]

> **Status**: ⏳ In Progress | 📊 Under Review | ✅ Decided | 🚧 Implemented | ❌ Rejected | 📦 Archived

**Created**: YYYY-MM-DD
**Author**: [Your Name]
**Decision Date**: YYYY-MM-DD (when decided)
**Related ADR**: ADR-XXX: Example Title (replace XXX with actual ADR number) <!-- TEMPLATE PLACEHOLDER -->) (if implemented)

---

## Overview

### Problem Statement

[What problem are we trying to solve? Why is this research needed?]

**Example**:
> Our redirect endpoint currently queries the database on every request, resulting in 50ms p50 latency. We need <20ms latency to meet our 100K QPS goal. Research caching strategies to reduce database load.

### Goals

[What do we want to achieve? What are the success criteria?]

**Example**:
- Reduce redirect latency from 50ms to <20ms p50
- Support 100K QPS on single server
- Maintain data consistency (max 5 minutes stale data)
- Keep implementation complexity low

### Non-Goals

[What is explicitly out of scope for this research?]

**Example**:
- Database optimization (separate research)
- CDN integration (future phase)
- Multi-region caching (Stage 4 scaling)

---

## Requirements

### Must-Have

[Non-negotiable requirements]

- [ ] Requirement 1
- [ ] Requirement 2
- [ ] Requirement 3

**Example**:
- [ ] Latency <20ms p50 for cache hits
- [ ] Automatic cache invalidation on updates
- [ ] Works with existing PostgreSQL + Prisma stack

### Nice-to-Have

[Desirable but not critical]

- [ ] Feature A
- [ ] Feature B

**Example**:
- [ ] Configurable TTL per link
- [ ] Cache warming on startup
- [ ] Cache analytics/monitoring

### Constraints

[Limitations we must work within]

**Example**:
- Budget: $50/month for Redis (if using external cache)
- Team familiarity: Node.js/TypeScript only
- Infrastructure: Single server initially, horizontal scaling in Stage 2
- Tech stack: Must integrate with NestJS

---

## Alternatives

### Alternative 1: [Name]

**Description**: [Brief overview of this approach]

**How it works**:
1. Step 1
2. Step 2
3. Step 3

**Pros**:
- ✅ Pro 1
- ✅ Pro 2

**Cons**:
- ❌ Con 1
- ❌ Con 2

**Example Implementation**:
```typescript
// Pseudo-code or minimal example
```

**Resources**:
- [Official docs](https://example.com)
- [Blog post](https://example.com)
- [Case study](https://example.com)

---

### Alternative 2: [Name]

**Description**: [Brief overview]

**How it works**:
1. Step 1
2. Step 2

**Pros**:
- ✅ Pro 1
- ✅ Pro 2

**Cons**:
- ❌ Con 1
- ❌ Con 2

**Example Implementation**:
```typescript
// Code example
```

**Resources**:
- [Link 1](https://example.com)
- [Link 2](https://example.com)

---

### Alternative 3: [Name]

**Description**: [Brief overview]

**How it works**:
1. Step 1
2. Step 2

**Pros**:
- ✅ Pro 1

**Cons**:
- ❌ Con 1

**Example Implementation**:
```typescript
// Code example
```

**Resources**:
- [Link](https://example.com)

---

## Comparison

### Feature Matrix

| Feature | Alternative 1 | Alternative 2 | Alternative 3 |
|---------|--------------|--------------|--------------|
| **Latency** | ~Xms | ~Yms | ~Zms |
| **Complexity** | Low/Medium/High | Low/Medium/High | Low/Medium/High |
| **Cost** | $X/month | $Y/month | Free |
| **Scalability** | Up to XK QPS | Up to YK QPS | Up to ZK QPS |
| **Maintenance** | Low/Medium/High | Low/Medium/High | Low/Medium/High |
| **Must-Have 1** | ✅ Yes | ✅ Yes | ❌ No |
| **Must-Have 2** | ✅ Yes | ⚠️ Partial | ✅ Yes |

### Tradeoff Analysis

**Performance**:
- **Winner**: Alternative X (reason)
- **Runner-up**: Alternative Y (reason)

**Complexity**:
- **Simplest**: Alternative Z (reason)
- **Most Complex**: Alternative X (reason)

**Cost**:
- **Lowest**: Alternative Z (free, but...)
- **Best Value**: Alternative Y ($ for features)

**Scalability**:
- **Best**: Alternative X (scales to...)
- **Limited**: Alternative Z (max...)

---

## Prototypes

[Optional: Include if you built prototypes to validate approaches]

### Prototype 1: [Alternative Name]

**Setup**:
```bash
# Commands to set up prototype
```

**Code**:
```typescript
// Minimal implementation
```

**Results**:
- Metric 1: X value
- Metric 2: Y value
- Observations: [What you learned]

---

### Prototype 2: [Alternative Name]

**Setup**:
```bash
# Commands
```

**Code**:
```typescript
// Implementation
```

**Results**:
- Metric 1: X value
- Observations: [Findings]

---

## Benchmarks

[Optional: Include performance measurements if relevant]

### Methodology

**Environment**:
- Hardware: [Specs]
- Software: [Versions]
- Load: [Concurrent users, request rate]

**Test Setup**:
```bash
# How benchmarks were run
```

### Results

| Alternative | p50 Latency | p95 Latency | Throughput | CPU Usage | Memory |
|-------------|-------------|-------------|------------|-----------|--------|
| Alternative 1 | Xms | Yms | Z req/s | A% | B MB |
| Alternative 2 | Xms | Yms | Z req/s | A% | B MB |
| Alternative 3 | Xms | Yms | Z req/s | A% | B MB |

**Analysis**:
[Interpret the benchmark results]

---

## Case Studies

[Optional: How others solved this problem]

### Case Study 1: [Company/Project Name]

**Problem**: [Similar problem they faced]

**Solution**: [What they chose]

**Results**: [Outcomes]

**Lessons Learned**:
- Lesson 1
- Lesson 2

**Source**: [Link to blog post/talk]

---

### Case Study 2: [Company/Project Name]

**Problem**: [What they faced]

**Solution**: [Their approach]

**Results**: [What happened]

**Lessons Learned**:
- Lesson 1

**Source**: [Link]

---

## Risk Analysis

### Alternative 1 Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Risk 1 | Low/Med/High | Low/Med/High | How to mitigate |
| Risk 2 | Low/Med/High | Low/Med/High | Mitigation plan |

### Alternative 2 Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Risk 1 | Low/Med/High | Low/Med/High | Mitigation |

### Alternative 3 Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Risk 1 | Low/Med/High | Low/Med/High | Mitigation |

---

## Recommendation

### Decision: [Alternative X]

**Rationale**:
[Why this alternative was chosen. Reference comparison table, benchmarks, requirements.]

**Example**:
> We recommend **Alternative 2 (Redis L2 + Local L1 cache)** because:
> 1. Meets latency requirement (<20ms p50 with 90% cache hit rate)
> 2. Moderate complexity (leverages existing Redis infrastructure)
> 3. Proven at scale (used by companies A, B, C)
> 4. Low cost ($20/month for Redis instance)
> 5. Easy to remove if not working (can fall back to database only)

### Why Not Alternative Y?

[Explain why other strong contenders were rejected]

**Example**:
> Alternative 1 (In-memory only) was rejected because:
> - No cache sharing across API instances (low hit rate in multi-server setup)
> - Requires manual invalidation (complexity, data consistency issues)

### Why Not Alternative Z?

[Explain rejection reasons]

---

## Migration Plan

[Optional: If replacing existing solution, document migration approach]

### Current State

[What we have now]

### Migration Steps

**Phase 1: Preparation** (Sprint X)
1. Step 1
2. Step 2

**Phase 2: Implementation** (Sprint Y)
1. Step 1
2. Step 2

**Phase 3: Validation** (Sprint Z)
1. Step 1
2. Step 2

**Phase 4: Cleanup** (Sprint Z+1)
1. Remove old system
2. Update documentation

### Rollback Plan

**If migration fails**:
1. Rollback step 1
2. Rollback step 2

---

## Next Steps

### Immediate Actions

- [ ] Create ADR documenting this decision
- [ ] Prototype recommended solution (if not already done)
- [ ] Add implementation task to DRAFT.md
- [ ] Update sprint planning with estimated effort

### Implementation Tasks

[High-level breakdown of what needs to be built]

- [ ] Task 1 (X hours)
- [ ] Task 2 (Y hours)
- [ ] Task 3 (Z hours)

**Total Estimate**: X-Y hours (Z-W sprints)

### Documentation Updates

- [ ] Update CLAUDE.md with new approach
- [ ] Update architecture diagrams
- [ ] Add developer guide section for using new system

---

## Validation Criteria

[How will we know if this decision was correct?]

**Success Metrics** (measure after implementation):
- [ ] Metric 1: Target value
- [ ] Metric 2: Target value
- [ ] Metric 3: Target value

**Example**:
- [ ] Redirect latency: <20ms p50 (measured via logs)
- [ ] Cache hit rate: >80% (measured via monitoring)
- [ ] No increase in error rate (measured via error tracking)

**Review Timeline**:
- **Week 2**: Initial metrics check
- **Week 4**: Full validation (if metrics met, decision confirmed)
- **Week 8**: Retrospective (lessons learned, improvements)

---

## References

### Official Documentation

- [Library/Tool 1 Docs](https://example.com)
- [Library/Tool 2 Docs](https://example.com)

### Blog Posts & Articles

- [Article 1](https://example.com)
- [Article 2](https://example.com)

### Benchmarks & Studies

- [Benchmark 1](https://example.com)
- [Case Study 1](https://example.com)

### Related ADRs

- ADR-XXX: Related Decision (replace with actual ADR))

### Internal Discussions

- [GitHub Issue #123](https://github.com/...)
- [Team Discussion 2025-10-15](https://example.com/team-notes (EXAMPLE))

---

## Appendix

### Terminology

**Term 1**: Definition

**Term 2**: Definition

### Code Examples

[Optional: Full code examples if needed]

```typescript
// Example implementation
```

### Additional Resources

[Any other supporting material]

---

**Last Updated**: YYYY-MM-DD
**Status**: ⏳ In Progress | 📊 Under Review | ✅ Decided | 🚧 Implemented
**Next Review**: YYYY-MM-DD (for in-progress research)

---

## Usage Notes

**To use this template**:

1. **Copy this file** to `docs/research/your-topic-research.md`
2. **Update the title** and status badge
3. **Fill in all required sections** (Overview, Requirements, Alternatives, Comparison, Recommendation)
4. **Delete optional sections** if not applicable (Prototypes, Benchmarks, Case Studies, Migration)
5. **Delete this "Usage Notes" section** when done
6. **Add to DRAFT.md** with `[RESEARCH]` tag
7. **Share with team** for review
8. **Create ADR** when decision is made
9. **Update status** to "Implemented" and link ADR

**Time budget**:
- Simple research: 2-4 hours
- Medium research: 4-8 hours
- Complex research: 8-16 hours

**Quality checklist**:
- [ ] At least 3 alternatives evaluated
- [ ] Comparison table with concrete tradeoffs
- [ ] Clear recommendation with rationale
- [ ] References to credible sources
- [ ] Next steps actionable
