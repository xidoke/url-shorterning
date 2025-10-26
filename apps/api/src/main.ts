import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Logger, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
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
	await app.listen(port);

	logger.log(`Application is running on: http://localhost:${port}`);
	logger.log(`Environment: ${process.env.NODE_ENV || "development"}`);
	logger.log(
		`Database: ${process.env.DATABASE_URL ? "Connected" : "Not configured"}`,
	);
}

bootstrap();
