import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Logger, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import {
	ProblemDetailsFilter,
	RequestIdMiddleware,
	TransformInterceptor,
} from "@xidoke/api-standards";
import { config } from "dotenv";
import { AppModule } from "./app.module";
import { LoggingInterceptor } from "./infrastructure/monitoring/logging.interceptor";

// Fix BigInt JSON serialization globally
// BigInt values need to be converted to strings for JSON
(BigInt.prototype as any).toJSON = function () {
	return this.toString();
};

// Get current directory in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load environment variables from workspace root (.env)
 *
 * This is the standard approach for NestJS apps in monorepo:
 * - Apps load .env programmatically (via dotenv)
 * - Packages use copied .env (via setup script for Prisma CLI)
 *
 * Path: dist/main.js -> ../../../.env (workspace root)
 */
config({ path: resolve(__dirname, "../../../.env") });

async function bootstrap() {
	const logger = new Logger("Bootstrap");
	const app = await NestFactory.create(AppModule);

	// Request ID middleware (must be first)
	app.use(new RequestIdMiddleware().use.bind(new RequestIdMiddleware()));

	// Global validation pipe
	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
		}),
	);

	// Global exception filter - RFC 9457 Problem Details (from @xidoke/api-standards)
	app.useGlobalFilters(new ProblemDetailsFilter());

	// Global interceptors
	app.useGlobalInterceptors(
		new LoggingInterceptor(),
		new TransformInterceptor(), // Transform responses to standard format
	);

	// CORS configuration
	app.enableCors({
		origin: process.env.CORS_ORIGIN || "*",
		credentials: true,
	});

	const port = process.env.PORT ?? 3000;
	const host = process.env.HOST ?? "localhost";

	// ====================================================
	// SWAGGER CONFIGURATION (Development Only)
	// ====================================================
	const isDevelopment = process.env.NODE_ENV !== "production";

	if (isDevelopment) {
		const config = new DocumentBuilder()
			.setTitle("URL Shortener API")
			.setDescription(
				"A high-performance URL shortener service built with NestJS. " +
					"Features JWT authentication, CASL authorization, rate limiting, " +
					"and multi-tier caching. Target: 100K QPS with <20ms p50 latency.",
			)
			.setVersion("1.0")
			.addServer(`http://${host}:${port}`, "Local Development")
			.addBearerAuth(
				{
					type: "http",
					scheme: "bearer",
					bearerFormat: "JWT",
					name: "JWT",
					description: "Enter JWT token from login/register response",
					in: "header",
				},
				"JWT-auth", // This name is used in @ApiBearerAuth() decorators
			)
			.addTag(
				"Authentication",
				"User registration, login, and token management",
			)
			.addTag("Links", "URL shortening and link management")
			.addTag("Users", "User profile management")
			.addTag("Redirect", "High-performance URL redirection")
			.build();

		const document = SwaggerModule.createDocument(app, config);

		SwaggerModule.setup("docs", app, document, {
			swaggerOptions: {
				persistAuthorization: true, // Keep JWT token after page refresh
				tagsSorter: "alpha",
				operationsSorter: "alpha",
			},
			customSiteTitle: "URL Shortener API - Documentation",
			customCss: ".swagger-ui .topbar { display: none }", // Hide Swagger default topbar
		});

		logger.log(
			`📚 Swagger documentation available at: http://${host}:${port}/docs`,
		);
	} else {
		logger.log("📚 Swagger documentation disabled in production");
	}
	await app.listen(port);

	logger.log(`Application is running on: http://${host}:${port}`);
	logger.log(`Environment: ${process.env.NODE_ENV || "development"}`);
	logger.log(
		`Database: ${process.env.DATABASE_URL ? "Connected" : "Not configured"}`,
	);
}

bootstrap();
