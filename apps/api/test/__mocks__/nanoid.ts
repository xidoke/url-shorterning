/**
 * Mock for nanoid package to resolve ESM import issues in Jest E2E tests
 * Must be in test folder for E2E tests to pick it up
 */

export const nanoid = () =>
	`test-id-${Math.random().toString(36).substring(7)}`;

export const customAlphabet = () => () =>
	`test-custom-${Math.random().toString(36).substring(7)}`;
