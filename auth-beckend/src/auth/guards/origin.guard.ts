import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

// CSRF defence: browsers always send the Origin header on POST requests,
// and a web page cannot fake it.
@Injectable()
export class OriginGuard implements CanActivate {
  private readonly allowedOrigin: string;

  constructor(config: ConfigService) {
    this.allowedOrigin = new URL(
      config.getOrThrow<string>('FRONTEND_URL'),
    ).origin;
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    if (request.headers.origin !== this.allowedOrigin) {
      throw new ForbiddenException('Request origin is not allowed');
    }

    return true;
  }
}
