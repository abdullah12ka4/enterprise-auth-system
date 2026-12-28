import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { Request } from 'express';

import { AccessTokenService } from '../session/access-token.service.js';
import { SessionService } from '../session/session.service.js';

// Information attached to the request after successful authentication.
export interface AuthenticatedUser {
  id: string;
  sessionId: string;
}

// Extend Express Request with our authenticated user information.
export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly accessTokenService: AccessTokenService,
    private readonly sessionService: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    // 1. Read Authorization header.
    const authorization = request.headers.authorization;

    if (!authorization) {
      throw new UnauthorizedException('Access token is required');
    }

    // 2. Extract Bearer token.
    const parts = authorization.trim().split(/\s+/);

    if (
      parts.length !== 2 ||
      parts[0].toLowerCase() !== 'bearer' ||
      !parts[1]
    ) {
      throw new UnauthorizedException('Invalid authorization header');
    }

    const token = parts[1];

    // 3. Verify JWT signature, expiry, issuer, audience and payload.
    const payload = await this.accessTokenService.verifyAccessToken(token);

    // 4. Check whether the associated session is still active.
    const isSessionActive = await this.sessionService.validateAndTouchSession(
      payload.sid,
      payload.sub,
    );

    if (!isSessionActive) {
      throw new UnauthorizedException('Session is expired or revoked');
    }

    // 5. Attach authenticated identity to the request.
    request.user = {
      id: payload.sub,
      sessionId: payload.sid,
    };

    return true;
  }
}
