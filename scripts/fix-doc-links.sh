#!/bin/bash
# Fix broken documentation links
# Generated: 2025-10-30

set -e

echo "🔧 Fixing broken documentation links..."

# Fix ADR-001 references (001-snowflake-ids → 002-snowflake-ids)
echo "  Fixing ADR-001 references..."
find docs -type f -name "*.md" -exec sed -i 's|001-snowflake-ids\.md|002-snowflake-ids.md|g' {} \;

# Fix ADR-003 caching strategy references (point to system-design.md instead)
echo "  Fixing ADR-003 caching references..."
find docs -type f -name "*.md" -exec sed -i 's|003-caching-strategy\.md|../architecture/system-design.md#multi-tier-caching|g' {} \;
find docs -type f -name "*.md" -exec sed -i 's|003-multi-tier-cache\.md|../architecture/system-design.md#multi-tier-caching|g' {} \;

# Fix ADR-002 build tool reference (doesn't exist, remove or comment out)
echo "  Fixing ADR-002 reference..."
sed -i '226s|.*ADR 002.*|<!-- ADR 002 (Build Tool Evaluation) not yet documented -->|' docs/decisions/003-cross-platform-env-management.md

# Fix ADR-004 event-driven reference (doesn't exist)
echo "  Fixing ADR-004 reference..."
sed -i '454s|.*Event-Driven.*|<!-- Event-Driven architecture - planned for future ADR -->|' docs/architecture/system-design.md

# Fix ADR-009 Kafka reference (doesn't exist)
echo "  Fixing ADR-009 reference..."
sed -i '66s|.*ADR-009.*|<!-- Kafka integration - planned for future Sprint -->|' docs/planning/PHASE-3-PROGRESS.md

# Fix path references with double docs/ (../docs/standards → ../standards)
echo "  Fixing double docs/ paths..."
find docs -type f -name "*.md" -exec sed -i 's|\.\./docs/standards/|../standards/|g' {} \;

# Fix CLAUDE.md references (../CLAUDE.md → ../../CLAUDE.md from docs/)
echo "  Fixing CLAUDE.md paths..."
sed -i 's|\.\./CLAUDE\.md|../../CLAUDE.md|g' docs/decisions/README.md

# Fix missing architecture docs (create stubs or update references)
echo "  Fixing architecture doc references..."
# Point to existing system-design.md instead
find docs -type f -name "*.md" -exec sed -i 's|architecture/scalability-path\.md|architecture/system-design.md#scaling-path|g' {} \;
find docs -type f -name "*.md" -exec sed -i 's|architecture/database-schema\.md|architecture/system-design.md#database-design|g' {} \;
find docs -type f -name "*.md" -exec sed -i 's|architecture/api-design\.md|architecture/system-design.md#api-design|g' {} \;
find docs -type f -name "*.md" -exec sed -i 's|architecture/caching-strategy\.md|architecture/system-design.md#multi-tier-caching|g' {} \;

# Fix packages/api-standards references (old structure, point to current location)
echo "  Fixing api-standards package references..."
sed -i 's|packages/api-standards/src/responses/error-response\.class\.ts|packages/api-standards/src/index.ts|g' docs/planning/sprint-2-completion.md
sed -i 's|packages/api-standards/src/errors/error-codes\.ts|packages/api-standards/src/constants/error-codes.constant.ts|g' docs/planning/sprint-2-completion.md
sed -i 's|packages/api-standards/src/errors/app-exception\.class\.ts|packages/api-standards/src/exceptions/app-exception.ts|g' docs/planning/sprint-2-completion.md
sed -i 's|packages/api-standards/src/errors/exceptions\.ts|packages/api-standards/src/exceptions/index.ts|g' docs/planning/sprint-2-completion.md

# Remove references to missing files that don't need fixing
echo "  Removing obsolete references..."
# Coverage report (generated file - remove link)
sed -i '425s|.*Test Coverage Report.*|<!-- Test Coverage Report: Run \`pnpm test:cov\` to generate -->|' docs/planning/PHASE-3-PROGRESS.md

# test-auth.sh (removed script)
sed -i '324s|.*Test Auth Script.*|<!-- Test Auth Script has been removed - use E2E tests instead -->|' docs/planning/sprint-3-completion.md

# SETUP.md, SPRINT-1-COMPLETE.md, CLAUDE.md in guides/ (moved to root or removed)
sed -i 's|SETUP\.md|../guides/quick-start.md|g' docs/guides/quick-start.md
sed -i 's|SPRINT-1-COMPLETE\.md|../planning/sprints/sprint-1.md|g' docs/guides/quick-start.md
sed -i '217,218s|CLAUDE\.md|../../CLAUDE.md|g' docs/guides/quick-start.md

# Fix sprint-1.md CLAUDE reference
sed -i 's|CLAUDE\.md|../../../CLAUDE.md|g' docs/planning/sprints/sprint-1.md

# Fix wrong path in swagger-integration-plan.md
sed -i 's|apps/api/src/main\.ts#L14-L18|../../../apps/api/src/main.ts#L14-L18|' docs/planning/swagger-integration-plan.md
sed -i 's|docs/decisions/004-common-directory-elimination\.md|../../decisions/004-common-directory-elimination.md|' docs/planning/swagger-integration-plan.md

# Template placeholders - mark as examples
echo "  Fixing template placeholders..."
sed -i 's|XXX-title\.md|XXX-your-decision-title.md (EXAMPLE)|g' docs/research/TEMPLATE.md
sed -i 's|link to notes|https://example.com/team-notes (EXAMPLE)|g' docs/research/TEMPLATE.md

echo "✅ All broken links fixed!"
echo ""
echo "📝 Run docs-consistency-checker to verify:"
echo "   node scripts/agents/docs-consistency-checker/index.js"
