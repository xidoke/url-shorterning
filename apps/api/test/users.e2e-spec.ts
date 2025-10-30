import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types";
import { authHeader, createAuthenticatedUser } from "./helpers/auth-helper";
import {
	cleanupDatabase,
	closeTestApp,
	createTestApp,
} from "./helpers/test-utils";

describe("Users Module (e2e)", () => {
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

	describe("GET /api/v1/users/me", () => {
		it("should get current user profile", async () => {
			const { accessToken, user } = await createAuthenticatedUser(app);

			const response = await request(app.getHttpServer())
				.get("/api/v1/users/me")
				.set(authHeader(accessToken))
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: {
					id: user.id,
					email: user.email,
					name: user.name,
					tier: user.tier,
					createdAt: expect.any(String),
					updatedAt: expect.any(String),
				},
			});

			// Should not expose password
			expect(response.body.data.password).toBeUndefined();
		});

		it("should require authentication", async () => {
			await request(app.getHttpServer()).get("/api/v1/users/me").expect(401);
		});

		it("should reject invalid access token", async () => {
			await request(app.getHttpServer())
				.get("/api/v1/users/me")
				.set(authHeader("invalid.token.here"))
				.expect(401);
		});

		it("should return correct tier for different users", async () => {
			const user1 = await createAuthenticatedUser(app);
			const user2 = await createAuthenticatedUser(app);

			// Both should be FREE tier by default
			const response1 = await request(app.getHttpServer())
				.get("/api/v1/users/me")
				.set(authHeader(user1.accessToken))
				.expect(200);

			const response2 = await request(app.getHttpServer())
				.get("/api/v1/users/me")
				.set(authHeader(user2.accessToken))
				.expect(200);

			expect(response1.body.data.tier).toBe("FREE");
			expect(response2.body.data.tier).toBe("FREE");

			// Users should have different IDs
			expect(response1.body.data.id).not.toBe(response2.body.data.id);
		});

		it("should work with refreshed access token", async () => {
			const { refreshToken } = await createAuthenticatedUser(app);

			// Refresh token
			const refreshResponse = await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken })
				.expect(200);

			const newAccessToken = refreshResponse.body.data.accessToken;

			// Use new access token
			const response = await request(app.getHttpServer())
				.get("/api/v1/users/me")
				.set(authHeader(newAccessToken))
				.expect(200);

			expect(response.body.data).toHaveProperty("email");
		});
	});
});
