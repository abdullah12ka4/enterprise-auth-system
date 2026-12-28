import {
  Controller,
  Post,
  Body,
  Req,
  Get,
  UseGuards,
  Delete,
  Param,
  ParseUUIDPipe,
  Res,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterUserDto } from './dto/register.dto.js';
import { LoginUserDto } from './dto/login.dto.js';
import type { Request, Response } from 'express';
import {
  AccessTokenGuard,
  type AuthenticatedRequest,
} from './guards/access-token.guard.js';
import { OriginGuard } from './guards/origin.guard.js';
import { RefreshCookieService } from './cookies/refresh-cookie.service.js';
import { Throttle } from '../config/rate-limit.guard.js';


@Controller('auth')
export class AuthController {
  constructor(
    private readonly userService: AuthService,
    private readonly refreshCookie: RefreshCookieService,
  ) {}

  // Register User
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(OriginGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  registerUser(@Body() registerUser: RegisterUserDto) {
    return this.userService.register(registerUser);
  }

  // Login User
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OriginGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async loginUser(
    @Body() loginUser: LoginUserDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { refreshToken, refreshTokenExpiresAt, ...body } =
      await this.userService.login(loginUser, {
        userAgent: request.get('user-agent'),
        ipAddress: request.ip,
      });
    this.refreshCookie.set(response, refreshToken, refreshTokenExpiresAt);
    return body;
  }

  // Refresh Token
  @Post('refresh')
  @UseGuards(OriginGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async refreshTokens(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = this.refreshCookie.read(request);
    if (!token) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    const { refreshToken, refreshTokenExpiresAt, ...body } =
      await this.userService.refresh(token);
    this.refreshCookie.set(response, refreshToken, refreshTokenExpiresAt);
    return body;
  }

  // Logout from the current device.
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OriginGuard)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.userService.logout(
      this.refreshCookie.read(request),
    );
    this.refreshCookie.clear(response);
    return result;
  }

  //Get Profile
  @Get('me')
  @UseGuards(AccessTokenGuard)
  getProfile(@Req() request: AuthenticatedRequest) {
    return this.userService.getProfile(
      request.user!.id,
      request.user!.sessionId,
    );
  }

  // Logout from all devices.
  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AccessTokenGuard)
  async logoutAll(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.userService.logoutAllSessions(request.user!.id);
    this.refreshCookie.clear(response);
    return result;
  }

  // Get all active sessions.
  @Get('sessions')
  @UseGuards(AccessTokenGuard)
  getActiveSessions(@Req() request: AuthenticatedRequest) {
    return this.userService.getActiveSessions(
      request.user!.id,
      request.user!.sessionId,
    );
  }

  // Revoke one selected session.
  @Delete('sessions/:sessionId')
  @UseGuards(AccessTokenGuard)
  async revokeSession(
    @Req() request: AuthenticatedRequest,
    @Param('sessionId', new ParseUUIDPipe({ version: '4' }))
    sessionId: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.userService.revokeUserSession(
      request.user!.id,
      sessionId,
    );
    // Revoking the device you are using also removes its cookie.
    if (sessionId === request.user!.sessionId) {
      this.refreshCookie.clear(response);
    }
    return result;
  }
}
