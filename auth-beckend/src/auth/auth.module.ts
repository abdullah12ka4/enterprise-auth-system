import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { RefreshTokenService } from './session/refresh-token.service.js';
import { SessionService } from './session/session.service.js';
import { AccessTokenService } from './session/access-token.service.js';
import { AccessTokenGuard } from './guards/access-token.guard.js';
import { OriginGuard } from './guards/origin.guard.js';
import { RefreshCookieService } from './cookies/refresh-cookie.service.js';
import { JWT_AUDIENCE, JWT_ISSUER } from './auth.constants.js';

@Module({
  imports: [
    ConfigModule,

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (configService: ConfigService) => {
        const accessTokenTtl = Number(
          configService.getOrThrow<string>('ACCESS_TOKEN_TTL_SECONDS'),
        );

        if (
          !Number.isSafeInteger(accessTokenTtl) ||
          accessTokenTtl <= 0 ||
          accessTokenTtl > Math.floor(Number.MAX_SAFE_INTEGER / 1000)
        ) {
          throw new Error(
            'Invalid configuration value for ACCESS_TOKEN_TTL_SECONDS',
          );
        }

        return {
          secret: configService.getOrThrow<string>('JWT_ACCESS_SECRET'),

          signOptions: {
            expiresIn: accessTokenTtl,
            algorithm: 'HS256',
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
          },
        };
      },
    }),
  ],

  controllers: [AuthController],

  providers: [
    AuthService,
    RefreshTokenService,
    SessionService,
    AccessTokenService,
    AccessTokenGuard,
    OriginGuard,
    RefreshCookieService,
  ],

  exports: [AuthService, AccessTokenGuard, AccessTokenService, SessionService],
})
export class AuthModule {}
