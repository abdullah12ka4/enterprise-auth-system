import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
const RATE_LIMIT_KEY = 'rate_limit_rule';
export interface RateLimitRule {
  limit: number;
  ttl: number; // milliseconds
}
const DEFAULT_RULE: RateLimitRule = { limit: 100, ttl: 60_000 };
/**
 * Pure-ESM replacement for @nestjs/throttler's @Throttle() decorator.
 * Avoids CommonJS require('@nestjs/common') crashes (ERR_REQUIRE_ESM) on Vercel + NestJS 12.
 */
export const Throttle = (options: { default: RateLimitRule }) =>
  SetMetadata(RATE_LIMIT_KEY, options.default);
interface Bucket {
  count: number;
  resetAt: number;
}
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();
constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const rule =
      this.reflector.getAllAndOverride<RateLimitRule>(RATE_LIMIT_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? DEFAULT_RULE;
    const now = Date.now();
    // Periodically drop expired entries to keep memory bounded.
    if (this.buckets.size > 10_000) {
      for (const [k, v] of this.buckets) {
        if (v.resetAt <= now) this.buckets.delete(k);
      }
    }
    const ip = request.ip || request.socket?.remoteAddress || 'unknown';
    const key = `${ip}:${context.getClass().name}:${context.getHandler().name}`;
    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + rule.ttl });
      return true;
    }
    if (existing.count >= rule.limit) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000),
      );
      response.setHeader('Retry-After', String(retryAfterSec));
      throw new HttpException(
        'Too Many Requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    existing.count += 1;
    return true;
  }
}