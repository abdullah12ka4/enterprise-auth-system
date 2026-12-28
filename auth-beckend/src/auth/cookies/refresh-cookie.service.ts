import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import { REFRESH_TOKEN_PATTERN } from '../auth.constants.js';

// The only place that knows how the refresh cookie is named and configured.
@Injectable()
export class RefreshCookieService {
  private readonly name: string;
  private readonly options: CookieOptions;

  constructor(config: ConfigService) {
    const isProduction = config.get<string>('NODE_ENV') === 'production';

    // Browsers accept a "__Secure-" cookie only when it is set over HTTPS.
    this.name = isProduction ? '__Secure-rt' : 'rt';

    this.options = {
      httpOnly: true, // JavaScript cannot read it
      secure: isProduction, // HTTPS only in production
      sameSite: 'strict', // works cross-service via Next.js same-origin /api proxy
      path: config.get<string>('COOKIE_PATH')?.trim() || '/auth', // set COOKIE_PATH=/api/auth on Vercel
      // No "domain": the cookie stays on the current host only.
    };
  }

  set(response: Response, token: string, expiresAt: Date): void {
    response.cookie(this.name, token, { ...this.options, expires: expiresAt });
  }

  // Clearing must use the same options, or the browser keeps the cookie.
  clear(response: Response): void {
    response.clearCookie(this.name, this.options);
  }

  // Returns the token only if it has the expected shape.
  read(request: Request): string | undefined {
    const value: unknown = request.cookies?.[this.name];
    return typeof value === 'string' && REFRESH_TOKEN_PATTERN.test(value)
      ? value
      : undefined;
  }
}
