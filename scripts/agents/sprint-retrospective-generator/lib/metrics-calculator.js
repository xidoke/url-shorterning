/**
 * Metrics Calculator Module
 *
 * Calculates sprint metrics from git and DRAFT data.
 */

/**
 * Calculate sprint metrics
 * @param {object} gitData - Git analysis data
 * @param {object} draftData - DRAFT.md data
 * @param {object} options - Options object
 * @returns {Promise<object>} - Calculated metrics
 */
async function metricsCalculator(gitData, draftData, options) {
	const metrics = {
		commits: {
			total: gitData.commits.length,
			byType: gitData.types,
			byAuthor: {},
		},
		files: {
			total: gitData.stats.filesChanged,
		},
		lines: {
			added: gitData.stats.insertions,
			removed: gitData.stats.deletions,
			net: gitData.stats.insertions - gitData.stats.deletions,
		},
		draft: {
			currentItems: draftData.capacity,
			itemsByType: {},
			itemsByPriority: {},
		},
		velocity: {
			commitsPerDay: 0,
			filesPerCommit: 0,
		},
	};

	// Count commits by author
	for (const commit of gitData.commits) {
		metrics.commits.byAuthor[commit.author] =
			(metrics.commits.byAuthor[commit.author] || 0) + 1;
	}

	// Count DRAFT items by type and priority
	for (const item of draftData.items) {
		metrics.draft.itemsByType[item.type] =
			(metrics.draft.itemsByType[item.type] || 0) + 1;
		metrics.draft.itemsByPriority[item.priority] =
			(metrics.draft.itemsByPriority[item.priority] || 0) + 1;
	}

	// Calculate velocity
	if (options.startDate && options.endDate) {
		const start = new Date(options.startDate);
		const end = new Date(options.endDate);
		const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

		metrics.velocity.commitsPerDay = (gitData.commits.length / days).toFixed(1);
		metrics.velocity.filesPerCommit =
			gitData.commits.length > 0
				? (gitData.stats.filesChanged / gitData.commits.length).toFixed(1)
				: 0;
	}

	return metrics;
}

export { metricsCalculator };
