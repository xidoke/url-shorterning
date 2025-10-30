/**
 * DRAFT.md Validator Module
 *
 * Validates DRAFT.md format, capacity, and freshness.
 */

import fs from "node:fs";
import path from "node:path";

/**
 * Validate DRAFT.md
 * @param {string} docsDir - Path to docs directory
 * @param {object} options - Options object
 * @returns {Promise<{errors: Array, warnings: Array}>}
 */
async function draftValidator(docsDir, _options) {
	const errors = [];
	const warnings = [];

	const draftPath = path.join(docsDir, "planning", "DRAFT.md");

	if (!fs.existsSync(draftPath)) {
		errors.push({
			severity: "ERROR",
			message: "DRAFT.md not found",
			file: "docs/planning/DRAFT.md",
			suggestion: "Create DRAFT.md using the specification in ADR-008",
		});
		return { errors, warnings };
	}

	const content = fs.readFileSync(draftPath, "utf-8");

	// Check 1: Validate header format
	const headerRegex = />\s*\*\*Last Groomed\*\*:?\s*(\d{4}-\d{2}-\d{2})/i;
	const headerMatch = content.match(headerRegex);

	if (!headerMatch) {
		warnings.push({
			severity: "WARNING",
			message: 'DRAFT.md missing "Last Groomed" date in header',
			file: "docs/planning/DRAFT.md",
			suggestion: 'Add "**Last Groomed**: YYYY-MM-DD" to header',
		});
	} else {
		// Check if groomed recently (weekly - within 7 days)
		const groomedDate = new Date(headerMatch[1]);
		const daysSinceGroomed = Math.floor(
			(Date.now() - groomedDate.getTime()) / (24 * 60 * 60 * 1000),
		);

		if (daysSinceGroomed > 7) {
			warnings.push({
				severity: "WARNING",
				message: `DRAFT.md not groomed recently (${daysSinceGroomed} days ago)`,
				file: "docs/planning/DRAFT.md",
				suggestion: "Weekly grooming recommended - review and update DRAFT.md",
			});
		}
	}

	// Check 2: Validate capacity (total items <= 20)
	const totalItemsRegex = />\s*\*\*Total Items\*\*:?\s*(\d+)\/20/i;
	const totalMatch = content.match(totalItemsRegex);

	if (totalMatch) {
		const totalItems = Number.parseInt(totalMatch[1], 10);

		if (totalItems > 20) {
			errors.push({
				severity: "ERROR",
				message: `DRAFT.md over capacity (${totalItems}/20 items)`,
				file: "docs/planning/DRAFT.md",
				suggestion:
					"Groom DRAFT.md - move items to backlog, resolve, or archive",
			});
		} else if (totalItems > 15) {
			warnings.push({
				severity: "WARNING",
				message: `DRAFT.md approaching capacity (${totalItems}/20 items)`,
				file: "docs/planning/DRAFT.md",
				suggestion: "Consider grooming soon to prevent overflow",
			});
		}
	} else {
		warnings.push({
			severity: "WARNING",
			message: 'DRAFT.md missing "Total Items: N/20" in header',
			file: "docs/planning/DRAFT.md",
			suggestion: 'Add "**Total Items**: N/20" to header',
		});
	}

	// Check 3: Validate priority distribution
	const highPriorityRegex = /##\s*🔴\s*High Priority/i;
	const mediumPriorityRegex = /##\s*🟡\s*Medium Priority/i;
	const lowPriorityRegex = /##\s*🟢\s*Low Priority/i;

	if (!highPriorityRegex.test(content)) {
		warnings.push({
			severity: "WARNING",
			message: 'DRAFT.md missing "High Priority" section',
			file: "docs/planning/DRAFT.md",
			suggestion: 'Add "## 🔴 High Priority (Max 5 items)" section',
		});
	}

	if (!mediumPriorityRegex.test(content)) {
		warnings.push({
			severity: "WARNING",
			message: 'DRAFT.md missing "Medium Priority" section',
			file: "docs/planning/DRAFT.md",
			suggestion: 'Add "## 🟡 Medium Priority (Max 10 items)" section',
		});
	}

	if (!lowPriorityRegex.test(content)) {
		warnings.push({
			severity: "WARNING",
			message: 'DRAFT.md missing "Low Priority" section',
			file: "docs/planning/DRAFT.md",
			suggestion: 'Add "## 🟢 Low Priority / Research (Max 5 items)" section',
		});
	}

	// Check 4: Count items per priority (very rough - counts ### headings)
	const highSection = content.match(
		/##\s*🔴\s*High Priority([\s\S]*?)(?=##|$)/i,
	);
	const mediumSection = content.match(
		/##\s*🟡\s*Medium Priority([\s\S]*?)(?=##|$)/i,
	);
	const lowSection = content.match(/##\s*🟢\s*Low Priority([\s\S]*?)(?=##|$)/i);

	if (highSection) {
		const highItems = (highSection[1].match(/###\s*\[/g) || []).length;
		if (highItems > 5) {
			warnings.push({
				severity: "WARNING",
				message: `High Priority section over capacity (${highItems}/5 items)`,
				file: "docs/planning/DRAFT.md",
				suggestion: "Move items to Medium/Low priority or resolve them",
			});
		}
	}

	if (mediumSection) {
		const mediumItems = (mediumSection[1].match(/###\s*\[/g) || []).length;
		if (mediumItems > 10) {
			warnings.push({
				severity: "WARNING",
				message: `Medium Priority section over capacity (${mediumItems}/10 items)`,
				file: "docs/planning/DRAFT.md",
				suggestion: "Move items to Low priority or resolve them",
			});
		}
	}

	if (lowSection) {
		const lowItems = (lowSection[1].match(/###\s*\[/g) || []).length;
		if (lowItems > 5) {
			warnings.push({
				severity: "WARNING",
				message: `Low Priority section over capacity (${lowItems}/5 items)`,
				file: "docs/planning/DRAFT.md",
				suggestion: "Archive or resolve low-priority items",
			});
		}
	}

	return { errors, warnings };
}

export { draftValidator };
