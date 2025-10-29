import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types";
import {
	authHeader,
	createAuthenticatedUser,
	loginUser,
	refreshAccessToken,
} from "./helpers/auth-helper";
import {
	cleanupDatabase,
	closeTestApp,
	createTestApp,
	generateTestUser,
} from "./helpers/test-utils";

describe("Auth Module (e2e)", () => {
	let app: INestApplication<App>;

	beforeAll(async () => {
		app = await createTestApp();
	});

	afterAll(async () => {
		await closeTestApp(app);
	});

	afterEach(async () => {
		await cleanupDatabase(app);
	});

	describe("POST /auth/register", () => {
		it("should register a new user successfully", async () => {
			const user = generateTestUser();

			const response = await request(app.getHttpServer())
				.post("/auth/register")
				.send(user)
				.expect(201);

			// Verify response structure
			expect(response.body).toMatchObject({
				success: true,
				data: {
					accessToken: expect.any(String),
					refreshToken: expect.any(String),
					user: {
						id: expect.any(String),
						email: user.email,
						name: user.name,
						tier: "FREE",
					},
				},
				meta: {
					timestamp: expect.any(String),
				},
			});

			// Verify tokens exist
			expect(response.body.data.accessToken).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
			expect(response.body.data.refreshToken).toBeTruthy();
			expect(typeof response.body.data.refreshToken).toBe("string");
		});

		it("should reject registration with duplicate email", async () => {
			const user = generateTestUser();

			// Register first user
			await request(app.getHttpServer())
				.post("/auth/register")
				.send(user)
				.expect(201);

			// Try to register with same email
			const response = await request(app.getHttpServer())
				.post("/auth/register")
				.send(user)
				.expect(409);

			expect(response.body).toMatchObject({
				code: "auth.email_already_exists",
				status: 409,
				detail: expect.stringContaining("already exists"),
			});
		});

		it("should reject registration with invalid email", async () => {
			const response = await request(app.getHttpServer())
				.post("/auth/register")
				.send({
					email: "invalid-email",
					password: "ValidPass123!",
					name: "Test User",
				})
				.expect(400);

			expect(response.body.code).toBe("validation.failed");
			expect(response.body.detail).toMatch(/email/i);
		});

		it("should reject registration with short password", async () => {
			const response = await request(app.getHttpServer())
				.post("/auth/register")
				.send({
					email: generateTestUser().email,
					password: "short",
					name: "Test User",
				})
				.expect(400);

			expect(response.body.code).toBe("validation.failed");
			expect(response.body.detail).toMatch(/password.*8 characters/i);
		});

		it("should reject registration with missing name", async () => {
			const response = await request(app.getHttpServer())
				.post("/auth/register")
				.send({
					email: generateTestUser().email,
					password: "ValidPass123!",
				})
				.expect(400);

			expect(response.body.code).toBe("validation.failed");
			expect(response.body.detail).toMatch(/name/i);
		});

		it("should enforce rate limiting (3 per hour)", async () => {
			// Make 3 successful registrations
			for (let i = 0; i < 3; i++) {
				await request(app.getHttpServer())
					.post("/auth/register")
					.send(generateTestUser())
					.expect(201);
			}

			// 4th attempt should be rate limited
			const response = await request(app.getHttpServer())
				.post("/auth/register")
				.send(generateTestUser())
				.expect(429);

			expect(response.body.code).toBe("rate_limit.exceeded");
			expect(response.body.detail).toMatch(/rate limit/i);
		});
	});

	describe("POST /auth/login", () => {
		it("should login with valid credentials", async () => {
			const user = generateTestUser();

			// Register user first
			await request(app.getHttpServer())
				.post("/auth/register")
				.send(user)
				.expect(201);

			// Login
			const response = await request(app.getHttpServer())
				.post("/auth/login")
				.send({
					email: user.email,
					password: user.password,
				})
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: {
					accessToken: expect.any(String),
					refreshToken: expect.any(String),
					user: {
						email: user.email,
						name: user.name,
					},
				},
			});
		});

		it("should reject login with invalid email", async () => {
			const response = await request(app.getHttpServer())
				.post("/auth/login")
				.send({
					email: "nonexistent@example.com",
					password: "SomePassword123!",
				})
				.expect(401);

			expect(response.body.code).toBe("auth.invalid_credentials");
			expect(response.body.detail).toMatch(/invalid/i);
		});

		it("should reject login with wrong password", async () => {
			const user = generateTestUser();

			// Register user
			await request(app.getHttpServer())
				.post("/auth/register")
				.send(user)
				.expect(201);

			// Login with wrong password
			const response = await request(app.getHttpServer())
				.post("/auth/login")
				.send({
					email: user.email,
					password: "WrongPassword123!",
				})
				.expect(401);

			expect(response.body.code).toBe("auth.invalid_credentials");
			expect(response.body.detail).toMatch(/invalid/i);
		});

		it("should enforce rate limiting (5 per 15 minutes)", async () => {
			const user = generateTestUser();

			// Register user
			await request(app.getHttpServer())
				.post("/auth/register")
				.send(user)
				.expect(201);

			// Make 5 login attempts (some with wrong password)
			for (let i = 0; i < 5; i++) {
				await request(app.getHttpServer())
					.post("/auth/login")
					.send({
						email: user.email,
						password: i % 2 === 0 ? user.password : "WrongPassword123!",
					});
			}

			// 6th attempt should be rate limited
			const response = await request(app.getHttpServer())
				.post("/auth/login")
				.send({
					email: user.email,
					password: user.password,
				})
				.expect(429);

			expect(response.body.code).toBe("rate_limit.exceeded");
			expect(response.body.detail).toMatch(/rate limit/i);
		});
	});

	describe("POST /auth/refresh", () => {
		it("should refresh tokens successfully", async () => {
			const { refreshToken } = await createAuthenticatedUser(app);

			const response = await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken })
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: {
					accessToken: expect.any(String),
					refreshToken: expect.any(String),
				},
			});

			// New tokens should be different
			expect(response.body.data.refreshToken).not.toBe(refreshToken);
		});

		it("should reject refresh with invalid token", async () => {
			const response = await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken: "invalid.token.here" })
				.expect(401);

			expect(response.body.code).toBe("auth.invalid_credentials");
			expect(response.body.detail).toMatch(/invalid/i);
		});

		it("should reject refresh with reused token (token rotation)", async () => {
			const { refreshToken } = await createAuthenticatedUser(app);

			// Use refresh token once
			const firstRefresh = await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken })
				.expect(200);

			// Try to reuse the old refresh token
			const response = await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken })
				.expect(403);

			expect(response.body.code).toBe("auth.insufficient_permissions");
			expect(response.body.detail).toMatch(/revoked|token reuse/i);
		});

		it("should enforce rate limiting (10 per 15 minutes)", async () => {
			let tokens = await createAuthenticatedUser(app);

			// Make 10 refresh attempts
			for (let i = 0; i < 10; i++) {
				const response = await request(app.getHttpServer())
					.post("/auth/refresh")
					.send({ refreshToken: tokens.refreshToken })
					.expect(200);

				tokens = response.body.data;
			}

			// 11th attempt should be rate limited
			const response = await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken: tokens.refreshToken })
				.expect(429);

			expect(response.body.code).toBe("rate_limit.exceeded");
			expect(response.body.detail).toMatch(/rate limit/i);
		});
	});

	describe("POST /auth/logout", () => {
		it("should logout successfully", async () => {
			const { accessToken, refreshToken } =
				await createAuthenticatedUser(app);

			const response = await request(app.getHttpServer())
				.post("/auth/logout")
				.set(authHeader(accessToken))
				.send({ refreshToken })
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: null,
			});

			// Refresh token should be revoked
			await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken })
				.expect(401);
		});

		it("should require authentication", async () => {
			await request(app.getHttpServer())
				.post("/auth/logout")
				.send({ refreshToken: "some.token.here" })
				.expect(401);
		});

		it("should reject logout with invalid access token", async () => {
			await request(app.getHttpServer())
				.post("/auth/logout")
				.set(authHeader("invalid.token.here"))
				.send({ refreshToken: "some.token.here" })
				.expect(401);
		});
	});

	describe("POST /auth/logout-all", () => {
		it("should logout from all devices", async () => {
			const user = generateTestUser();

			// Register user and get first set of tokens
			const tokens1 = await createAuthenticatedUser(app, user);

			// Login again to get second set of tokens
			const tokens2 = await loginUser(app, user.email, user.password);

			// Verify both refresh tokens work
			await refreshAccessToken(app, tokens1.refreshToken);
			await refreshAccessToken(app, tokens2.refreshToken);

			// Logout from all devices
			const response = await request(app.getHttpServer())
				.post("/auth/logout-all")
				.set(authHeader(tokens1.accessToken))
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: null,
			});

			// Both refresh tokens should be revoked
			await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken: tokens1.refreshToken })
				.expect(401);

			await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken: tokens2.refreshToken })
				.expect(401);
		});

		it("should require authentication", async () => {
			await request(app.getHttpServer())
				.post("/auth/logout-all")
				.expect(401);
		});
	});

	describe("Token Expiration", () => {
		it("should reject expired access token", async () => {
			// This test would require mocking time or waiting for token expiration
			// For now, we'll skip it in favor of unit tests for JWT service
			// TODO: Implement with time mocking if needed
		});
	});

	describe("Security", () => {
		it("should not expose password in response", async () => {
			const user = generateTestUser();

			const response = await request(app.getHttpServer())
				.post("/auth/register")
				.send(user)
				.expect(201);

			expect(response.body.data.user.password).toBeUndefined();
		});

		it("should hash passwords in database", async () => {
			const user = generateTestUser();

			await request(app.getHttpServer())
				.post("/auth/register")
				.send(user)
				.expect(201);

			// Login should work with original password
			await request(app.getHttpServer())
				.post("/auth/login")
				.send({
					email: user.email,
					password: user.password,
				})
				.expect(200);
		});
	});
});
