/**
 * Mock for nanoid package to resolve ESM import issues in Jest
 */

/**
 * Mock nanoid function that respects the size parameter
 * @param size - Optional size parameter (default: 21)
 * @returns A deterministic string of the requested length
 */
export const nanoid = jest.fn((size = 21) => {
	const pattern = "mock-nanoid-";
	const filler = "0123456789abcdefghijklmnopqrstuvwxyz";
	const fullPattern = pattern + filler.repeat(Math.ceil(size / filler.length));
	return fullPattern.slice(0, size);
});

/**
 * Mock customAlphabet function that returns a factory respecting the size parameter
 * @param _alphabet - The custom alphabet to use (ignored in mock)
 * @returns A factory function that accepts size and returns a string of that length
 */
export const customAlphabet = jest.fn((_alphabet: string) => {
	return jest.fn((size = 21) => {
		const pattern = "mock-custom-";
		const filler = "0123456789abcdefghijklmnopqrstuvwxyz";
		const fullPattern =
			pattern + filler.repeat(Math.ceil(size / filler.length));
		return fullPattern.slice(0, size);
	});
});
