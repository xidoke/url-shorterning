/**
 * Git Analyzer Module
 *
 * Analyzes git commits within sprint date range.
 */

import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

/**
 * Analyze git history for sprint
 * @param {string} startDate - Sprint start date (YYYY-MM-DD)
 * @param {string} endDate - Sprint end date (YYYY-MM-DD)
 * @param {object} options - Options object
 * @returns {Promise<object>} - Git analysis data
 */
async function gitAnalyzer(startDate, endDate, options) {
	const data = {
		commits: [],
		authors: new Set(),
		types: {},
		stats: {
			filesChanged: 0,
			insertions: 0,
			deletions: 0,
		},
	};

	try {
		// Get commits in date range
		const { stdout: commitLog } = await execAsync(
			`git log --since="${startDate}" --until="${endDate} 23:59:59" --pretty=format:"%H|%an|%ae|%ai|%s" --no-merges`,
		);

		if (!commitLog.trim()) {
			if (options.verbose) {
				console.log(`  No commits found between ${startDate} and ${endDate}`);
			}
			return data;
		}

		const commitLines = commitLog.trim().split("\n");

		for (const line of commitLines) {
			const [hash, author, email, date, ...messageParts] = line.split("|");
			const message = messageParts.join("|");

			// Parse conventional commit type
			const typeMatch = message.match(/^(\w+)(\([\w-]+\))?:/);
			const type = typeMatch ? typeMatch[1] : "other";

			// Track type
			data.types[type] = (data.types[type] || 0) + 1;

			// Track author
			data.authors.add(author);

			// Get commit stats
			try {
				const { stdout: stats } = await execAsync(
					`git show --stat --format="" ${hash}`,
				);
				const statsMatch = stats.match(
					/(\d+) files? changed(?:, (\d+) insertions?)?(?:, (\d+) deletions?)?/,
				);

				if (statsMatch) {
					const filesChanged = Number.parseInt(statsMatch[1] || "0", 10);
					const insertions = Number.parseInt(statsMatch[2] || "0", 10);
					const deletions = Number.parseInt(statsMatch[3] || "0", 10);

					data.stats.filesChanged += filesChanged;
					data.stats.insertions += insertions;
					data.stats.deletions += deletions;
				}
			} catch {
				// Ignore stats errors
			}

			data.commits.push({
				hash,
				author,
				email,
				date,
				message,
				type,
			});
		}
	} catch (error) {
		if (options.verbose) {
			console.log(`  Warning: Git analysis failed: ${error.message}`);
		}
	}

	return {
		commits: data.commits,
		authors: Array.from(data.authors),
		types: data.types,
		stats: data.stats,
	};
}

export { gitAnalyzer };
