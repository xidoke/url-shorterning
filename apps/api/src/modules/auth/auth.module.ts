import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { RefreshTokenService } from "./services/refresh-token.service";

/**
 * Auth Module
 * Provides authentication endpoints (register, login, refresh, logout)
 *
 * Dependencies:
 * - @xidoke/auth package (AuthGuard, PasswordService, TokenService)
 * - Infrastructure (PrismaService from local database module)
 * - @xidoke/rate-limit package (RateLimit decorator)
 * - @xidoke/api-standards package (ResponseBuilder)
 */
@Module({
	controllers: [AuthController],
	providers: [AuthService, RefreshTokenService],
	exports: [AuthService, RefreshTokenService],
})
export class AuthModule {}
