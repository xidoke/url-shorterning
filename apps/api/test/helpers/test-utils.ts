import type { INestApplication } from "@nestjs/common";
import { ValidationPipe } from "@nestjs/common";
import { Test, type TestingModule } from "@nestjs/testing";
import {
	ProblemDetailsFilter,
	TransformInterceptor,
} from "@xidoke/api-standards";
import type { App } from "supertest/types";
import { AppModule } from "../../src/app.module";
import { PrismaService } from "../../src/infrastructure/database/prisma.service";
import { LoggingInterceptor } from "../../src/infrastructure/monitoring/logging.interceptor";

/**
 * Test utilities for E2E tests
 */

/**
 * Creates and initializes a NestJS application for testing
 */
export async function createTestApp(): Promise<INestApplication<App>> {
	const moduleFixture: TestingModule = await Test.createTestingModule({
		imports: [AppModule],
	}).compile();

	const app = moduleFixture.createNestApplication();

	// Setup global pipes and filters (same as main.ts)
	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
		}),
	);

	app.useGlobalFilters(new ProblemDetailsFilter());

	// Setup global interceptors (same as main.ts)
	app.useGlobalInterceptors(
		new LoggingInterceptor(),
		new TransformInterceptor(), // Transform responses to standard format
	);

	await app.init();

	return app;
}

/**
 * Cleans up test database
 *
 * OPTIMIZATION: Uses TRUNCATE instead of deleteMany() for 10-20x speedup
 * - deleteMany(): ~200-500ms (scans all rows, runs hooks)
 * - TRUNCATE: ~10-20ms (fast DDL operation)
 *
 * CASCADE automatically handles foreign key constraints in correct order
 */
export async function cleanupDatabase(app: INestApplication<App>) {
	try {
		const prisma = app.get(PrismaService);

		// TRUNCATE all tables in one operation with CASCADE
		// This is 10-20x faster than deleteMany() on each table
		await prisma.$executeRawUnsafe(`
			TRUNCATE TABLE
				"idempotency_keys",
				"links",
				"collections",
				"api_keys",
				"refresh_tokens",
				"login_attempts",
				"users"
			RESTART IDENTITY CASCADE
		`);
	} catch (error) {
		// Log but don't fail tests if cleanup fails
		console.warn("Warning: Database cleanup failed:", error);

		// Fallback to deleteMany if TRUNCATE fails (shouldn't happen in test env)
		try {
			const prisma = app.get(PrismaService);
			await prisma.idempotencyKey.deleteMany();
			await prisma.link.deleteMany();
			await prisma.collection.deleteMany();
			await prisma.apiKey.deleteMany();
			await prisma.refreshToken.deleteMany();
			await prisma.loginAttempt.deleteMany();
			await prisma.user.deleteMany();
		} catch (fallbackError) {
			console.error("Fallback cleanup also failed:", fallbackError);
		}
	}
}

/**
 * Generate unique test email
 */
export function generateTestEmail(): string {
	return `test-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`;
}

/**
 * Generate test user credentials
 */
export function generateTestUser() {
	return {
		email: generateTestEmail(),
		password: "TestPassword123!",
		name: "Test User",
	};
}

/**
 * Sleep utility for testing rate limits
 */
export function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Extract error details from response
 */
export function extractErrorDetails(response: any) {
	return {
		status: response.status,
		code: response.body?.error?.code,
		message: response.body?.error?.message,
		details: response.body?.error?.details,
	};
}

/**
 * Properly closes the NestJS application and database connections
 * Call this in afterAll to prevent Jest hanging
 */
export async function closeTestApp(app: INestApplication<App>) {
	try {
		// Cleanup database first
		await cleanupDatabase(app);

		// Disconnect Prisma
		const prisma = app.get(PrismaService);
		await prisma.$disconnect();

		// Close app and all connections
		await app.close();
	} catch (error) {
		console.warn("Warning: App cleanup failed:", error);
	}
}
