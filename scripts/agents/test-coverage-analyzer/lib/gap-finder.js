/**
 * Gap Finder Module
 *
 * Identifies files and functions with coverage below threshold.
 */

import path from "node:path";

/**
 * Find test gaps
 * @param {object} coverageData - Coverage data from lcov parser
 * @param {object} options - Options object with threshold
 * @returns {Promise<Array>} - Array of gaps
 */
async function gapFinder(coverageData, options) {
	const gaps = [];
	const threshold = options.threshold || 80;

	for (const file of coverageData.files) {
		// Skip files in node_modules or test files
		if (
			file.path.includes("node_modules") ||
			file.path.includes(".spec.") ||
			file.path.includes(".test.")
		) {
			continue;
		}

		// Check if file coverage is below threshold
		if (file.coverage < threshold) {
			const gap = {
				file: path.relative(process.cwd(), file.path),
				coverage: file.coverage,
				lines: file.lines,
				functions: file.functions,
				branches: file.branches,
				untestedFunctions: [],
				untestedMethods: [],
			};

			// Find untested functions/methods
			for (const func of file.functions.details) {
				if (!func.covered) {
					const methodName = func.name;
					gap.untestedFunctions.push({
						name: methodName,
						line: func.line,
					});

					// Simplified method name (remove complex parts)
					const simpleName = methodName.split(".").pop() || methodName;
					gap.untestedMethods.push(simpleName);
				}
			}

			gaps.push(gap);
		}
	}

	return gaps;
}

export { gapFinder };
