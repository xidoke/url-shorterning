/**
 * Mock for nanoid package to resolve ESM import issues in Jest
 */

export const nanoid = jest.fn(() => 'mock-nanoid-12345678');

export const customAlphabet = jest.fn(() => jest.fn(() => 'mock-custom-id'));
