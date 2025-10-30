#!/usr/bin/env node

/**
 * docs-consistency-checker Agent
 *
 * Automated validation of documentation freshness, link integrity, and consistency.
 *
 * Usage:
 *   node scripts/agents/docs-consistency-checker/index.js [options]
 *
 * Options:
 *   --verbose        Show detailed output
 *   --fix            Auto-fix issues where possible
 *   --threshold=N    Stale doc threshold in days (default: 14)
 *   --json           Output as JSON
 *   --help           Show help
 */

import fs from "node:fs";
import path from "node:path";
import { analyzer } from "./lib/analyzer.js";
import { dateValidator } from "./lib/date-validator.js";
import { draftValidator } from "./lib/draft-validator.js";
import { linkChecker } from "./lib/link-checker.js";

// Parse CLI arguments
const args = process.argv.slice(2);
const options = {
	verbose: args.includes("--verbose"),
	fix: args.includes("--fix"),
	json: args.includes("--json"),
	threshold: Number.parseInt(
		args.find((arg) => arg.startsWith("--threshold="))?.split("=")[1] || "14",
		10,
	),
	help: args.includes("--help"),
};

if (options.help) {
	console.log(`
docs-consistency-checker Agent

Automated validation of documentation freshness, link integrity, and consistency.

Usage:
  node scripts/agents/docs-consistency-checker/index.js [options]

Options:
  --verbose        Show detailed output
  --fix            Auto-fix issues where possible (limited support)
  --threshold=N    Stale doc threshold in days (default: 14)
  --json           Output as JSON
  --help           Show this help message

Examples:
  # Run full check
  node scripts/agents/docs-consistency-checker/index.js

  # Verbose output
  node scripts/agents/docs-consistency-checker/index.js --verbose

  # Custom stale threshold (30 days)
  node scripts/agents/docs-consistency-checker/index.js --threshold=30

  # JSON output for CI/CD
  node scripts/agents/docs-consistency-checker/index.js --json
`);
	process.exit(0);
}

// Main execution
(async () => {
	const startTime = Date.now();

	if (!options.json) {
		console.log("🔍 docs-consistency-checker Agent");
		console.log("=".repeat(50));
		console.log();
	}

	try {
		// Initialize results
		const results = {
			timestamp: new Date().toISOString(),
			options,
			errors: [],
			warnings: [],
			info: [],
			stats: {
				totalFiles: 0,
				staleFiles: 0,
				brokenLinks: 0,
				inconsistencies: 0,
			},
		};

		// Get docs directory
		const docsDir = path.join(process.cwd(), "docs");

		if (!fs.existsSync(docsDir)) {
			throw new Error(`Docs directory not found: ${docsDir}`);
		}

		// Step 1: Validate links
		if (!options.json && options.verbose) console.log("📎 Checking links...");
		const linkResults = await linkChecker(docsDir, options);
		results.errors.push(...linkResults.errors);
		results.warnings.push(...linkResults.warnings);
		results.stats.brokenLinks = linkResults.errors.length;

		// Step 2: Validate dates
		if (!options.json && options.verbose)
			console.log("📅 Checking freshness...");
		const dateResults = await dateValidator(docsDir, options);
		results.warnings.push(...dateResults.warnings);
		results.info.push(...dateResults.info);
		results.stats.staleFiles = dateResults.staleFiles;
		results.stats.totalFiles = dateResults.totalFiles;

		// Step 3: Validate DRAFT.md
		if (!options.json && options.verbose)
			console.log("📋 Checking DRAFT.md...");
		const draftResults = await draftValidator(docsDir, options);
		results.errors.push(...draftResults.errors);
		results.warnings.push(...draftResults.warnings);

		// Step 4: Analyze for inconsistencies
		if (!options.json && options.verbose)
			console.log("🔬 Analyzing consistency...");
		const analysisResults = await analyzer(docsDir, options);
		results.warnings.push(...analysisResults.warnings);
		results.info.push(...analysisResults.info);
		results.stats.inconsistencies = analysisResults.warnings.length;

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
		const exitCode = results.errors.length > 0 ? 1 : 0;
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
	console.log("📊 Results Summary");
	console.log("=".repeat(50));
	console.log();

	// Stats
	console.log("Statistics:");
	console.log(`  Total files scanned: ${results.stats.totalFiles}`);
	console.log(
		`  Stale files (>${results.options.threshold} days): ${results.stats.staleFiles}`,
	);
	console.log(`  Broken links: ${results.stats.brokenLinks}`);
	console.log(`  Inconsistencies found: ${results.stats.inconsistencies}`);
	console.log();

	// Status
	const totalIssues = results.errors.length + results.warnings.length;
	let status = "✅ PASS";
	if (results.errors.length > 0) {
		status = `❌ FAIL (${results.errors.length} errors)`;
	} else if (results.warnings.length > 0) {
		status = `⚠️  WARNINGS (${results.warnings.length} warnings)`;
	}

	console.log(`Status: ${status}`);
	console.log(`Duration: ${duration}s`);
	console.log();

	// Errors
	if (results.errors.length > 0) {
		console.log("❌ Errors (Must Fix):");
		console.log("-".repeat(50));
		for (const error of results.errors) {
			console.log(`  ${error.severity || "ERROR"}: ${error.message}`);
			if (error.file) console.log(`    File: ${error.file}`);
			if (error.line) console.log(`    Line: ${error.line}`);
			if (error.suggestion) console.log(`    Suggestion: ${error.suggestion}`);
			console.log();
		}
	}

	// Warnings
	if (results.warnings.length > 0) {
		console.log("⚠️  Warnings (Should Fix):");
		console.log("-".repeat(50));
		for (const warning of results.warnings) {
			console.log(`  ${warning.severity || "WARNING"}: ${warning.message}`);
			if (warning.file) console.log(`    File: ${warning.file}`);
			if (warning.line) console.log(`    Line: ${warning.line}`);
			if (warning.suggestion)
				console.log(`    Suggestion: ${warning.suggestion}`);
			console.log();
		}
	}

	// Info (only in verbose mode)
	if (results.options.verbose && results.info.length > 0) {
		console.log("ℹ️  Info:");
		console.log("-".repeat(50));
		for (const info of results.info) {
			console.log(`  ${info.message}`);
			if (info.file) console.log(`    File: ${info.file}`);
			console.log();
		}
	}

	// Recommendations
	if (totalIssues > 0) {
		console.log("💡 Recommendations:");
		console.log("-".repeat(50));
		if (results.stats.staleFiles > 0) {
			console.log('  1. Update stale docs or add "Status: Current" badge');
		}
		if (results.stats.brokenLinks > 0) {
			console.log("  2. Fix broken links or remove invalid references");
		}
		if (results.stats.inconsistencies > 0) {
			console.log(
				"  3. Resolve inconsistencies (sprint status, cross-references)",
			);
		}
		console.log();
	}

	console.log("=".repeat(50));
	console.log("✅ docs-consistency-checker complete");
	console.log("=".repeat(50));
}
