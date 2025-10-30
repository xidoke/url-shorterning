#!/usr/bin/env node
/**
 * DRAFT.md Capacity Checker
 *
 * Validates that DRAFT.md doesn't exceed capacity limits:
 * - Total items: 20 max
 * - High priority: 5 max
 * - Medium priority: 10 max
 * - Low priority: 5 max
 *
 * Exit codes:
 * - 0: All checks passed
 * - 1: Capacity exceeded (fails CI)
 * - 2: File read error
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const DRAFT_PATH = path.join(__dirname, '../docs/planning/DRAFT.md');
const LIMITS = {
  total: 20,
  high: 5,
  medium: 10,
  low: 5,
};

const VERBOSE = process.argv.includes('--verbose') || process.argv.includes('-v');

/**
 * Parse DRAFT.md and extract items by priority
 */
function parseDraftFile(content) {
  const lines = content.split('\n');
  const items = {
    high: [],
    medium: [],
    low: [],
  };

  let currentPriority = null;

  for (const line of lines) {
    // Detect priority sections
    if (line.match(/^##\s+🔴\s+High Priority/i)) {
      currentPriority = 'high';
      continue;
    }
    if (line.match(/^##\s+🟡\s+Medium Priority/i)) {
      currentPriority = 'medium';
      continue;
    }
    if (line.match(/^##\s+🟢\s+Low Priority/i)) {
      currentPriority = 'low';
      continue;
    }

    // Reset currentPriority if we hit another ## section (non-priority)
    if (line.match(/^##\s+/) && !line.match(/Priority/i)) {
      currentPriority = null;
      continue;
    }

    // Detect item (starts with ### followed by [TYPE])
    if (currentPriority && line.match(/^###\s+\[/)) {
      items[currentPriority].push(line);
    }
  }

  return items;
}

/**
 * Check capacity limits
 */
function checkCapacity(items) {
  const counts = {
    high: items.high.length,
    medium: items.medium.length,
    low: items.low.length,
    total: items.high.length + items.medium.length + items.low.length,
  };

  const violations = [];

  // Check total capacity
  if (counts.total > LIMITS.total) {
    violations.push({
      type: 'total',
      current: counts.total,
      limit: LIMITS.total,
      message: `Total items (${counts.total}) exceeds limit (${LIMITS.total})`,
    });
  }

  // Check high priority capacity
  if (counts.high > LIMITS.high) {
    violations.push({
      type: 'high',
      current: counts.high,
      limit: LIMITS.high,
      message: `High priority items (${counts.high}) exceeds limit (${LIMITS.high})`,
    });
  }

  // Check medium priority capacity
  if (counts.medium > LIMITS.medium) {
    violations.push({
      type: 'medium',
      current: counts.medium,
      limit: LIMITS.medium,
      message: `Medium priority items (${counts.medium}) exceeds limit (${LIMITS.medium})`,
    });
  }

  // Check low priority capacity
  if (counts.low > LIMITS.low) {
    violations.push({
      type: 'low',
      current: counts.low,
      limit: LIMITS.low,
      message: `Low priority items (${counts.low}) exceeds limit (${LIMITS.low})`,
    });
  }

  return { counts, violations };
}

/**
 * Generate capacity report
 */
function generateReport(counts, violations) {
  console.log('\n📋 DRAFT.md Capacity Check Report');
  console.log('━'.repeat(50));

  // Summary
  console.log('\n📊 Summary:');
  console.log(`   Total items: ${counts.total}/${LIMITS.total} ${getIndicator(counts.total, LIMITS.total)}`);
  console.log(`   🔴 High:     ${counts.high}/${LIMITS.high} ${getIndicator(counts.high, LIMITS.high)}`);
  console.log(`   🟡 Medium:   ${counts.medium}/${LIMITS.medium} ${getIndicator(counts.medium, LIMITS.medium)}`);
  console.log(`   🟢 Low:      ${counts.low}/${LIMITS.low} ${getIndicator(counts.low, LIMITS.low)}`);

  // Capacity bar
  const totalPercentage = Math.round((counts.total / LIMITS.total) * 100);
  console.log(`\n📈 Capacity: ${totalPercentage}% (${counts.total}/${LIMITS.total})`);
  console.log('   ' + getCapacityBar(totalPercentage));

  // Violations
  if (violations.length > 0) {
    console.log('\n❌ Capacity Violations:');
    for (const violation of violations) {
      console.log(`   • ${violation.message}`);
    }

    console.log('\n💡 Recommendations:');
    console.log('   1. Review and archive completed items');
    console.log('   2. Move low priority items to backlog');
    console.log('   3. Defer non-urgent improvements to next sprint');
    console.log('   4. Create GitHub issues for items that need tracking');
  } else {
    console.log('\n✅ All capacity checks passed!');

    if (counts.total >= LIMITS.total * 0.8) {
      console.log('\n⚠️  Warning: Approaching capacity (80%+)');
      console.log('   Consider grooming DRAFT.md soon to prevent overload.');
    } else if (counts.total >= LIMITS.total * 0.6) {
      console.log('\n💡 Tip: Capacity at 60%+ - good time for weekly grooming.');
    }
  }

  console.log('\n' + '━'.repeat(50));
}

/**
 * Get status indicator
 */
function getIndicator(current, limit) {
  const percentage = current / limit;
  if (percentage > 1) return '❌ (OVER)';
  if (percentage >= 0.8) return '⚠️  (HIGH)';
  if (percentage >= 0.6) return '⚡ (MEDIUM)';
  return '✅ (OK)';
}

/**
 * Get capacity bar visualization
 */
function getCapacityBar(percentage) {
  const barLength = 30;
  const filled = Math.round((percentage / 100) * barLength);
  const empty = barLength - filled;

  let color = '🟢'; // Green
  if (percentage >= 100) color = '🔴'; // Red
  else if (percentage >= 80) color = '🟡'; // Yellow

  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  return `${color} [${bar}] ${percentage}%`;
}

/**
 * Main execution
 */
async function main() {
  try {
    // Read DRAFT.md
    if (!fs.existsSync(DRAFT_PATH)) {
      console.error('❌ Error: DRAFT.md not found at', DRAFT_PATH);
      process.exit(2);
    }

    const content = fs.readFileSync(DRAFT_PATH, 'utf-8');

    // Parse items
    const items = parseDraftFile(content);

    if (VERBOSE) {
      console.log('\n🔍 Parsed items:');
      console.log('   High:', items.high.length);
      console.log('   Medium:', items.medium.length);
      console.log('   Low:', items.low.length);
    }

    // Check capacity
    const { counts, violations } = checkCapacity(items);

    // Generate report
    generateReport(counts, violations);

    // Exit with appropriate code
    if (violations.length > 0) {
      console.log('\n❌ Capacity check failed!');
      process.exit(1);
    }

    console.log('\n✅ Capacity check passed!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (VERBOSE) {
      console.error(error.stack);
    }
    process.exit(2);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { parseDraftFile, checkCapacity };
