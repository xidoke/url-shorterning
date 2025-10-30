/**
 * Analyzer Module
 *
 * Detects inconsistencies in documentation (sprint status, cross-references, etc.)
 */

import fs from "node:fs";
import path from "node:path";

/**
 * Analyze documentation for inconsistencies
 * @param {string} docsDir - Path to docs directory
 * @param {object} options - Options object
 * @returns {Promise<{warnings: Array, info: Array}>}
 */
async function analyzer(docsDir, _options) {
	const warnings = [];
	const info = [];

	// Check 1: Sprint status consistency
	const sprintWarnings = await checkSprintConsistency(docsDir);
	warnings.push(...sprintWarnings);

	// Check 2: ADR cross-references
	const adrWarnings = await checkADRCrossReferences(docsDir);
	warnings.push(...adrWarnings);

	// Check 3: Research → ADR linkage
	const researchWarnings = await checkResearchADRLinks(docsDir);
	warnings.push(...researchWarnings);

	return { warnings, info };
}

/**
 * Check sprint status consistency across docs
 * @param {string} docsDir - Path to docs directory
 * @returns {Promise<Array>} - Array of warnings
 */
async function checkSprintConsistency(docsDir) {
	const warnings = [];

	try {
		// Read current-sprint.md to get actual sprint
		const currentSprintPath = path.join(
			docsDir,
			"planning",
			"current-sprint.md",
		);
		if (!fs.existsSync(currentSprintPath)) {
			return warnings;
		}

		const currentSprintContent = fs.readFileSync(currentSprintPath, "utf-8");

		// Extract sprint number/name
		const sprintMatch = currentSprintContent.match(/Sprint\s+(\d+|[A-Za-z]+)/i);
		if (!sprintMatch) {
			return warnings;
		}

		const actualSprint = sprintMatch[0]; // e.g., "Sprint 3"

		// Check other files for sprint mentions
		const filesToCheck = [
			path.join(docsDir, "../CLAUDE.md"),
			path.join(docsDir, "../README.md"),
			path.join(docsDir, "INDEX.md"),
		];

		for (const file of filesToCheck) {
			if (!fs.existsSync(file)) continue;

			const content = fs.readFileSync(file, "utf-8");
			const relativePath = path.relative(process.cwd(), file);

			// Find all sprint mentions
			const sprintRegex = /Sprint\s+(\d+|[A-Za-z]+)/gi;
			const matches = [...content.matchAll(sprintRegex)];

			for (const match of matches) {
				const mentionedSprint = match[0];
				if (mentionedSprint !== actualSprint) {
					// Could be historical reference, so only warn if it looks like "current sprint"
					const context = content.substring(
						Math.max(0, match.index - 50),
						match.index + 50,
					);
					if (/current|now|active|progress/i.test(context)) {
						const lineNumber = content
							.substring(0, match.index)
							.split("\n").length;
						warnings.push({
							severity: "WARNING",
							message: `Possible sprint status inconsistency: mentions "${mentionedSprint}" but current-sprint.md says "${actualSprint}"`,
							file: relativePath,
							line: lineNumber,
							suggestion: `Verify if this should be "${actualSprint}" or if it's historical context`,
						});
					}
				}
			}
		}
	} catch (_error) {
		// Ignore errors - this is best-effort analysis
	}

	return warnings;
}

/**
 * Check ADR cross-references
 * @param {string} docsDir - Path to docs directory
 * @returns {Promise<Array>} - Array of warnings
 */
async function checkADRCrossReferences(docsDir) {
	const warnings = [];

	try {
		const adrDir = path.join(docsDir, "decisions");
		if (!fs.existsSync(adrDir)) return warnings;

		const adrFiles = fs
			.readdirSync(adrDir)
			.filter((f) => f.endsWith(".md") && f.match(/^\d+/));

		for (const adrFile of adrFiles) {
			const adrPath = path.join(adrDir, adrFile);
			const content = fs.readFileSync(adrPath, "utf-8");
			const relativePath = path.relative(process.cwd(), adrPath);

			// Check if ADR mentions implementation but doesn't link to code
			const implementedRegex = /Status.*Implemented|Implemented in/i;
			if (implementedRegex.test(content)) {
				// Check if there are code file references
				const codeRefRegex = /`[a-z-]+\/.*\.(ts|js|tsx|jsx)`/i;
				if (!codeRefRegex.test(content)) {
					warnings.push({
						severity: "WARNING",
						message: "ADR marked as implemented but no code files referenced",
						file: relativePath,
						suggestion: "Add references to implementation files in ADR",
					});
				}
			}
		}
	} catch (_error) {
		// Ignore errors
	}

	return warnings;
}

/**
 * Check Research → ADR linkage
 * @param {string} docsDir - Path to docs directory
 * @returns {Promise<Array>} - Array of warnings
 */
async function checkResearchADRLinks(docsDir) {
	const warnings = [];

	try {
		const researchDir = path.join(docsDir, "research");
		if (!fs.existsSync(researchDir)) return warnings;

		const researchFiles = fs
			.readdirSync(researchDir)
			.filter(
				(f) => f.endsWith(".md") && f !== "README.md" && f !== "TEMPLATE.md",
			);

		for (const researchFile of researchFiles) {
			const researchPath = path.join(researchDir, researchFile);
			const content = fs.readFileSync(researchPath, "utf-8");
			const relativePath = path.relative(process.cwd(), researchPath);

			// Check status
			const statusMatch = content.match(/Status.*:?\s*(⏳|📊|✅|🚧|❌|📦)/i);
			if (statusMatch) {
				const status = statusMatch[0];

				// If status is "Implemented", should link to ADR
				if (/Implemented|🚧/.test(status)) {
					const adrLinkRegex = /\[ADR-\d+\]/i;
					if (!adrLinkRegex.test(content)) {
						warnings.push({
							severity: "WARNING",
							message: "Research marked as implemented but no ADR linked",
							file: relativePath,
							suggestion: "Link to the ADR that documents the final decision",
						});
					}
				}
			}
		}
	} catch (_error) {
		// Ignore errors
	}

	return warnings;
}

export { analyzer };
