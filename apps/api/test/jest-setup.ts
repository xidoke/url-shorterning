/**
 * Jest setup file for E2E tests
 * Loads test environment variables
 */

import { resolve } from "node:path";
import { config } from "dotenv";

// Load .env.test for E2E tests (local PostgreSQL config)
config({ path: resolve(process.cwd(), "../../.env.test") });
