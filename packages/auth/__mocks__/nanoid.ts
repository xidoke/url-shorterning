/**
 * Mock for nanoid module
 * Used in tests to avoid ESM import issues
 */

export const nanoid = jest.fn(() => "mock-nanoid-12345");
export const customAlphabet = jest.fn(() => jest.fn(() => "mock-custom-id"));
