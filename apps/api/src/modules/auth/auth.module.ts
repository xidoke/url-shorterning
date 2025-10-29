import { Module } from "@nestjs/common";
import { IdGeneratorModule } from "../../infrastructure/id-generator/id-generator.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { RefreshTokenService } from "./services/refresh-token.service";

/**
 * Auth Module
 * Provides authentication endpoints (register, login, refresh, logout)
 *
 * Dependencies:
 * - @xidoke/auth package (AuthGuard, PasswordService, TokenService)
 * - Infrastructure (PrismaService from local database module, IdGeneratorModule for Snowflake IDs)
 * - @xidoke/rate-limit package (RateLimit decorator)
 * - @xidoke/api-standards package (ResponseBuilder)
 */
@Module({
	imports: [IdGeneratorModule],
	controllers: [AuthController],
	providers: [AuthService, RefreshTokenService],
	exports: [AuthService, RefreshTokenService],
})
export class AuthModule {}
