import { Injectable, UnauthorizedException } from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JWT_AUDIENCE, JWT_ISSUER } from '../auth.constants.js';

// Define the structure of our access-token payload.
export interface AccessTokenPayload {
  sub: string;
  sid: string;
  tokenType: 'access';
  iat?: number;
  exp?: number;
}

@Injectable()
export class AccessTokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    let payload: AccessTokenPayload;

    try {
      // Verify signature and standard JWT claims.
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),

        algorithms: ['HS256'],

        issuer: JWT_ISSUER,

        audience: JWT_AUDIENCE,
      });
    } catch {
      // Reject invalid signatures, expired tokens,
      // incorrect issuer, audience or algorithm.
      throw new UnauthorizedException('Invalid or expired access token');
    }

    // Validate the application-specific token claims.
    if (
      !payload ||
      payload.tokenType !== 'access' ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.sid !== 'string' ||
      !payload.sid ||
      typeof payload.exp !== 'number'
    ) {
      throw new UnauthorizedException('Invalid access token payload');
    }

    return payload;
  }
}
