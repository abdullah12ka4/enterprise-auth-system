import {
  ConflictException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import { RegisterUserDto } from './dto/register.dto.js';
import * as argon2 from 'argon2';
import { LoginUserDto } from './dto/login.dto.js';
import { Prisma } from '../generated/prisma/client.js';
import { RefreshTokenService } from './session/refresh-token.service.js';
import { SessionService } from './session/session.service.js';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { RefreshTokenStatus } from './session/session.type.js';

@Injectable()
export class AuthService {
  private dummyPasswordHash: string;
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly refreshTokenService: RefreshTokenService,
    private readonly sessionService: SessionService,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    this.dummyPasswordHash = await argon2.hash(
      randomBytes(32).toString('hex'),
      { type: argon2.argon2id },
    );
  }

  private async findUserByEmail(email: string) {
    return await this.prisma.user.findUnique({
      where: {
        email,
      },
    });
  }

  /// Register User
  async register(registerUser: RegisterUserDto) {
    const existingUser = await this.findUserByEmail(registerUser.email);
    if (existingUser) {
      throw new ConflictException('User already registered with this email');
    }
    const { password, ...userData } = registerUser;
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    try {
      const user = await this.prisma.user.create({
        data: {
          ...userData,
          passwordHash,
          roles: { create: { role: { connect: { name: 'CUSTOMER' } } } },
        },
        omit: { passwordHash: true },
      });
      return {
        statusCode: HttpStatus.CREATED,
        message: 'User Registered Successfully',
        data: user,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }

      throw new InternalServerErrorException('Unable to register user.');
    }
  }

  // Login User
  async login(
    loginUser: LoginUserDto,
    deviceInfo?: { userAgent?: string; ipAddress?: string },
  ) {
    const existingUser = await this.findUserByEmail(loginUser.email);
    const isValidPassword = await argon2.verify(
      existingUser?.passwordHash ?? this.dummyPasswordHash,
      loginUser.password,
    );
    if (!existingUser || !isValidPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }

    //Generate Refresh Token
    const { token: refreshToken, tokenHash } =
      this.refreshTokenService.generate();

    const session = await this.sessionService.createSession(
      existingUser.id,
      tokenHash,
      deviceInfo?.userAgent,
      deviceInfo?.ipAddress,
    );
    // Generate accessToken
    const accessToken = await this.jwtService.signAsync(
      {
        tokenType: 'access',
        sid: session.session.id,
      },
      {
        subject: existingUser.id,
      },
    );
    const { user } = await this.getProfile(existingUser.id, session.session.id);

    return {
      statusCode: HttpStatus.OK,
      message: 'Login Successfully',
      tokenType: 'Bearer',
      expiresIn: Number(
        this.configService.getOrThrow<string>('ACCESS_TOKEN_TTL_SECONDS'),
      ),
      accessToken,
      refreshToken,
      refreshTokenExpiresAt: session.refreshToken.expiresAt,
      session: {
        id: session.session.id,
        expiresAt: session.session.expiresAt,
      },
      user,
    };
  }
  /// Token Refresh
  async refresh(refreshToken: string) {
    // Hash the token received from the client.
    const currentTokenHash = this.refreshTokenService.hash(refreshToken);

    // Generate the replacement token and its hash.
    const { token: newRefreshToken, tokenHash: newTokenHash } =
      this.refreshTokenService.generate();

    // Atomically consume the old token and save its replacement.
    const result = await this.sessionService.rotateRefreshToken(
      currentTokenHash,
      newTokenHash,
    );

    // Keep invalid, expired, revoked, and reused tokens
    // indistinguishable to the public API.

    if (result.status === RefreshTokenStatus.REUSE_DETECTED) {
      // A sign of possible token theft. Never log the token itself.
      this.logger.warn(
        `Refresh token reuse: session ${result.sessionId} revoked`,
      );
    }
    if (result.status !== RefreshTokenStatus.ROTATED) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    // Issue a fresh access token for the existing session's user.
    const accessToken = await this.jwtService.signAsync(
      {
        tokenType: 'access',
        sid: result.sessionId,
      },
      {
        subject: result.userId,
      },
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Token refreshed successfully',
      tokenType: 'Bearer',
      expiresIn: Number(
        this.configService.getOrThrow<string>('ACCESS_TOKEN_TTL_SECONDS'),
      ),
      accessToken,
      refreshToken: newRefreshToken,
      refreshTokenExpiresAt: result.refreshToken.expiresAt,
      session: {
        id: result.sessionId,
        refreshTokenExpiresAt: result.refreshToken.expiresAt,
      },
    };
  }

  // Logout using the refresh cookie. Succeeds even if there is nothing to revoke.
  async logout(refreshToken?: string) {
    if (refreshToken) {
      await this.sessionService.revokeByTokenHash(
        this.refreshTokenService.hash(refreshToken),
      );
    }
    return { statusCode: HttpStatus.OK, message: 'Logged out successfully' };
  }

  // Get Profile
  async getProfile(userId: string, sessionId: string) {
    // "select" guarantees the password hash can never be returned.
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        avatar: true,
        phoneNumber: true,
        gender: true,
        address: true,
        city: true,
        country: true,
        zipCode: true,
        email: true,
        createdAt: true,
        updatedAt: true,

        roles: {
          where: {
            role: {
              isActive: true,
            },
          },

          select: {
            role: {
              select: {
                name: true,

                permissions: {
                  select: {
                    permission: {
                      select: {
                        resource: true,
                        action: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }
    const roles = user.roles.map((assignment) => assignment.role.name);

    const permissions = [
      ...new Set(
        user.roles.flatMap((assignment) =>
          assignment.role.permissions.map(
            ({ permission }) => `${permission.resource}.${permission.action}`,
          ),
        ),
      ),
    ];
    return {
      message: 'Authentication successful',
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar,
        phoneNumber: user.phoneNumber,
        gender: user.gender,
        address: user.address,
        city: user.city,
        country: user.country,
        zipCode: user.zipCode,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,

        sessionId,

        roles,
        permissions,
      },
    };
  }

  // Logout from every device.
  async logoutAllSessions(userId: string) {
    const result = await this.sessionService.revokeAllSessions(userId);

    return {
      statusCode: HttpStatus.OK,
      message: 'Logged out from all devices successfully',
      revokedSessions: result.revokedSessions,
    };
  }

  // Retrieve the user's active sessions.
  async getActiveSessions(userId: string, currentSessionId: string) {
    const sessions = await this.sessionService.listActiveSessions(userId);

    return {
      statusCode: HttpStatus.OK,
      message: 'Active sessions retrieved successfully',
      data: sessions.map((session) => ({
        ...session,
        isCurrentSession: session.id === currentSessionId,
      })),
    };
  }

  // Revoke a particular session belonging to the user.
  async revokeUserSession(userId: string, sessionId: string) {
    const result = await this.sessionService.revokeSession(sessionId, userId);

    if (!result.revoked) {
      throw new NotFoundException('Session not found');
    }

    return {
      statusCode: HttpStatus.OK,
      message: 'Session revoked successfully',
    };
  }
}
