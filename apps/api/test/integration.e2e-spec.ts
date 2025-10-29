import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types";
import { authHeader, createAuthenticatedUser } from "./helpers/auth-helper";
import {
	cleanupDatabase,
	closeTestApp,
	createTestApp,
	generateTestUser,
} from "./helpers/test-utils";

describe("Integration Tests (e2e)", () => {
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

	describe("Complete User Journey", () => {
		it("should handle full user workflow: register -> create link -> redirect -> stats", async () => {
			const user = generateTestUser();

			// 1. Register
			const registerResponse = await request(app.getHttpServer())
				.post("/auth/register")
				.send(user)
				.expect(201);

			const { accessToken } = registerResponse.body.data;

			// 2. Get profile
			const profileResponse = await request(app.getHttpServer())
				.get("/api/v1/users/me")
				.set(authHeader(accessToken))
				.expect(200);

			expect(profileResponse.body.data.email).toBe(user.email);

			// 3. Create short link
			const createLinkResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/complete-journey",
					customAlias: "journey",
					title: "Test Journey",
				})
				.expect(201);

			const { shortCode, id: linkId } = createLinkResponse.body.data;

			// 4. Verify link appears in list
			const linksListResponse = await request(app.getHttpServer())
				.get("/api/v1/links")
				.set(authHeader(accessToken))
				.expect(200);

			expect(linksListResponse.body.data).toHaveLength(1);
			expect(linksListResponse.body.data[0].shortCode).toBe(shortCode);

			// 5. Test redirect (public endpoint)
			const redirectResponse = await request(app.getHttpServer())
				.get(`/${shortCode}`)
				.expect(302);

			expect(redirectResponse.headers.location).toBe(
				"https://example.com/complete-journey",
			);

			// 6. Update link
			const updateResponse = await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({
					title: "Updated Journey",
					description: "Updated description",
				})
				.expect(200);

			expect(updateResponse.body.data.title).toBe("Updated Journey");

			// 7. Get updated link
			const getLinkResponse = await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(200);

			expect(getLinkResponse.body.data.description).toBe(
				"Updated description",
			);

			// 8. Disable link
			await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({ status: "DISABLED" })
				.expect(200);

			// 9. Verify redirect fails
			await request(app.getHttpServer()).get(`/${shortCode}`).expect(410);

			// 10. Re-enable link
			await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({ status: "ACTIVE" })
				.expect(200);

			// 11. Verify redirect works again
			await request(app.getHttpServer()).get(`/${shortCode}`).expect(302);

			// 12. Delete link
			await request(app.getHttpServer())
				.delete(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(200);

			// 13. Verify redirect returns 404
			await request(app.getHttpServer()).get(`/${shortCode}`).expect(404);

			// 14. Verify list is empty
			const finalListResponse = await request(app.getHttpServer())
				.get("/api/v1/links")
				.set(authHeader(accessToken))
				.expect(200);

			expect(finalListResponse.body.data).toHaveLength(0);

			// 15. Logout
			const { refreshToken } = registerResponse.body.data;
			await request(app.getHttpServer())
				.post("/auth/logout")
				.set(authHeader(accessToken))
				.send({ refreshToken })
				.expect(200);

			// 16. Verify token is revoked
			await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken })
				.expect(403);
		});
	});

	describe("Multi-User Scenarios", () => {
		it("should handle multiple users with isolated data", async () => {
			// Create two users
			const user1 = await createAuthenticatedUser(app);
			const user2 = await createAuthenticatedUser(app);

			// User 1 creates links
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.send({ longUrl: "https://example.com/user1-link1" });

			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.send({ longUrl: "https://example.com/user1-link2" });

			// User 2 creates links
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user2.accessToken))
				.send({ longUrl: "https://example.com/user2-link1" });

			// User 1 should see only their links
			const user1Links = await request(app.getHttpServer())
				.get("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.expect(200);

			expect(user1Links.body.data).toHaveLength(2);
			expect(
				user1Links.body.data.every((link: any) =>
					link.longUrl.includes("user1"),
				),
			).toBe(true);

			// User 2 should see only their links
			const user2Links = await request(app.getHttpServer())
				.get("/api/v1/links")
				.set(authHeader(user2.accessToken))
				.expect(200);

			expect(user2Links.body.data).toHaveLength(1);
			expect(user2Links.body.data[0].longUrl).toBe(
				"https://example.com/user2-link1",
			);
		});

		it("should prevent cross-user access to links", async () => {
			const user1 = await createAuthenticatedUser(app);
			const user2 = await createAuthenticatedUser(app);

			// User 1 creates a link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.send({ longUrl: "https://example.com/user1-private" });

			const linkId = createResponse.body.data.id;

			// User 2 tries to access
			await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}`)
				.set(authHeader(user2.accessToken))
				.expect(403);

			// User 2 tries to update
			await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(user2.accessToken))
				.send({ title: "Hacked" })
				.expect(403);

			// User 2 tries to delete
			await request(app.getHttpServer())
				.delete(`/api/v1/links/${linkId}`)
				.set(authHeader(user2.accessToken))
				.expect(403);

			// User 1 should still be able to access
			await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}`)
				.set(authHeader(user1.accessToken))
				.expect(200);
		});
	});

	describe("Token Refresh Workflow", () => {
		it("should handle token refresh and continue working", async () => {
			const { accessToken, refreshToken } =
				await createAuthenticatedUser(app);

			// Create link with original token
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/before-refresh" })
				.expect(201);

			const linkId = createResponse.body.data.id;

			// Refresh tokens
			const refreshResponse = await request(app.getHttpServer())
				.post("/auth/refresh")
				.send({ refreshToken })
				.expect(200);

			const newAccessToken = refreshResponse.body.data.accessToken;

			// Use new token to update link
			await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(newAccessToken))
				.send({ title: "After Refresh" })
				.expect(200);

			// Verify update worked
			const getResponse = await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}`)
				.set(authHeader(newAccessToken))
				.expect(200);

			expect(getResponse.body.data.title).toBe("After Refresh");

			// Old token should still work until it expires
			// (This depends on JWT expiration settings)
		});
	});

	describe("Custom Alias Conflicts", () => {
		it("should handle alias conflicts across different users", async () => {
			const user1 = await createAuthenticatedUser(app);
			const user2 = await createAuthenticatedUser(app);

			// User 1 claims alias
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.send({
					longUrl: "https://example.com/user1",
					customAlias: "popular",
				})
				.expect(201);

			// User 2 tries to use same alias
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user2.accessToken))
				.send({
					longUrl: "https://example.com/user2",
					customAlias: "popular",
				})
				.expect(409);
		});
	});

	describe("Pagination Workflow", () => {
		it("should handle pagination across multiple pages", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create 25 links
			for (let i = 1; i <= 25; i++) {
				await request(app.getHttpServer())
					.post("/api/v1/links")
					.set(authHeader(accessToken))
					.send({ longUrl: `https://example.com/link-${i}` });
			}

			// Get all pages
			const page1 = await request(app.getHttpServer())
				.get("/api/v1/links?page=1&pageSize=10")
				.set(authHeader(accessToken))
				.expect(200);

			const page2 = await request(app.getHttpServer())
				.get("/api/v1/links?page=2&pageSize=10")
				.set(authHeader(accessToken))
				.expect(200);

			const page3 = await request(app.getHttpServer())
				.get("/api/v1/links?page=3&pageSize=10")
				.set(authHeader(accessToken))
				.expect(200);

			expect(page1.body.data).toHaveLength(10);
			expect(page2.body.data).toHaveLength(10);
			expect(page3.body.data).toHaveLength(5);

			// Verify metadata
			expect(page1.body.meta.pagination).toMatchObject({
				page: 1,
				total: 25,
				totalPages: 3,
				hasNext: true,
				hasPrev: false,
			});

			expect(page3.body.meta.pagination).toMatchObject({
				page: 3,
				total: 25,
				totalPages: 3,
				hasNext: false,
				hasPrev: true,
			});
		});
	});

	describe("Error Recovery", () => {
		it("should handle graceful recovery from validation errors", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Try to create invalid link
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "invalid-url" })
				.expect(400);

			// Create valid link after error
			const response = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/valid" })
				.expect(201);

			expect(response.body.data.longUrl).toBe("https://example.com/valid");
		});
	});

	describe("Cache Invalidation", () => {
		it("should invalidate cache when link is modified", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/original",
					customAlias: "cache-invalidation",
				});

			const linkId = createResponse.body.data.id;

			// Access to populate cache
			await request(app.getHttpServer())
				.get("/cache-invalidation")
				.expect(302);

			// Disable link
			await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({ status: "DISABLED" })
				.expect(200);

			// Cache should be invalidated, should return 410
			await request(app.getHttpServer())
				.get("/cache-invalidation")
				.expect(410);

			// Re-enable
			await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({ status: "ACTIVE" })
				.expect(200);

			// Should work again
			await request(app.getHttpServer())
				.get("/cache-invalidation")
				.expect(302);
		});
	});
});
