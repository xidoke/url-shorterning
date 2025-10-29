import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types";
import { closeTestApp, createTestApp } from "./helpers/test-utils";

describe("AppController (e2e)", () => {
	let app: INestApplication<App>;

	beforeAll(async () => {
		app = await createTestApp();
	});

	afterAll(async () => {
		await closeTestApp(app);
	});

	it("/ (GET)", async () => {
		const response = await request(app.getHttpServer())
			.get("/")
			.expect(200);

		// Response should be wrapped in standard API format
		expect(response.body).toMatchObject({
			success: true,
			data: "Hello World!",
			meta: {
				timestamp: expect.any(String),
			},
		});
	});
});
