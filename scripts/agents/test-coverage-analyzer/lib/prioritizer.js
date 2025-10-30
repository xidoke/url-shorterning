/**
 * Prioritizer Module
 *
 * Prioritizes test gaps by criticality (HIGH, MEDIUM, LOW).
 */

/**
 * Prioritize test gaps
 * @param {Array} gaps - Array of test gaps
 * @param {object} options - Options object
 * @returns {Promise<Array>} - Prioritized gaps
 */
async function prioritizer(gaps, _options) {
	const prioritizedGaps = gaps.map((gap) => {
		const priority = calculatePriority(gap);
		const reason = getPriorityReason(gap, priority);

		return {
			...gap,
			priority,
			reason,
		};
	});

	// Sort by priority (HIGH > MEDIUM > LOW) then by coverage (lower first)
	const priorityOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };

	prioritizedGaps.sort((a, b) => {
		const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
		if (priorityDiff !== 0) return priorityDiff;

		// Same priority: sort by coverage (lower coverage = higher priority)
		return a.coverage - b.coverage;
	});

	return prioritizedGaps;
}

/**
 * Calculate priority for a gap
 * @param {object} gap - Test gap object
 * @returns {string} - Priority level (HIGH, MEDIUM, LOW)
 */
function calculatePriority(gap) {
	// HIGH priority if:
	// - Service files with <70% coverage
	// - Repository files with <70% coverage
	// - Controller files with <60% coverage (less critical than services)
	// - Files with many untested functions (>5)

	const filePath = gap.file.toLowerCase();
	const isService = filePath.includes(".service.");
	const isRepository = filePath.includes(".repository.");
	const isController = filePath.includes(".controller.");
	const isGuard = filePath.includes(".guard.");
	const isInterceptor = filePath.includes(".interceptor.");

	// Critical files (services, repositories, guards)
	if ((isService || isRepository || isGuard) && gap.coverage < 70) {
		return "HIGH";
	}

	// Many untested functions
	if (gap.untestedFunctions.length > 5) {
		return "HIGH";
	}

	// Medium coverage gaps in critical files
	if ((isService || isRepository) && gap.coverage < 80) {
		return "MEDIUM";
	}

	// Controllers with low coverage
	if (isController && gap.coverage < 60) {
		return "MEDIUM";
	}

	// Interceptors with low coverage
	if (isInterceptor && gap.coverage < 70) {
		return "MEDIUM";
	}

	// Everything else is LOW priority
	return "LOW";
}

/**
 * Get reason for priority assignment
 * @param {object} gap - Test gap object
 * @param {string} priority - Priority level
 * @returns {string} - Explanation of priority
 */
function getPriorityReason(gap, priority) {
	const filePath = gap.file.toLowerCase();
	const isService = filePath.includes(".service.");
	const isRepository = filePath.includes(".repository.");
	const isController = filePath.includes(".controller.");
	const isGuard = filePath.includes(".guard.");

	if (priority === "HIGH") {
		if (isService) return "Critical service with low coverage";
		if (isRepository) return "Critical repository with low coverage";
		if (isGuard) return "Security-critical guard with low coverage";
		if (gap.untestedFunctions.length > 5) return "Many untested functions";
		return "High-risk gap";
	}

	if (priority === "MEDIUM") {
		if (isService || isRepository) return "Business logic with medium coverage";
		if (isController) return "API endpoint with low coverage";
		return "Medium-risk gap";
	}

	return "Non-critical file";
}

export { prioritizer };
