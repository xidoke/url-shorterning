import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types";
import { generateTestUser } from "./test-utils";

/**
 * Authentication helper for E2E tests
 */

export interface TestUserTokens {
	accessToken: string;
	refreshToken: string;
	user: {
		id: string;
		email: string;
		name: string;
		tier: string;
	};
}

/**
 * Register and login a test user, returns tokens
 */
export async function createAuthenticatedUser(
	app: INestApplication<App>,
	userData?: { email?: string; password?: string; name?: string },
): Promise<TestUserTokens> {
	const user = userData || generateTestUser();

	// Register user
	const registerResponse = await request(app.getHttpServer())
		.post("/auth/register")
		.send({
			email: user.email,
			password: user.password,
			name: user.name,
		})
		.expect(201);

	// Extract tokens from registration response
	const {
		accessToken,
		refreshToken,
		user: registeredUser,
	} = registerResponse.body.data;

	return {
		accessToken,
		refreshToken,
		user: registeredUser,
	};
}

/**
 * Login an existing user
 */
export async function loginUser(
	app: INestApplication<App>,
	email: string,
	password: string,
): Promise<TestUserTokens> {
	const response = await request(app.getHttpServer())
		.post("/auth/login")
		.send({ email, password })
		.expect(200);

	const { accessToken, refreshToken, user } = response.body.data;

	return {
		accessToken,
		refreshToken,
		user,
	};
}

/**
 * Create authorization header with access token
 */
export function authHeader(accessToken: string): { Authorization: string } {
	return { Authorization: `Bearer ${accessToken}` };
}

/**
 * Refresh access token
 */
export async function refreshAccessToken(
	app: INestApplication<App>,
	refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> {
	const response = await request(app.getHttpServer())
		.post("/auth/refresh")
		.send({ refreshToken })
		.expect(200);

	return {
		accessToken: response.body.data.accessToken,
		refreshToken: response.body.data.refreshToken,
	};
}
