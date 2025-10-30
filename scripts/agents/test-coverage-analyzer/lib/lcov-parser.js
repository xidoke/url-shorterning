/**
 * LCOV Parser Module
 *
 * Parses Jest coverage reports (lcov format) and extracts coverage data.
 */

import fs from "node:fs";
import path from "node:path";

/**
 * Parse lcov coverage report
 * @param {string} coverageDir - Path to coverage directory
 * @param {object} options - Options object
 * @returns {Promise<{overallCoverage: number, files: Array}>}
 */
async function lcovParser(coverageDir, _options) {
	const lcovPath = path.join(coverageDir, "lcov.info");

	if (!fs.existsSync(lcovPath)) {
		throw new Error(
			`lcov.info not found at ${lcovPath}. Run "pnpm test:cov" first.`,
		);
	}

	const lcovContent = fs.readFileSync(lcovPath, "utf-8");
	const files = parseLcovContent(lcovContent);

	// Calculate overall coverage
	let totalLines = 0;
	let coveredLines = 0;

	for (const file of files) {
		totalLines += file.lines.total;
		coveredLines += file.lines.covered;
	}

	const overallCoverage =
		totalLines > 0 ? (coveredLines / totalLines) * 100 : 0;

	return {
		overallCoverage,
		files,
		timestamp: new Date().toISOString(),
	};
}

/**
 * Parse lcov content into structured data
 * @param {string} content - lcov.info content
 * @returns {Array} - Array of file coverage data
 */
function parseLcovContent(content) {
	const files = [];
	const lines = content.split("\n");
	let currentFile = null;

	for (const line of lines) {
		if (line.startsWith("SF:")) {
			// Start of file
			const filePath = line.substring(3);
			currentFile = {
				path: filePath,
				lines: {
					total: 0,
					covered: 0,
					details: [],
				},
				functions: {
					total: 0,
					covered: 0,
					details: [],
				},
				branches: {
					total: 0,
					covered: 0,
				},
			};
		} else if (line.startsWith("FN:")) {
			// Function definition: FN:<line>,<function_name>
			const parts = line.substring(3).split(",");
			if (currentFile && parts.length >= 2) {
				currentFile.functions.details.push({
					line: Number.parseInt(parts[0], 10),
					name: parts.slice(1).join(","),
					covered: false,
				});
				currentFile.functions.total++;
			}
		} else if (line.startsWith("FNDA:")) {
			// Function hit count: FNDA:<count>,<function_name>
			const parts = line.substring(5).split(",");
			if (currentFile && parts.length >= 2) {
				const count = Number.parseInt(parts[0], 10);
				const functionName = parts.slice(1).join(",");

				// Find function and mark as covered if hit > 0
				const func = currentFile.functions.details.find(
					(f) => f.name === functionName,
				);
				if (func && count > 0) {
					func.covered = true;
					currentFile.functions.covered++;
				}
			}
		} else if (line.startsWith("DA:")) {
			// Line coverage: DA:<line>,<hit_count>
			const parts = line.substring(3).split(",");
			if (currentFile && parts.length >= 2) {
				const lineNumber = Number.parseInt(parts[0], 10);
				const hitCount = Number.parseInt(parts[1], 10);

				currentFile.lines.details.push({
					line: lineNumber,
					hitCount,
				});

				currentFile.lines.total++;
				if (hitCount > 0) {
					currentFile.lines.covered++;
				}
			}
		} else if (line.startsWith("BRF:")) {
			// Branches found
			if (currentFile) {
				currentFile.branches.total = Number.parseInt(line.substring(4), 10);
			}
		} else if (line.startsWith("BRH:")) {
			// Branches hit
			if (currentFile) {
				currentFile.branches.covered = Number.parseInt(line.substring(4), 10);
			}
		} else if (line.startsWith("end_of_record")) {
			// End of file record
			if (currentFile) {
				// Calculate file coverage percentage
				currentFile.coverage =
					currentFile.lines.total > 0
						? (currentFile.lines.covered / currentFile.lines.total) * 100
						: 0;

				files.push(currentFile);
				currentFile = null;
			}
		}
	}

	return files;
}

export { lcovParser };
