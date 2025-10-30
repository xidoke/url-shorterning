import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types";
import {
	cleanupDatabase,
	closeTestApp,
	createTestApp,
} from "./helpers/test-utils";

describe("Health Module (e2e)", () => {
	let app: INestApplication<App>;

	beforeAll(async () => {
		app = await createTestApp();
	});

	afterAll(async () => {
		await closeTestApp(app);
	});

	afterEach(async () => {
		// Health endpoints don't modify data, but clean up for consistency
		await cleanupDatabase(app);
	});

	describe("GET /health", () => {
		it("should return basic health status", async () => {
			const response = await request(app.getHttpServer())
				.get("/health")
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: {
					status: "ok",
					timestamp: expect.any(String),
				},
			});

			// Verify timestamp is valid ISO string
			const timestamp = new Date(response.body.data.timestamp);
			expect(timestamp.getTime()).toBeGreaterThan(0);
		});

		it("should not require authentication", async () => {
			await request(app.getHttpServer()).get("/health").expect(200);
		});

		it("should return consistent response format", async () => {
			const response = await request(app.getHttpServer())
				.get("/health")
				.expect(200);

			expect(response.body).toHaveProperty("success");
			expect(response.body).toHaveProperty("data");
			expect(response.body).toHaveProperty("meta");
		});
	});

	describe("GET /health/ready", () => {
		it("should return readiness status when database connected", async () => {
			const response = await request(app.getHttpServer())
				.get("/health/ready")
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: {
					status: "ready",
					database: "connected",
					timestamp: expect.any(String),
				},
			});
		});

		it("should not require authentication", async () => {
			await request(app.getHttpServer()).get("/health/ready").expect(200);
		});

		it("should return consistent response format", async () => {
			const response = await request(app.getHttpServer())
				.get("/health/ready")
				.expect(200);

			expect(response.body).toHaveProperty("success");
			expect(response.body).toHaveProperty("data");
			expect(response.body.data).toHaveProperty("status");
			expect(response.body.data).toHaveProperty("database");
		});
	});

	describe("GET /health/live", () => {
		it("should return liveness status", async () => {
			const response = await request(app.getHttpServer())
				.get("/health/live")
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: {
					status: "alive",
					timestamp: expect.any(String),
				},
			});
		});

		it("should not require authentication", async () => {
			await request(app.getHttpServer()).get("/health/live").expect(200);
		});

		it("should return consistent response format", async () => {
			const response = await request(app.getHttpServer())
				.get("/health/live")
				.expect(200);

			expect(response.body).toHaveProperty("success");
			expect(response.body).toHaveProperty("data");
			expect(response.body.data).toHaveProperty("status");
		});
	});

	describe("GET /metrics", () => {
		it("should return metrics endpoint", async () => {
			const response = await request(app.getHttpServer())
				.get("/metrics")
				.expect(200);

			// Metrics endpoint should return data
			expect(response.body).toBeDefined();
			// Response format may vary, but should be present
			expect(response.status).toBe(200);
		});

		it("should not require authentication", async () => {
			await request(app.getHttpServer()).get("/metrics").expect(200);
		});

		it("should return consistent response", async () => {
			const response1 = await request(app.getHttpServer())
				.get("/metrics")
				.expect(200);

			const response2 = await request(app.getHttpServer())
				.get("/metrics")
				.expect(200);

			// Both should succeed
			expect(response1.status).toBe(200);
			expect(response2.status).toBe(200);
		});
	});
});
