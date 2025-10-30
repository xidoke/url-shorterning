# Cursor Multi-Agent Orchestration Guide

> **Last Updated**: 2025-10-30
> **Purpose**: Master orchestration strategy for parallel development with Cursor Multi-Agent
> **Role**: Claude Code acts as Master Orchestrator, user acts as Prompt Transporter

---

## 🎯 Overview

**Cursor Multi-Agent** cho phép chạy **tối đa 8 agents song song** trên cùng một prompt, sử dụng git worktrees hoặc remote machines để tránh file conflicts.

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    MASTER ORCHESTRATOR                       │
│              (Claude Code - You are here)                    │
│                                                              │
│  Responsibilities:                                           │
│  • Analyze task complexity                                   │
│  • Break down into parallel modules                          │
│  • Define agent types & count                                │
│  • Assign specific tasks to each agent                       │
│  • Coordinate dependencies                                   │
│  • Final integration & review                                │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    PROMPT TRANSPORTER                        │
│                    (User - You)                              │
│                                                              │
│  Responsibilities:                                           │
│  • Create agents in Cursor based on Master's plan            │
│  • Copy/paste prompts to each agent                          │
│  • Monitor agent progress                                    │
│  • Report completion status back to Master                   │
│  • Handle inter-agent communication if needed                │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    PARALLEL AGENTS (1-8)                     │
│                                                              │
│  Agent 1: Feature A     Agent 2: Feature B                  │
│  Agent 3: Tests A       Agent 4: Tests B                    │
│  Agent 5: Docs A        Agent 6: Docs B                     │
│  Agent 7: Refactor      Agent 8: Integration                │
│                                                              │
│  Each agent has:                                             │
│  • Isolated git worktree                                     │
│  • Specific task scope                                       │
│  • No file conflicts with others                             │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    CODE REVIEW LAYER                         │
│                    (CodeRabbit CLI)                          │
│                                                              │
│  After agents complete:                                      │
│  • Run `coderabbit review` on each agent's changes          │
│  • Generate quality report                                   │
│  • Identify issues across all agents                         │
│  • Provide final approval/rejection                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🤖 Agent Types & Specializations

### Type 1: Feature Implementation Agents
**Purpose**: Implement independent features
**Best for**: New endpoints, services, modules
**Count**: 2-4 agents
**Isolation**: Complete (different modules)

**Example tasks**:
- Agent 1: Implement User Profile API endpoints
- Agent 2: Implement Link Analytics API endpoints
- Agent 3: Implement Webhook System
- Agent 4: Implement Rate Limiting Service

### Type 2: Test Writing Agents
**Purpose**: Write tests for specific modules
**Best for**: Unit tests, E2E tests, integration tests
**Count**: 2-3 agents
**Isolation**: Complete (different test files)

**Example tasks**:
- Agent 1: Write tests for User module (users.service.spec.ts, users.controller.spec.ts)
- Agent 2: Write tests for Link module (links.service.spec.ts, links.controller.spec.ts)
- Agent 3: Write E2E tests (auth.e2e-spec.ts, links.e2e-spec.ts)

### Type 3: Documentation Agents
**Purpose**: Write/update documentation
**Best for**: Guides, API docs, ADRs
**Count**: 2-3 agents
**Isolation**: Complete (different doc files)

**Example tasks**:
- Agent 1: Write API documentation (guides/api-documentation.md)
- Agent 2: Write deployment guide (guides/deployment.md)
- Agent 3: Write ADR for new architecture decision

### Type 4: Refactoring Agents
**Purpose**: Refactor specific areas
**Best for**: Code cleanup, pattern improvements
**Count**: 2-3 agents
**Isolation**: Moderate (may touch shared code)

**Example tasks**:
- Agent 1: Refactor error handling in API layer
- Agent 2: Refactor database queries to use repository pattern
- Agent 3: Extract common utilities to shared package

### Type 5: Integration Agent
**Purpose**: Integrate work from all agents
**Best for**: Final assembly, conflict resolution
**Count**: 1 agent
**Isolation**: None (touches all work)

**Example tasks**:
- Merge all agent branches
- Resolve any conflicts
- Run final integration tests
- Prepare for code review

---

## 📋 Task Breakdown Methodology

### Step 1: Analyze Task Complexity

**Questions to ask**:
1. Can this task be split into independent modules?
2. How many parallel streams make sense?
3. Are there dependencies between subtasks?
4. What's the optimal agent count?

### Step 2: Identify Parallelizable Units

**Good parallelization** (✅):
- Different API endpoints
- Different feature modules
- Different test suites
- Different documentation sections
- Different packages in monorepo

**Bad parallelization** (❌):
- Same file modifications
- Tightly coupled logic
- Sequential dependencies
- Shared state mutations

### Step 3: Define Agent Responsibilities

**Format**:
```yaml
Agent: [Name]
Type: [Feature/Test/Docs/Refactor/Integration]
Files: [List of files this agent will touch]
Dependencies: [Other agents this depends on, or "None"]
Estimated Time: [Time estimate]
Success Criteria: [How to verify completion]
Prompt: |
  [Exact prompt to give this agent]
```

### Step 4: Plan Execution Order

**Phase 1**: Independent agents (can run in parallel)
**Phase 2**: Dependent agents (wait for Phase 1)
**Phase 3**: Integration agent (wait for all)
**Phase 4**: CodeRabbit review (after integration)

---

## 🎬 Workflow Example: Implement Analytics Feature

### Task: "Add comprehensive analytics tracking for link clicks"

### Master's Analysis:
```markdown
Complexity: Medium-High
Parallelizable: Yes
Optimal agent count: 6
Phases: 2 (Phase 1: 5 parallel, Phase 2: 1 integration)
```

### Master's Plan:

#### **Phase 1: Parallel Execution (5 agents)**

**Agent 1: Analytics Database Schema**
```yaml
Type: Feature Implementation
Files:
  - packages/database/prisma/schema.prisma
  - packages/database/prisma/migrations/
Dependencies: None
Prompt: |
  Create analytics database schema for link click tracking.

  Requirements:
  1. Create ClickEvent model with fields:
     - id (String, Snowflake ID)
     - linkId (String, relation to Link)
     - timestamp (DateTime)
     - ipAddress (String, hashed)
     - userAgent (String)
     - referer (String, optional)
     - country (String, from IP geolocation)
     - city (String, from IP geolocation)
     - device (String, parsed from user agent)
     - browser (String, parsed from user agent)
     - os (String, parsed from user agent)

  2. Add relation to Link model

  3. Create migration with:
     - pnpm --filter=@xidoke/database db:migrate

  4. Generate Prisma Client:
     - pnpm --filter=@xidoke/database db:generate

  Success criteria: Migration created, schema valid, no errors
```

**Agent 2: Analytics Service Implementation**
```yaml
Type: Feature Implementation
Files:
  - apps/api/src/modules/analytics/analytics.service.ts
  - apps/api/src/modules/analytics/analytics.repository.ts
  - apps/api/src/modules/analytics/analytics.module.ts
  - apps/api/src/modules/analytics/dto/
Dependencies: Agent 1 (for schema reference, but can start with placeholder)
Prompt: |
  Implement analytics service for tracking link clicks.

  Requirements:
  1. Create AnalyticsRepository with methods:
     - trackClick(linkId, metadata)
     - getClicksByLink(linkId, dateRange)
     - getClickStats(linkId)
     - getTopLinks(userId, limit)

  2. Create AnalyticsService with business logic:
     - Parse user agent to extract device/browser/OS
     - Perform IP geolocation (use placeholder for now)
     - Hash IP address for privacy
     - Batch insert clicks (performance)

  3. Create DTOs:
     - TrackClickDto (input validation)
     - ClickStatsDto (response format)
     - TopLinksDto (response format)

  4. Create AnalyticsModule (NestJS module)

  5. Use @xidoke/api-standards for responses

  Success criteria: Service compiles, follows NestJS patterns
```

**Agent 3: Analytics API Endpoints**
```yaml
Type: Feature Implementation
Files:
  - apps/api/src/modules/analytics/analytics.controller.ts
  - apps/api/src/modules/analytics/analytics.controller.spec.ts (basic)
Dependencies: Agent 2
Prompt: |
  Implement analytics API endpoints.

  Requirements:
  1. Create AnalyticsController with endpoints:
     - GET /analytics/links/:shortCode/clicks
       * Query params: startDate, endDate, groupBy (hour/day/week)
       * Auth: Required (owner only)
       * Returns: Click events with pagination

     - GET /analytics/links/:shortCode/stats
       * Auth: Required (owner only)
       * Returns: Aggregated stats (total clicks, unique visitors, top countries, etc.)

     - GET /analytics/dashboard
       * Auth: Required
       * Returns: User's top links with click counts

  2. Add Swagger documentation for all endpoints

  3. Use @xidoke/auth guards for authentication

  4. Use @xidoke/rate-limit for rate limiting

  5. Follow NestJS controller patterns

  Success criteria: Endpoints defined, Swagger docs complete, auth guards applied
```

**Agent 4: Analytics Tests**
```yaml
Type: Test Implementation
Files:
  - apps/api/src/modules/analytics/analytics.service.spec.ts
  - apps/api/src/modules/analytics/analytics.repository.spec.ts
  - apps/api/src/modules/analytics/analytics.controller.spec.ts
Dependencies: Agent 2, Agent 3
Prompt: |
  Write comprehensive tests for analytics module.

  Requirements:
  1. AnalyticsService tests:
     - Test user agent parsing (device, browser, OS detection)
     - Test IP hashing (privacy)
     - Test click tracking with valid data
     - Test error handling for invalid data
     - Mock repository calls

  2. AnalyticsRepository tests:
     - Test trackClick insertion
     - Test getClicksByLink with date filtering
     - Test getClickStats aggregation
     - Test getTopLinks sorting
     - Mock Prisma client

  3. AnalyticsController tests:
     - Test all endpoints with valid requests
     - Test authentication (should reject unauthenticated)
     - Test authorization (should reject non-owners)
     - Test error responses (404, 400, etc.)
     - Mock service calls

  4. Target: 80%+ coverage for analytics module

  Success criteria: All tests pass, coverage >= 80%
```

**Agent 5: Analytics Documentation**
```yaml
Type: Documentation
Files:
  - docs/guides/analytics.md
  - docs/api/analytics-endpoints.md
  - docs/decisions/008-analytics-implementation.md (ADR)
Dependencies: Agent 2, Agent 3
Prompt: |
  Write comprehensive documentation for analytics feature.

  Requirements:
  1. Create docs/guides/analytics.md:
     - Overview of analytics system
     - Architecture diagram (text-based)
     - How click tracking works
     - Privacy considerations (IP hashing)
     - Performance optimizations (batching)
     - Usage examples with code snippets

  2. Create docs/api/analytics-endpoints.md:
     - Document all analytics endpoints
     - Request/response examples
     - Query parameters
     - Error codes
     - Rate limits
     - Authentication requirements

  3. Create ADR 008 (docs/decisions/008-analytics-implementation.md):
     - Context: Need for analytics tracking
     - Decision: Chosen architecture (event-based, Prisma)
     - Consequences: Performance, privacy, scalability
     - Alternatives considered: External services (Mixpanel, etc.)

  Success criteria: Documentation complete, accurate, with examples
```

#### **Phase 2: Integration (1 agent)**

**Agent 6: Integration & Testing**
```yaml
Type: Integration
Files:
  - All files from Phase 1 agents
  - apps/api/src/modules/redirect/redirect.service.ts (inject analytics)
  - apps/api/src/app.module.ts (import AnalyticsModule)
Dependencies: All Phase 1 agents
Prompt: |
  Integrate analytics feature and perform final testing.

  Requirements:
  1. Merge all changes from Phase 1 agents:
     - Check for conflicts
     - Resolve any import issues
     - Ensure all dependencies are correct

  2. Integrate analytics into redirect flow:
     - Inject AnalyticsService into RedirectService
     - Add trackClick() call after successful redirect
     - Handle errors gracefully (analytics failure shouldn't break redirect)

  3. Update app.module.ts:
     - Import AnalyticsModule
     - Add to imports array

  4. Run full test suite:
     - pnpm test (all unit tests)
     - pnpm test:cov (coverage report)
     - pnpm test:e2e (E2E tests)

  5. Run type checking:
     - pnpm check-types

  6. Run linting:
     - pnpm biome:check

  7. Test manually:
     - Start dev server
     - Create a short link
     - Click it multiple times
     - Verify clicks tracked in database
     - Call analytics endpoints
     - Verify stats are correct

  Success criteria: All tests pass, feature works end-to-end, no type errors
```

### Master's Execution Instructions:

```markdown
## For Prompt Transporter (User):

### Step 1: Create 5 Agents in Cursor (Phase 1)
1. Open Cursor
2. Create Agent 1 named "Analytics DB Schema"
3. Create Agent 2 named "Analytics Service"
4. Create Agent 3 named "Analytics API"
5. Create Agent 4 named "Analytics Tests"
6. Create Agent 5 named "Analytics Docs"

### Step 2: Assign Prompts
Copy-paste the exact prompts from above into each agent.

### Step 3: Start All 5 Agents in Parallel
Start all agents at the same time. They will work in isolated git worktrees.

### Step 4: Monitor Progress
Watch agents as they work. Report back to Master when all 5 complete.

### Step 5: Create Integration Agent (Phase 2)
After Phase 1 completes:
1. Create Agent 6 named "Analytics Integration"
2. Copy-paste integration prompt
3. Start agent

### Step 6: Report Completion
When Agent 6 finishes, report back to Master with:
- Which agents succeeded
- Any errors encountered
- Files changed summary
```

---

## 🔍 CodeRabbit CLI Integration

### After All Agents Complete

**Step 1: Collect All Changes**
```bash
# Get list of all changed files
git diff main --name-only > changed-files.txt

# Or if agents created separate branches
git diff main..analytics-agent-1 --name-only >> changed-files.txt
git diff main..analytics-agent-2 --name-only >> changed-files.txt
# ... for all agents
```

**Step 2: Run CodeRabbit Review**
```bash
# Review all changes with CodeRabbit CLI
coderabbit review \
  --path changed-files.txt \
  --output-format markdown \
  --aspects code_quality,test_coverage,security,performance \
  > coderabbit-review.md

# Or review specific agent's work
coderabbit review \
  --branch analytics-agent-1 \
  --output-format markdown \
  > agent-1-review.md
```

**Step 3: Analyze CodeRabbit Report**
```bash
# Read review report
cat coderabbit-review.md

# Check for critical issues
grep -i "critical\|error\|security" coderabbit-review.md

# Check test coverage
grep -i "coverage\|test" coderabbit-review.md
```

**Step 4: Address Issues (If Any)**

If CodeRabbit finds issues:

**Option A**: Create fix agents
```markdown
Master creates new agents to fix specific issues:
- Agent 7: Fix security issues found by CodeRabbit
- Agent 8: Add missing tests found by CodeRabbit
```

**Option B**: Manual fixes
```bash
# Fix issues manually based on CodeRabbit suggestions
# Then re-run CodeRabbit review
coderabbit review --path changed-files.txt
```

**Step 5: Final Approval**

When CodeRabbit review shows no critical issues:
```bash
# Generate final quality report
coderabbit report \
  --branch feature/analytics \
  --output quality-report.md

# Commit changes
git add .
git commit -m "feat(analytics): implement comprehensive click tracking

- Add ClickEvent database schema with geolocation
- Implement AnalyticsService with user agent parsing
- Add analytics API endpoints with auth guards
- Write comprehensive tests (85% coverage)
- Add complete documentation and ADR

Reviewed-by: CodeRabbit CLI
Co-Authored-By: Cursor Multi-Agent

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## 📊 Task Breakdown Template

Use this template when Master orchestrates new tasks:

```yaml
# TASK ORCHESTRATION PLAN
# Generated by: Claude Code (Master Orchestrator)
# Date: [Date]
# Task: [Task description]

## Analysis
Complexity: [Low/Medium/High/Very High]
Parallelizable: [Yes/No/Partially]
Optimal Agent Count: [1-8]
Estimated Total Time: [Time]
Phases: [Number]

## Agent Breakdown

### Phase 1: [Phase name] (Parallel)
Agents: [Count]
Dependencies: None

Agent 1:
  Name: [Name]
  Type: [Feature/Test/Docs/Refactor/Integration]
  Files:
    - [file1]
    - [file2]
  Estimated Time: [Time]
  Prompt: |
    [Full prompt here]

Agent 2:
  Name: [Name]
  Type: [Type]
  Files:
    - [file1]
  Estimated Time: [Time]
  Prompt: |
    [Full prompt here]

[... more agents ...]

### Phase 2: [Phase name] (Depends on Phase 1)
Agents: [Count]
Dependencies: Phase 1 complete

Agent N:
  Name: [Name]
  Type: Integration
  Files: [All]
  Estimated Time: [Time]
  Prompt: |
    [Full prompt here]

## CodeRabbit Review
After Phase [N]:
  Command: |
    coderabbit review --branch [branch] --output review.md
  Focus: [code_quality, test_coverage, security, performance]
  Acceptance Criteria: No critical issues

## Success Criteria
- [ ] All agents complete successfully
- [ ] No merge conflicts
- [ ] All tests pass
- [ ] Coverage >= 80%
- [ ] Type checking passes
- [ ] Linting passes
- [ ] CodeRabbit review approved
- [ ] Manual testing verified

## Rollback Plan
If task fails:
1. [Rollback step 1]
2. [Rollback step 2]
```

---

## 🎯 Best Practices

### Do's ✅

1. **Start with clear task decomposition**
   - Analyze dependencies first
   - Identify truly independent modules
   - Plan execution phases

2. **Keep agents focused**
   - One agent = One clear responsibility
   - Avoid scope creep
   - Well-defined success criteria

3. **Use git worktrees effectively**
   - Each agent in separate worktree
   - No file conflicts between agents
   - Clean merge strategy

4. **Write detailed prompts**
   - Include all context
   - Specify file paths
   - Provide examples
   - Define success criteria

5. **Plan for integration**
   - Always have integration agent
   - Test interactions between modules
   - Run full test suite

6. **Use CodeRabbit for quality**
   - Review after each major phase
   - Address issues before proceeding
   - Generate quality reports

### Don'ts ❌

1. **Don't split tightly coupled code**
   - Same file modifications = conflicts
   - Shared state = race conditions
   - Sequential logic = dependencies

2. **Don't skip integration phase**
   - Agents may create incompatibilities
   - Need final verification
   - Integration testing critical

3. **Don't ignore dependencies**
   - Map dependencies upfront
   - Plan execution order
   - Some agents must wait

4. **Don't over-parallelize**
   - 8 agents max (Cursor limit)
   - Diminishing returns beyond 4-5
   - Coordination overhead increases

5. **Don't skip code review**
   - CodeRabbit catches issues early
   - Quality > Speed
   - Better to fix before merge

---

## 📈 Performance Metrics

### Speed Improvement Examples

**Traditional Sequential Development**:
```
Task: Implement analytics feature
├─ Database schema: 30 min
├─ Service layer: 45 min
├─ API endpoints: 30 min
├─ Tests: 60 min
├─ Documentation: 30 min
└─ Integration: 30 min
Total: 225 minutes (3.75 hours)
```

**Cursor Multi-Agent Parallel**:
```
Task: Implement analytics feature
Phase 1 (parallel):
├─ Agent 1 (DB schema): 30 min      ┐
├─ Agent 2 (Service): 45 min        ├─ Run in parallel
├─ Agent 3 (API): 30 min            │  (max = 45 min)
├─ Agent 4 (Tests): 60 min          │
└─ Agent 5 (Docs): 30 min           ┘

Phase 2 (integration):
└─ Agent 6 (Integration): 30 min

Total: 75 minutes (1.25 hours)
Speedup: 3x faster 🚀
```

---

## 🔄 Communication Protocol

### Master → Transporter
```markdown
Format: Orchestration Plan
Content:
  - Task analysis
  - Agent breakdown
  - Prompts for each agent
  - Execution order
  - Success criteria
  - CodeRabbit commands
```

### Transporter → Master
```markdown
Format: Status Report
Content:
  - Agent completion status (N/M completed)
  - Any errors encountered
  - Files changed summary
  - Ready for next phase? (Yes/No)
  - Questions/blockers
```

### Master → CodeRabbit CLI
```bash
# Review command
coderabbit review [options]

# Report command
coderabbit report [options]
```

### CodeRabbit CLI → Master
```markdown
Format: Quality Report
Content:
  - Code quality score
  - Test coverage analysis
  - Security issues found
  - Performance concerns
  - Recommendations
  - Approval/Rejection status
```

---

## 🚀 Getting Started

### Prerequisites
1. ✅ Cursor installed with Multi-Agent feature enabled
2. ✅ CodeRabbit CLI installed (`npm install -g @coderabbit/cli`)
3. ✅ Git worktrees understanding
4. ✅ This orchestration guide

### Quick Start Checklist

For **Master (Claude Code)**:
- [ ] Analyze task complexity
- [ ] Break down into modules
- [ ] Define agent count & types
- [ ] Write detailed prompts
- [ ] Plan execution phases
- [ ] Define success criteria
- [ ] Prepare CodeRabbit commands

For **Transporter (User)**:
- [ ] Create agents in Cursor
- [ ] Copy prompts to agents
- [ ] Start agents in correct order
- [ ] Monitor progress
- [ ] Report status to Master
- [ ] Run CodeRabbit review
- [ ] Share results with Master

---

## 📝 Example Commands

### CodeRabbit CLI Commands

```bash
# Basic review
coderabbit review

# Review specific files
coderabbit review --path src/modules/analytics

# Review with focus areas
coderabbit review --aspects code_quality,security,performance

# Review branch
coderabbit review --branch feature/analytics

# Generate report
coderabbit report --format markdown --output report.md

# Review with severity filter
coderabbit review --min-severity medium

# Diff review (compare branches)
coderabbit review --base main --compare feature/analytics

# Review with custom rules
coderabbit review --config .coderabbit-rules.yaml
```

### Git Worktree Commands (Auto-handled by Cursor)

```bash
# List worktrees
git worktree list

# Remove worktree (if needed)
git worktree remove path/to/worktree

# Prune stale worktrees
git worktree prune
```

---

## 🎓 Training Exercise

### Exercise 1: Simple Feature (2 Agents)

**Task**: Add email notifications for password reset

**Your turn**: Break this down into 2 parallel agents
- Hint: One for service layer, one for email templates
- Write prompts for each agent
- Plan integration

### Exercise 2: Medium Feature (4 Agents)

**Task**: Implement link expiration feature

**Your turn**: Break this down into 4 parallel agents
- Hint: DB schema, service, API, tests
- Write prompts for each agent
- Plan phases and dependencies

### Exercise 3: Complex Feature (6 Agents)

**Task**: Add team collaboration (share links with team members)

**Your turn**: Break this down into 6 parallel agents
- Hint: DB schema, team service, member service, permissions, API, tests
- Write prompts for each agent
- Map dependencies
- Plan execution order

---

## 📚 Additional Resources

- **Cursor Multi-Agent Docs**: https://cursor.com/changelog#multi-agents
- **CodeRabbit CLI**: https://docs.coderabbit.ai/cli
- **Git Worktrees**: https://git-scm.com/docs/git-worktree
- **Local Automation Guide**: [LOCAL-AUTOMATION-SETUP.md](./LOCAL-AUTOMATION-SETUP.md)

---

**Status**: Orchestration guide complete ✅
**Ready for**: Multi-agent task execution
**Next**: Master analyzes task → Creates orchestration plan → Transporter executes
