/**
 * DRAFT Parser Module
 *
 * Parses DRAFT.md to extract sprint-related items.
 */

import fs from "node:fs";
import path from "node:path";

/**
 * Parse DRAFT.md
 * @param {object} options - Options object
 * @returns {Promise<object>} - DRAFT.md data
 */
async function draftParser(options) {
	const data = {
		items: [],
		resolved: [],
		added: [],
		capacity: 0,
	};

	try {
		const draftPath = path.join(process.cwd(), "docs", "planning", "DRAFT.md");

		if (!fs.existsSync(draftPath)) {
			if (options.verbose) {
				console.log("  DRAFT.md not found");
			}
			return data;
		}

		const content = fs.readFileSync(draftPath, "utf-8");

		// Extract total items from header
		const capacityMatch = content.match(/Total Items.*?(\d+)\/20/i);
		if (capacityMatch) {
			data.capacity = Number.parseInt(capacityMatch[1], 10);
		}

		// Extract all items (rough parsing - looks for ### headings with [TYPE])
		const itemRegex = /###\s*\[([^\]]+)\]\s*(.+)/g;
		let match;

		while ((match = itemRegex.exec(content)) !== null) {
			const type = match[1];
			const title = match[2];

			data.items.push({
				type,
				title,
				priority: getPriority(content, match.index),
			});
		}

		// Note: Detecting "resolved" items requires historical data or git history
		// For simplicity, we'll report current items only

		return data;
	} catch (error) {
		if (options.verbose) {
			console.log(`  Warning: DRAFT.md parsing failed: ${error.message}`);
		}
		return data;
	}
}

/**
 * Get priority of item based on section
 * @param {string} content - DRAFT.md content
 * @param {number} index - Item index in content
 * @returns {string} - Priority level
 */
function getPriority(content, index) {
	// Find the section heading before this item
	const beforeContent = content.substring(0, index);
	const sections = beforeContent.split(/##\s+/);
	const lastSection = sections[sections.length - 1] || "";

	if (/high priority/i.test(lastSection)) return "HIGH";
	if (/medium priority/i.test(lastSection)) return "MEDIUM";
	if (/low priority/i.test(lastSection)) return "LOW";

	return "UNKNOWN";
}

export { draftParser };
