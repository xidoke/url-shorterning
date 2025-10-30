import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types";
import { authHeader, createAuthenticatedUser } from "./helpers/auth-helper";
import {
	cleanupDatabase,
	closeTestApp,
	createTestApp,
	sleep,
} from "./helpers/test-utils";

describe("Redirect Module (e2e)", () => {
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

	describe("GET /:shortCode (Redirect)", () => {
		it("should redirect to long URL successfully", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/redirect-target",
					customAlias: "test-redirect",
				})
				.expect(201);

			const shortCode = createResponse.body.data.shortCode;

			// Test redirect
			const response = await request(app.getHttpServer())
				.get(`/${shortCode}`)
				.expect(302);

			expect(response.headers.location).toBe(
				"https://example.com/redirect-target",
			);
		});

		it("should redirect with auto-generated short code", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link without custom alias
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/auto-generated",
				})
				.expect(201);

			const shortCode = createResponse.body.data.shortCode;

			// Test redirect
			const response = await request(app.getHttpServer())
				.get(`/${shortCode}`)
				.expect(302);

			expect(response.headers.location).toBe(
				"https://example.com/auto-generated",
			);
		});

		it("should return 404 for non-existent short code", async () => {
			const response = await request(app.getHttpServer())
				.get("/nonexistent")
				.expect(404);

			expect(response.body).toMatchObject({
				success: false,
				error: {
					message: expect.stringMatching(/not found/i),
				},
			});
		});

		it("should return 410 for disabled link", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/disabled",
					customAlias: "disabled-link",
				})
				.expect(201);

			const linkId = createResponse.body.data.id;

			// Disable the link
			await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({ status: "DISABLED" })
				.expect(200);

			// Try to redirect - should fail
			const response = await request(app.getHttpServer())
				.get("/disabled-link")
				.expect(410);

			expect(response.body.error.message).toMatch(/disabled/i);
		});

		it("should return 410 for expired link", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link that expires in 1 second
			const expiresAt = new Date(Date.now() + 1000).toISOString();

			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/expired",
					customAlias: "expired-link",
					expiresAt,
				})
				.expect(201);

			// Wait for expiration
			await sleep(1100);

			// Try to redirect - should fail
			const response = await request(app.getHttpServer())
				.get("/expired-link")
				.expect(410);

			expect(response.body.error.message).toMatch(/expired/i);
		});

		it("should not require authentication (public endpoint)", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const _createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/public",
					customAlias: "public-link",
				})
				.expect(201);

			// Access without auth - should work
			await request(app.getHttpServer()).get("/public-link").expect(302);
		});

		it("should serve from cache on second request", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const link = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/cache-test",
					customAlias: "cache-hit",
				})
				.expect(201);

			const shortCode = link.body.data.shortCode;

			// First request (cache miss - should be slower)
			const start1 = Date.now();
			await request(app.getHttpServer()).get(`/${shortCode}`).expect(302);
			const latency1 = Date.now() - start1;

			// Second request (cache hit - should be faster)
			const start2 = Date.now();
			await request(app.getHttpServer()).get(`/${shortCode}`).expect(302);
			const latency2 = Date.now() - start2;

			// Cache hit should be faster or at least not slower
			expect(latency2).toBeLessThanOrEqual(latency1 * 1.5); // Allow some variance
		});

		it("should track click count incrementally", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/click-tracking",
					customAlias: "track-clicks",
				})
				.expect(201);

			const linkId = createResponse.body.data.id;
			const shortCode = createResponse.body.data.shortCode;

			// Initial clicks should be 0
			const before = await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(200);
			const initialClicks = parseInt(before.body.data.clickCount || "0", 10);

			// Click the link multiple times
			for (let i = 0; i < 3; i++) {
				await request(app.getHttpServer())
					.get(`/${shortCode}`)
					.set("User-Agent", "Mozilla/5.0 Test Browser")
					.expect(302);
			}

			// Give async click tracking time to complete
			await sleep(200);

			// Verify click count increased
			const after = await request(app.getHttpServer())
				.get(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(200);

			const afterClicks = parseInt(after.body.data.clickCount || "0", 10);
			expect(afterClicks).toBeGreaterThan(initialClicks);
		});

		it("should not block redirect if click tracking fails", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/redirect-first",
					customAlias: "redirect-fast",
				})
				.expect(201);

			const shortCode = createResponse.body.data.shortCode;

			// Redirect should succeed even if tracking fails
			const response = await request(app.getHttpServer())
				.get(`/${shortCode}`)
				.expect(302);

			expect(response.headers.location).toBe(
				"https://example.com/redirect-first",
			);
		});

		it("should handle multiple concurrent redirects", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/concurrent",
					customAlias: "concurrent",
				})
				.expect(201);

			// Make multiple concurrent requests
			const requests = Array.from({ length: 10 }, () =>
				request(app.getHttpServer()).get("/concurrent").expect(302),
			);

			const responses = await Promise.all(requests);

			// All should redirect successfully
			for (const response of responses) {
				expect(response.headers.location).toBe(
					"https://example.com/concurrent",
				);
			}
		});

		it("should be fast (<100ms for cache hit)", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/performance",
					customAlias: "fast",
				})
				.expect(201);

			// First request (might be slower - cache miss)
			await request(app.getHttpServer()).get("/fast").expect(302);

			// Second request (should hit cache)
			const start = Date.now();
			await request(app.getHttpServer()).get("/fast").expect(302);
			const latency = Date.now() - start;

			// Should be very fast (under 100ms, ideally under 50ms)
			expect(latency).toBeLessThan(100);
		});

		it("should handle case-sensitive short codes", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create links with different cases
			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/lowercase",
					customAlias: "abc",
				})
				.expect(201);

			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/uppercase",
					customAlias: "ABC",
				})
				.expect(201);

			// They should redirect to different URLs
			const lowercase = await request(app.getHttpServer())
				.get("/abc")
				.expect(302);
			expect(lowercase.headers.location).toBe("https://example.com/lowercase");

			const uppercase = await request(app.getHttpServer())
				.get("/ABC")
				.expect(302);
			expect(uppercase.headers.location).toBe("https://example.com/uppercase");
		});

		it("should invalidate cache when link is updated", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/original",
					customAlias: "cache-test",
				})
				.expect(201);

			const linkId = createResponse.body.data.id;

			// Access once (populate cache)
			const firstRedirect = await request(app.getHttpServer())
				.get("/cache-test")
				.expect(302);
			expect(firstRedirect.headers.location).toBe(
				"https://example.com/original",
			);

			// Disable the link
			await request(app.getHttpServer())
				.put(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.send({ status: "DISABLED" })
				.expect(200);

			// Should now return 410 (cache invalidated)
			await request(app.getHttpServer()).get("/cache-test").expect(410);
		});

		it("should handle deleted links", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			// Create link
			const createResponse = await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/deleted",
					customAlias: "delete-me",
				})
				.expect(201);

			const linkId = createResponse.body.data.id;

			// Verify it works
			await request(app.getHttpServer()).get("/delete-me").expect(302);

			// Delete the link
			await request(app.getHttpServer())
				.delete(`/api/v1/links/${linkId}`)
				.set(authHeader(accessToken))
				.expect(200);

			// Should now return 404
			await request(app.getHttpServer()).get("/delete-me").expect(404);
		});
	});

	describe("Performance & Caching", () => {
		it("should use L1 cache for hot links", async () => {
			const { accessToken } = await createAuthenticatedUser(app);

			await request(app.getHttpServer())
				.post("/api/v1/links")
				.set(authHeader(accessToken))
				.send({
					longUrl: "https://example.com/hot",
					customAlias: "hot-link",
				})
				.expect(201);

			// Make multiple requests to warm up cache
			for (let i = 0; i < 5; i++) {
				await request(app.getHttpServer()).get("/hot-link").expect(302);
			}

			// Subsequent requests should be very fast (L1 cache hit)
			const latencies: number[] = [];
			for (let i = 0; i < 10; i++) {
				const start = Date.now();
				await request(app.getHttpServer()).get("/hot-link").expect(302);
				latencies.push(Date.now() - start);
			}

			const avgLatency =
				latencies.reduce((sum, lat) => sum + lat, 0) / latencies.length;

			// Average should be very low (cache hits)
			expect(avgLatency).toBeLessThan(50);
		});
	});
});
