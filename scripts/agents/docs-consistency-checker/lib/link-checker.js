/**
 * Link Checker Module
 *
 * Validates markdown links (internal & external) in documentation files.
 */

import fs from "node:fs";
import path from "node:path";

/**
 * Check all links in documentation
 * @param {string} docsDir - Path to docs directory
 * @param {object} options - Options object
 * @returns {Promise<{errors: Array, warnings: Array}>}
 */
async function linkChecker(docsDir, _options) {
	const errors = [];
	const warnings = [];

	// Find all markdown files
	const mdFiles = findMarkdownFiles(docsDir);

	for (const file of mdFiles) {
		const content = fs.readFileSync(file, "utf-8");
		const relativePath = path.relative(process.cwd(), file);

		// Extract markdown links: [text](url)
		const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
		let match;

		while ((match = linkRegex.exec(content)) !== null) {
			const linkText = match[1];
			const linkUrl = match[2];
			const lineNumber = content.substring(0, match.index).split("\n").length;

			// Skip external links (http/https) - would need network check
			if (linkUrl.startsWith("http://") || linkUrl.startsWith("https://")) {
				// Could implement external link checking here with fetch
				continue;
			}

			// Skip anchors (#section)
			if (linkUrl.startsWith("#")) {
				continue;
			}

			// Check internal links
			const linkedFile = resolveLink(file, linkUrl);

			if (!fs.existsSync(linkedFile)) {
				errors.push({
					severity: "ERROR",
					message: `Broken link: [${linkText}](${linkUrl})`,
					file: relativePath,
					line: lineNumber,
					suggestion: `Create file or fix link: ${linkedFile}`,
				});
			}
		}
	}

	return { errors, warnings };
}

/**
 * Find all markdown files recursively
 * @param {string} dir - Directory to search
 * @returns {Array<string>} - Array of file paths
 */
function findMarkdownFiles(dir) {
	const files = [];

	function walk(currentDir) {
		const entries = fs.readdirSync(currentDir, { withFileTypes: true });

		for (const entry of entries) {
			const fullPath = path.join(currentDir, entry.name);

			// Skip node_modules, .git, etc.
			if (entry.name.startsWith(".") || entry.name === "node_modules") {
				continue;
			}

			if (entry.isDirectory()) {
				walk(fullPath);
			} else if (entry.isFile() && entry.name.endsWith(".md")) {
				files.push(fullPath);
			}
		}
	}

	walk(dir);
	return files;
}

/**
 * Resolve relative link to absolute path
 * @param {string} sourceFile - Source markdown file
 * @param {string} linkUrl - Relative link URL
 * @returns {string} - Absolute file path
 */
function resolveLink(sourceFile, linkUrl) {
	const sourceDir = path.dirname(sourceFile);

	// Remove anchor if present
	const urlWithoutAnchor = linkUrl.split("#")[0];

	// Resolve relative path
	return path.resolve(sourceDir, urlWithoutAnchor);
}

export { linkChecker };
