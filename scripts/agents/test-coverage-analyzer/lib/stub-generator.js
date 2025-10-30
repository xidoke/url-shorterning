/**
 * Stub Generator Module
 *
 * Generates test skeleton code for untested functions.
 */

import fs from "node:fs";
import path from "node:path";

/**
 * Generate test stubs
 * @param {Array} gaps - Prioritized test gaps
 * @param {object} options - Options object
 * @returns {Promise<{files: Array, outputPath: string}>}
 */
async function stubGenerator(gaps, _options) {
	const outputPath = path.join(process.cwd(), "test-stubs");

	// Create output directory
	if (!fs.existsSync(outputPath)) {
		fs.mkdirSync(outputPath, { recursive: true });
	}

	const generatedFiles = [];

	// Generate stubs for high-priority gaps only (limit to top 5)
	const highPriorityGaps = gaps
		.filter((g) => g.priority === "HIGH")
		.slice(0, 5);

	for (const gap of highPriorityGaps) {
		if (gap.untestedFunctions.length === 0) continue;

		const stubContent = generateStubContent(gap);
		const stubFileName = generateStubFileName(gap.file);
		const stubPath = path.join(outputPath, stubFileName);

		fs.writeFileSync(stubPath, stubContent, "utf-8");
		generatedFiles.push({
			original: gap.file,
			stub: stubFileName,
			path: stubPath,
		});
	}

	return {
		files: generatedFiles,
		outputPath,
	};
}

/**
 * Generate stub file name
 * @param {string} sourceFile - Source file path
 * @returns {string} - Stub file name
 */
function generateStubFileName(sourceFile) {
	const fileName = path.basename(sourceFile, path.extname(sourceFile));
	return `${fileName}.stub.spec.ts`;
}

/**
 * Generate test stub content
 * @param {object} gap - Test gap object
 * @returns {string} - Test stub code
 */
function generateStubContent(gap) {
	const fileName = path.basename(gap.file, path.extname(gap.file));
	const className = fileName
		.split(".")
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join("");

	let stubCode = `/**
 * Generated Test Stub
 *
 * Source: ${gap.file}
 * Coverage: ${gap.coverage.toFixed(1)}%
 * Priority: ${gap.priority}
 *
 * TODO: Implement these tests
 */

import { Test, TestingModule } from '@nestjs/testing';
import { ${className} } from '../${fileName}';

describe('${className}', () => {
  let ${fileName.replace(/\./g, "")}: ${className};

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [${className}],
    }).compile();

    ${fileName.replace(/\./g, "")} = module.get<${className}>(${className});
  });

  it('should be defined', () => {
    expect(${fileName.replace(/\./g, "")}).toBeDefined();
  });

`;

	// Generate test stubs for each untested function
	for (const func of gap.untestedFunctions.slice(0, 5)) {
		// Limit to first 5 functions
		const methodName = func.name.split(".").pop() || func.name;
		const testName = generateTestName(methodName);

		stubCode += `  // TODO: Implement test for ${methodName}() (line ${func.line})\n`;
		stubCode += `  it('${testName}', async () => {\n`;
		stubCode += `    // Arrange\n`;
		stubCode += `    // const input = ...;\n`;
		stubCode += `    \n`;
		stubCode += `    // Act\n`;
		stubCode += `    // const result = await ${fileName.replace(/\./g, "")}.${methodName}(input);\n`;
		stubCode += `    \n`;
		stubCode += `    // Assert\n`;
		stubCode += `    // expect(result).toBe(...);\n`;
		stubCode += `    throw new Error('Test not implemented');\n`;
		stubCode += `  });\n\n`;
	}

	if (gap.untestedFunctions.length > 5) {
		stubCode += `  // ... and ${gap.untestedFunctions.length - 5} more untested functions\n\n`;
	}

	stubCode += `});\n`;

	return stubCode;
}

/**
 * Generate test name from method name
 * @param {string} methodName - Method name
 * @returns {string} - Test name
 */
function generateTestName(methodName) {
	// Convert camelCase to readable test name
	// e.g., getUserById -> "should get user by id"

	const words = methodName.replace(/([A-Z])/g, " $1").toLowerCase();
	return `should ${words.trim()}`;
}

export { stubGenerator };
