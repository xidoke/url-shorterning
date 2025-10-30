/**
 * Date Validator Module
 *
 * Checks "Last Updated" dates in documentation files for freshness.
 */

import { exec } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execAsync = promisify(exec);

/**
 * Validate documentation freshness
 * @param {string} docsDir - Path to docs directory
 * @param {object} options - Options object with threshold (days)
 * @returns {Promise<{warnings: Array, info: Array, staleFiles: number, totalFiles: number}>}
 */
async function dateValidator(docsDir, options) {
	const warnings = [];
	const info = [];
	let staleFiles = 0;

	// Find all markdown files
	const mdFiles = findMarkdownFiles(docsDir);
	const totalFiles = mdFiles.length;

	const threshold = options.threshold || 14; // days
	const thresholdMs = threshold * 24 * 60 * 60 * 1000;
	const now = Date.now();

	for (const file of mdFiles) {
		const content = fs.readFileSync(file, "utf-8");
		const relativePath = path.relative(process.cwd(), file);

		// Check for "Last Updated" metadata
		const lastUpdatedRegex = /\*\*Last Updated\*\*:?\s*(\d{4}-\d{2}-\d{2})/i;
		const match = content.match(lastUpdatedRegex);

		if (match) {
			const dateStr = match[1];
			const docDate = new Date(dateStr);
			const age = now - docDate.getTime();
			const ageDays = Math.floor(age / (24 * 60 * 60 * 1000));

			if (age > thresholdMs) {
				staleFiles++;
				warnings.push({
					severity: "WARNING",
					message: `Stale documentation (${ageDays} days old)`,
					file: relativePath,
					suggestion: `Update document or add "Status: Current" if still accurate`,
				});
			} else if (options.verbose) {
				info.push({
					message: `Fresh documentation (${ageDays} days old)`,
					file: relativePath,
				});
			}
		} else {
			// No "Last Updated" found - check git history
			try {
				const gitDate = await getGitLastModified(file);
				if (gitDate) {
					const age = now - gitDate.getTime();
					const ageDays = Math.floor(age / (24 * 60 * 60 * 1000));

					if (age > thresholdMs) {
						staleFiles++;
						warnings.push({
							severity: "WARNING",
							message: `Stale documentation (${ageDays} days since last git commit)`,
							file: relativePath,
							suggestion: `Add "**Last Updated**: ${new Date().toISOString().split("T")[0]}" to document`,
						});
					}
				}
			} catch (_error) {
				// Ignore git errors (file might be new, repo might not exist)
			}
		}
	}

	return { warnings, info, staleFiles, totalFiles };
}

/**
 * Get last git modification date for a file
 * @param {string} file - File path
 * @returns {Promise<Date|null>}
 */
async function getGitLastModified(file) {
	try {
		const { stdout } = await execAsync(
			`git log -1 --format=%cd --date=iso "${file}"`,
		);
		return stdout.trim() ? new Date(stdout.trim()) : null;
	} catch {
		return null;
	}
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

export { dateValidator };
