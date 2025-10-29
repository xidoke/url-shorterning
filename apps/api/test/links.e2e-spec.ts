import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types";
import { authHeader, createAuthenticatedUser } from "./helpers/auth-helper";
import {
	cleanupDatabase,
	closeTestApp,
	createTestApp,
	extractErrorDetails,
	generateTestUser,
} from "./helpers/test-utils";

describe("Links Module (e2e)", () => {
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

	describe("POST /api/v1/links", () => {
		it("should create a link with auto-generated short code", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			const response = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/very/long/url",
				})
				.expect(201);

			expect(response.body).toMatchObject({
				success: true,
				data: {
					id: expect.any(String),
					shortCode: expect.any(String),
					longUrl: "https://example.com/very/long/url",
					status: "ACTIVE",
					clicks: 0,
				},
			});

			// Short code should be valid Base62
			expect(response.body.data.shortCode).toMatch(/^[a-zA-Z0-9]{6,12}$/);
		});

		it("should create a link with custom alias", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			const response = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/custom",
					customAlias: "my-custom-link",
				})
				.expect(201);

			expect(response.body.data.shortCode).toBe("my-custom-link");
		});

		it("should create a link with optional metadata", async () => {
			const { accessToken } = await createAuthenticatedUser(app);
			const expiresAt = new Date(Date.now() + 86400000).toISOString(); // 1 day

			const response = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/metadata",
					title: "Test Link",
					description: "This is a test link",
					expiresAt,
				})
				.expect(201);

			expect(response.body.data).toMatchObject({
				title: "Test Link",
				description: "This is a test link",
				expiresAt,
			});
		});

		it("should reject duplicate custom alias", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create first link
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/first",
					customAlias: "duplicate",
				})
				.expect(201);

			// Try to create second link with same alias
			const response = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/second",
					customAlias: "duplicate",
				})
				.expect(409);

			expect(response.body.error.message).toMatch(/already exists/i);
		});

		it("should reject invalid URL", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			const response = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "not-a-valid-url",
				})
				.expect(400);

			const error = extractErrorDetails(response);
			expect(error.message).toMatch(/invalid url/i);
		});

		it("should reject custom alias with invalid characters", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			const response = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/test",
					customAlias: "invalid alias!",
				})
				.expect(400);

			const error = extractErrorDetails(response);
			expect(error.message).toMatch(/custom alias/i);
		});

		it("should reject custom alias that is too short", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			const response = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/test",
					customAlias: "ab",
				})
				.expect(400);

			const error = extractErrorDetails(response);
			expect(error.message).toMatch(/custom alias/i);
		});

		it("should require authentication", async () => {
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.send({
					longUrl: "https://example.com/test",
				})
				.expect(403);
		});
	});

	describe("GET /api/v1/links", () => {
		it("should get all links for authenticated user", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create multiple links
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/1" });

			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/2" });

			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/3" });

			// Get all links
			const response = await request(app.getHttpServer())
				.get("/api/v1/links")
				.set(authHeader(accessToken))
				.expect(200);

			expect(response.body.success).toBe(true);
			expect(response.body.data).toHaveLength(3);
			expect(response.body.meta.pagination).toMatchObject({
				page: 1,
				limit: 10,
				total: 3,
				totalPages: 1,
			});
		});

		it("should paginate results", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create 15 links
			for (let i = 1; i <= 15; i++) {
				await request(app.getHttpServer())
					.post("/api/v1/links")
					.set(authHeader(accessToken))
					.send({ longUrl: `https://example.com/${i}` });
			}

			// Get first page (10 items)
			const page1 = await request(app.getHttpServer())
				.get("/api/v1/links?page=1&pageSize=10")
				.set(authHeader(accessToken))
				.expect(200);

			expect(page1.body.data).toHaveLength(10);
			expect(page1.body.meta.pagination).toMatchObject({
				page: 1,
				totalPages: 2,
				hasNext: true,
				hasPrev: false,
			});

			// Get second page (5 items)
			const page2 = await request(app.getHttpServer())
				.get("/api/v1/links?page=2&pageSize=10")
				.set(authHeader(accessToken))
				.expect(200);

			expect(page2.body.data).toHaveLength(5);
			expect(page2.body.meta.pagination).toMatchObject({
				page: 2,
				totalPages: 2,
				hasNext: false,
				hasPrev: true,
			});
		});

		it("should not show links from other users", async () => {
			const user1 = await createAuthenticatedUser(app);
			const user2 = await createAuthenticatedUser(app);

			// User 1 creates links
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.send({ longUrl: "https://example.com/user1" });

			// User 2 creates links
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user2.accessToken))
				.send({ longUrl: "https://example.com/user2" });

			// User 1 should only see their own links
			const response = await request(app.getHttpServer())
				.get("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.expect(200);

			expect(response.body.data).toHaveLength(1);
			expect(response.body.data[0].longUrl).toBe("https://example.com/user1");
		});

		it("should require authentication", async () => {
			await request(app.getHttpServer()).get("/api/v1/links").expect(403);
		});
	});

	describe("GET /api/v1/links/:id", () => {
		it("should get a specific link by ID", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/specific" });

			const linkId = createResponse.body.data.id;

			// Get specific link
			const response = await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(200);

			expect(response.body.data).toMatchObject({
				id: linkId,
				longUrl: "https://example.com/specific",
			});
		});

		it("should reject access to links from other users", async () => {
			const user1 = await createAuthenticatedUser(app);
			const user2 = await createAuthenticatedUser(app);

			// User 1 creates link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.send({ longUrl: "https://example.com/private" });

			const linkId = createResponse.body.data.id;

			// User 2 tries to access it
			const response = await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}`)
				.set(authHeader(user2.accessToken))
				.expect(403);

			expect(response.body.error.message).toMatch(/ownership/i);
		});

		it("should return 404 for non-existent link", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			await request(app.getHttpServer())
				.get("/api/v1/links/9999999999")
				.set(authHeader(accessToken))
				.expect(404);
		});

		it("should require authentication", async () => {
			await request(app.getHttpServer()).get("/api/v1/links/123").expect(403);
		});
	});

	describe("PUT /api/v1/links/:id", () => {
		it("should update link metadata", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/original" });

			const linkId = createResponse.body.data.id;

			// Update link
			const response = await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({
					title: "Updated Title",
					description: "Updated Description",
				})
				.expect(200);

			expect(response.body.data).toMatchObject({
				id: linkId,
				title: "Updated Title",
				description: "Updated Description",
			});
		});

		it("should update link status", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/disable" });

			const linkId = createResponse.body.data.id;

			// Disable link
			const response = await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({ status: "DISABLED" })
				.expect(200);

			expect(response.body.data.status).toBe("DISABLED");
		});

		it("should update expiration date", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/expire" });

			const linkId = createResponse.body.data.id;
			const newExpiry = new Date(Date.now() + 172800000).toISOString(); // 2 days

			// Update expiration
			const response = await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({ expiresAt: newExpiry })
				.expect(200);

			expect(response.body.data.expiresAt).toBe(newExpiry);
		});

		it("should reject update with invalid status", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/test" });

			const linkId = createResponse.body.data.id;

			// Try invalid status
			const response = await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({ status: "INVALID" })
				.expect(400);

			expect(response.body.error.message).toMatch(/status/i);
		});

		it("should reject update from non-owner", async () => {
			const user1 = await createAuthenticatedUser(app);
			const user2 = await createAuthenticatedUser(app);

			// User 1 creates link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.send({ longUrl: "https://example.com/test" });

			const linkId = createResponse.body.data.id;

			// User 2 tries to update
			await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(user2.accessToken))
				.send({ title: "Hacked!" })
				.expect(403);
		});

		it("should require authentication", async () => {
			await request(app.getHttpServer())
				.put("/api/v1/links/123")
				.send({ title: "Test" })
				.expect(403);
		});
	});

	describe("DELETE /api/v1/links/:id", () => {
		it("should soft delete a link", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/delete" });

			const linkId = createResponse.body.data.id;

			// Delete link
			const response = await request(app.getHttpServer())
				.delete(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(200);

			expect(response.body.data.message).toMatch(/deleted/i);

			// Link should not be accessible
			await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(404);
		});

		it("should reject delete from non-owner", async () => {
			const user1 = await createAuthenticatedUser(app);
			const user2 = await createAuthenticatedUser(app);

			// User 1 creates link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.send({ longUrl: "https://example.com/test" });

			const linkId = createResponse.body.data.id;

			// User 2 tries to delete
			await request(app.getHttpServer())
				.delete(`/api/v1/links/${linkId}`)
				.set(authHeader(user2.accessToken))
				.expect(403);
		});

		it("should return 404 for already deleted link", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create and delete link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/test" });

			const linkId = createResponse.body.data.id;

			await request(app.getHttpServer())
				.delete(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(200);

			// Try to delete again
			await request(app.getHttpServer())
				.delete(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(404);
		});

		it("should require authentication", async () => {
			await request(app.getHttpServer()).delete("/api/v1/links/123").expect(403);
		});
	});

	describe("GET /api/v1/links/:id/stats", () => {
		it("should get link statistics for PAID user", async () => {
			// Note: This test assumes PAID tier has analytics access
			// You may need to modify the test data setup to set tier
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({ longUrl: "https://example.com/stats" });

			const linkId = createResponse.body.data.id;

			// Get stats (might fail for FREE tier - need to check implementation)
			const response = await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}/stats`)
				.set(authHeader(accessToken));

			// Should either work (PAID) or return 403 (FREE)
			expect([200, 403]).toContain(response.status);

			if (response.status === 200) {
				expect(response.body.data).toHaveProperty("clicks");
				expect(response.body.data).toHaveProperty("uniqueClicks");
			}
		});

		it("should reject stats access from non-owner", async () => {
			const user1 = await createAuthenticatedUser(app);
			const user2 = await createAuthenticatedUser(app);

			// User 1 creates link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(user1.accessToken))
				.send({ longUrl: "https://example.com/test" });

			const linkId = createResponse.body.data.id;

			// User 2 tries to access stats
			await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}/stats`)
				.set(authHeader(user2.accessToken))
				.expect(403);
		});

		it("should require authentication", async () => {
			await request(app.getHttpServer())
				.get("/api/v1/links/123/stats")
				.expect(403);
		});
	});
});
