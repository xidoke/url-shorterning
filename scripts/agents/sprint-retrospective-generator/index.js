#!/usr/bin/env node

/**
 * sprint-retrospective-generator Agent
 *
 * Automated generation of sprint retrospectives from git history and DRAFT.md.
 *
 * Usage:
 *   node scripts/agents/sprint-retrospective-generator/index.js [options]
 *
 * Options:
 *   --sprint=N       Sprint number (e.g., 3)
 *   --start-date=YYYY-MM-DD  Sprint start date
 *   --end-date=YYYY-MM-DD    Sprint end date
 *   --output=FILE    Output file path
 *   --json           Output as JSON
 *   --verbose        Show detailed output
 *   --help           Show help
 */

import fs from "node:fs";
import path from "node:path";
import { draftParser } from "./lib/draft-parser.js";
import { generator } from "./lib/generator.js";
import { gitAnalyzer } from "./lib/git-analyzer.js";
import { metricsCalculator } from "./lib/metrics-calculator.js";

// Parse CLI arguments
const args = process.argv.slice(2);
const options = {
	verbose: args.includes("--verbose"),
	json: args.includes("--json"),
	sprint:
		args.find((arg) => arg.startsWith("--sprint="))?.split("=")[1] || null,
	startDate:
		args.find((arg) => arg.startsWith("--start-date="))?.split("=")[1] || null,
	endDate:
		args.find((arg) => arg.startsWith("--end-date="))?.split("=")[1] || null,
	output:
		args.find((arg) => arg.startsWith("--output="))?.split("=")[1] || null,
	help: args.includes("--help"),
};

if (options.help) {
	console.log(`
sprint-retrospective-generator Agent

Automated generation of sprint retrospectives from git history and DRAFT.md.

Usage:
  node scripts/agents/sprint-retrospective-generator/index.js [options]

Options:
  --sprint=N       Sprint number (e.g., 3)
  --start-date=YYYY-MM-DD  Sprint start date (required)
  --end-date=YYYY-MM-DD    Sprint end date (default: today)
  --output=FILE    Output file path (default: docs/planning/sprints/sprint-N-retro.md)
  --json           Output as JSON
  --verbose        Show detailed output
  --help           Show this help message

Examples:
  # Generate retrospective for Sprint 3 (Oct 15-30)
  node scripts/agents/sprint-retrospective-generator/index.js \\
    --sprint=3 --start-date=2025-10-15 --end-date=2025-10-30

  # Auto-detect sprint from current-sprint.md
  node scripts/agents/sprint-retrospective-generator/index.js \\
    --start-date=2025-10-15

  # Custom output file
  node scripts/agents/sprint-retrospective-generator/index.js \\
    --sprint=3 --start-date=2025-10-15 --output=custom-retro.md

  # JSON output
  node scripts/agents/sprint-retrospective-generator/index.js \\
    --sprint=3 --start-date=2025-10-15 --json
`);
	process.exit(0);
}

// Main execution
(async () => {
	const startTime = Date.now();

	if (!options.json) {
		console.log("🔍 sprint-retrospective-generator Agent");
		console.log("=".repeat(50));
		console.log();
	}

	try {
		// Validate required parameters
		if (!options.startDate) {
			throw new Error("--start-date is required. Use --help for usage.");
		}

		// Default end date to today
		if (!options.endDate) {
			options.endDate = new Date().toISOString().split("T")[0];
		}

		// Auto-detect sprint number if not provided
		if (!options.sprint) {
			const currentSprintPath = path.join(
				process.cwd(),
				"docs",
				"planning",
				"current-sprint.md",
			);
			if (fs.existsSync(currentSprintPath)) {
				const content = fs.readFileSync(currentSprintPath, "utf-8");
				const match = content.match(/Sprint\s+(\d+)/i);
				if (match) {
					options.sprint = match[1];
				}
			}
		}

		if (!options.sprint) {
			throw new Error(
				"Could not detect sprint number. Use --sprint=N explicitly.",
			);
		}

		if (!options.json && options.verbose) {
			console.log(
				`📅 Sprint ${options.sprint}: ${options.startDate} to ${options.endDate}`,
			);
			console.log();
		}

		// Step 1: Analyze git history
		if (!options.json && options.verbose)
			console.log("📊 Analyzing git history...");
		const gitData = await gitAnalyzer(
			options.startDate,
			options.endDate,
			options,
		);

		// Step 2: Parse DRAFT.md
		if (!options.json && options.verbose) console.log("📋 Parsing DRAFT.md...");
		const draftData = await draftParser(options);

		// Step 3: Calculate metrics
		if (!options.json && options.verbose)
			console.log("📈 Calculating metrics...");
		const metrics = await metricsCalculator(gitData, draftData, options);

		// Step 4: Generate retrospective
		if (!options.json && options.verbose)
			console.log("✍️  Generating retrospective...");
		const retrospective = await generator(gitData, draftData, metrics, options);

		// Output results
		const endTime = Date.now();
		const duration = ((endTime - startTime) / 1000).toFixed(2);

		if (options.json) {
			console.log(
				JSON.stringify(
					{
						...retrospective,
						metrics,
						duration: `${duration}s`,
					},
					null,
					2,
				),
			);
		} else {
			// Save to file
			const outputPath =
				options.output ||
				path.join(
					process.cwd(),
					"docs",
					"planning",
					"sprints",
					`sprint-${options.sprint}-retro.md`,
				);

			// Ensure directory exists
			const outputDir = path.dirname(outputPath);
			if (!fs.existsSync(outputDir)) {
				fs.mkdirSync(outputDir, { recursive: true });
			}

			fs.writeFileSync(outputPath, retrospective.content, "utf-8");

			console.log();
			console.log("=".repeat(50));
			console.log("✅ Sprint Retrospective Generated");
			console.log("=".repeat(50));
			console.log();
			console.log(`Sprint: ${options.sprint}`);
			console.log(`Period: ${options.startDate} to ${options.endDate}`);
			console.log(`Duration: ${duration}s`);
			console.log();
			console.log(`Output: ${outputPath}`);
			console.log();
			console.log("Summary:");
			console.log(`  Commits: ${metrics.commits.total}`);
			console.log(`  Files changed: ${metrics.files.total}`);
			console.log(`  Lines added: +${metrics.lines.added}`);
			console.log(`  Lines removed: -${metrics.lines.removed}`);
			console.log(`  DRAFT.md items: ${draftData.items.length}`);
			console.log();
			console.log("=".repeat(50));
		}

		process.exit(0);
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
