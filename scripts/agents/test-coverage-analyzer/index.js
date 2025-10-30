#!/usr/bin/env node

/**
 * test-coverage-analyzer Agent
 *
 * Automated identification of test gaps and coverage improvement suggestions.
 *
 * Usage:
 *   node scripts/agents/test-coverage-analyzer/index.js [options]
 *
 * Options:
 *   --threshold=N    Coverage threshold (default: 80)
 *   --priority=LEVEL Filter by priority (HIGH, MEDIUM, LOW)
 *   --generate-stubs Generate test skeletons
 *   --json           Output as JSON
 *   --verbose        Show detailed output
 *   --help           Show help
 */

import fs from "node:fs";
import path from "node:path";
import { gapFinder } from "./lib/gap-finder.js";
import { lcovParser } from "./lib/lcov-parser.js";
import { prioritizer } from "./lib/prioritizer.js";
import { stubGenerator } from "./lib/stub-generator.js";

// Parse CLI arguments
const args = process.argv.slice(2);
const options = {
	verbose: args.includes("--verbose"),
	json: args.includes("--json"),
	generateStubs: args.includes("--generate-stubs"),
	threshold: Number.parseInt(
		args.find((arg) => arg.startsWith("--threshold="))?.split("=")[1] || "80",
		10,
	),
	priority:
		args
			.find((arg) => arg.startsWith("--priority="))
			?.split("=")[1]
			?.toUpperCase() || null,
	help: args.includes("--help"),
};

if (options.help) {
	console.log(`
test-coverage-analyzer Agent

Automated identification of test gaps and coverage improvement suggestions.

Usage:
  node scripts/agents/test-coverage-analyzer/index.js [options]

Options:
  --threshold=N    Coverage threshold percentage (default: 80)
  --priority=LEVEL Filter by priority: HIGH, MEDIUM, LOW (default: all)
  --generate-stubs Generate test skeleton code
  --json           Output as JSON
  --verbose        Show detailed output
  --help           Show this help message

Examples:
  # Run full analysis
  node scripts/agents/test-coverage-analyzer/index.js

  # Custom threshold (85%)
  node scripts/agents/test-coverage-analyzer/index.js --threshold=85

  # High priority gaps only
  node scripts/agents/test-coverage-analyzer/index.js --priority=HIGH

  # Generate test stubs
  node scripts/agents/test-coverage-analyzer/index.js --generate-stubs

  # JSON output for CI/CD
  node scripts/agents/test-coverage-analyzer/index.js --json

Prerequisites:
  - Run Jest with coverage first: pnpm test:cov
  - Coverage reports must be in coverage/ directory
`);
	process.exit(0);
}

// Main execution
(async () => {
	const startTime = Date.now();

	if (!options.json) {
		console.log("🔍 test-coverage-analyzer Agent");
		console.log("=".repeat(50));
		console.log();
	}

	try {
		// Initialize results
		const results = {
			timestamp: new Date().toISOString(),
			options,
			overallCoverage: 0,
			filesAnalyzed: 0,
			filesBelowThreshold: 0,
			gaps: [],
			stats: {
				high: 0,
				medium: 0,
				low: 0,
			},
		};

		// Check coverage directory exists
		// Try apps/api/coverage first (monorepo structure), fall back to coverage
		let coverageDir = path.join(process.cwd(), "apps/api/coverage");
		if (!fs.existsSync(coverageDir)) {
			coverageDir = path.join(process.cwd(), "coverage");
			if (!fs.existsSync(coverageDir)) {
				throw new Error(
					'Coverage directory not found. Run "pnpm test:cov" first to generate coverage reports.',
				);
			}
		}

		// Step 1: Parse lcov coverage report
		if (!options.json && options.verbose)
			console.log("📊 Parsing coverage reports...");
		const coverageData = await lcovParser(coverageDir, options);
		results.overallCoverage = coverageData.overallCoverage;
		results.filesAnalyzed = coverageData.files.length;

		// Step 2: Find gaps (files/functions with low coverage)
		if (!options.json && options.verbose)
			console.log("🔎 Finding test gaps...");
		const gaps = await gapFinder(coverageData, options);
		results.filesBelowThreshold = gaps.length;

		// Step 3: Prioritize gaps
		if (!options.json && options.verbose)
			console.log("📈 Prioritizing gaps...");
		const prioritizedGaps = await prioritizer(gaps, options);
		results.gaps = prioritizedGaps;

		// Count by priority
		for (const gap of prioritizedGaps) {
			if (gap.priority === "HIGH") results.stats.high++;
			else if (gap.priority === "MEDIUM") results.stats.medium++;
			else results.stats.low++;
		}

		// Step 4: Generate test stubs (if requested)
		if (options.generateStubs) {
			if (!options.json && options.verbose)
				console.log("🔨 Generating test stubs...");
			const stubs = await stubGenerator(prioritizedGaps, options);
			results.stubsGenerated = stubs.files.length;
			results.stubsPath = stubs.outputPath;
		}

		// Output results
		const endTime = Date.now();
		const duration = ((endTime - startTime) / 1000).toFixed(2);

		if (options.json) {
			console.log(
				JSON.stringify({ ...results, duration: `${duration}s` }, null, 2),
			);
		} else {
			printResults(results, duration);
		}

		// Exit code based on results
		// Fail if coverage below threshold
		const exitCode = results.overallCoverage < options.threshold ? 1 : 0;
		process.exit(exitCode);
	} catch (error) {
		if (options.json) {
			console.error(
				JSON.stringify({ error: error.message, stack: error.stack }, null, 2),
			);
		} else {
			console.error("❌ Error:", error.message);
			if (options.verbose) {
				console.error(error.stack);
			}
		}
		process.exit(1);
	}
})();

/**
 * Print results in human-readable format
 */
function printResults(results, duration) {
	console.log();
	console.log("=".repeat(50));
	console.log("📊 Test Coverage Analysis");
	console.log("=".repeat(50));
	console.log();

	// Overall stats
	console.log("Overall Coverage:");
	const coverageColor =
		results.overallCoverage >= results.options.threshold ? "✅" : "❌";
	console.log(
		`  ${coverageColor} ${results.overallCoverage.toFixed(1)}% (Target: ${results.options.threshold}%)`,
	);
	console.log(`  Files analyzed: ${results.filesAnalyzed}`);
	console.log(`  Files below threshold: ${results.filesBelowThreshold}`);
	console.log();

	// Status
	let status = "✅ PASS";
	if (results.overallCoverage < results.options.threshold) {
		status = `❌ FAIL (Coverage below ${results.options.threshold}%)`;
	} else if (results.filesBelowThreshold > 0) {
		status = `⚠️  WARNING (${results.filesBelowThreshold} files below threshold)`;
	}

	console.log(`Status: ${status}`);
	console.log(`Duration: ${duration}s`);
	console.log();

	// Gaps by priority
	if (results.gaps.length > 0) {
		console.log("Test Gaps by Priority:");
		console.log(`  🔴 High:   ${results.stats.high} gaps`);
		console.log(`  🟡 Medium: ${results.stats.medium} gaps`);
		console.log(`  🟢 Low:    ${results.stats.low} gaps`);
		console.log();

		// Show detailed gaps
		const _gapsToShow = results.options.priority
			? results.gaps.filter((g) => g.priority === results.options.priority)
			: results.gaps.slice(0, 10); // Show top 10

		console.log("Critical Gaps (High Priority):");
		console.log("-".repeat(50));

		const highPriorityGaps = results.gaps.filter((g) => g.priority === "HIGH");
		if (highPriorityGaps.length === 0) {
			console.log("  None! ✅");
		} else {
			for (const gap of highPriorityGaps.slice(0, 5)) {
				console.log(`  ${gap.file}`);
				console.log(`    Coverage: ${gap.coverage.toFixed(1)}%`);
				if (gap.untestedMethods?.length > 0) {
					console.log(
						`    Untested: ${gap.untestedMethods.slice(0, 3).join(", ")}`,
					);
				}
				console.log(`    Reason: ${gap.reason}`);
				console.log();
			}
		}

		if (results.gaps.length > 5) {
			console.log(`  ... and ${results.gaps.length - 5} more gaps`);
			console.log();
		}
	}

	// Stubs generated
	if (results.stubsGenerated) {
		console.log("✨ Test Stubs Generated:");
		console.log("-".repeat(50));
		console.log(`  Files: ${results.stubsGenerated}`);
		console.log(`  Location: ${results.stubsPath}`);
		console.log();
	}

	// Recommendations
	if (results.filesBelowThreshold > 0) {
		console.log("💡 Recommendations:");
		console.log("-".repeat(50));
		console.log("  1. Focus on high-priority gaps first (critical services)");
		console.log("  2. Use --generate-stubs to create test skeletons");
		console.log("  3. Add integration tests for complex workflows");
		console.log("  4. Review testing documentation: docs/testing/README.md");
		console.log();
	}

	console.log("=".repeat(50));
	console.log("✅ test-coverage-analyzer complete");
	console.log("=".repeat(50));
}
