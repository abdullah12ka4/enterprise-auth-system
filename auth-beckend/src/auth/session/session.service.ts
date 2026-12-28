import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RefreshTokenRotationResult, RefreshTokenStatus } from './session.type.js';

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private getDurationInSeconds(key: string): number {
    const value = this.configService.getOrThrow<string>(key);
    const seconds = Number(value);

    if (
      !Number.isSafeInteger(seconds) ||
      seconds <= 0 ||
      seconds > Math.floor(Number.MAX_SAFE_INTEGER / 1000)
    ) {
      throw new Error(`Invalid configuration value for ${key}`);
    }

    return seconds;
  }

  async createSession(
    userId: string,
    tokenHash: string,
    userAgent?: string,
    ipAddress?: string,
  ) {
    const now = Date.now();

    const sessionTtl = this.getDurationInSeconds('SESSION_TTL_SECONDS');

    const refreshTokenTtl = this.getDurationInSeconds(
      'REFRESH_TOKEN_TTL_SECONDS',
    );

    const sessionExpiresAt = new Date(now + sessionTtl * 1000);

    const refreshTokenExpiresAt = new Date(
      Math.min(now + refreshTokenTtl * 1000, sessionExpiresAt.getTime()),
    );

    return this.prisma.$transaction(async (tx) => {
      const session = await tx.session.create({
        data: {
          userId,
          expiresAt: sessionExpiresAt,
          // The column holds 512 characters; longer headers are cut.
          userAgent: userAgent?.slice(0, 512),
          ipAddress,
        },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
          createdAt: true,
        },
      });

      const refreshToken = await tx.refreshToken.create({
        data: {
          sessionId: session.id,
          tokenHash,
          expiresAt: refreshTokenExpiresAt,
        },
        select: {
          id: true,
          sessionId: true,
          expiresAt: true,
          createdAt: true,
        },
      });

      return { session, refreshToken };
    });
  }

  async isSessionActive(sessionId: string, userId: string): Promise<boolean> {
    const session = await this.prisma.session.findFirst({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      select: {
        id: true,
      },
    });

    return session !== null;
  }

  async revokeSession(
    sessionId: string,
    userId: string,
  ): Promise<{ revoked: boolean }> {
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      // Only revoke a session belonging to this user.
      const result = await tx.session.updateMany({
        where: {
          id: sessionId,
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      // Session was missing or already revoked.
      if (result.count === 0) {
        return { revoked: false };
      }

      // Revoke every refresh token belonging to this session.
      await tx.refreshToken.updateMany({
        where: {
          sessionId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      return { revoked: true };
    });
  }

  // Used by logout: find the session that owns a refresh token and revoke it.
  async revokeByTokenHash(tokenHash: string): Promise<void> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      select: { sessionId: true, session: { select: { userId: true } } },
    });
    if (token) {
      await this.revokeSession(token.sessionId, token.session.userId);
    }
  }

  async revokeAllSessions(userId: string) {
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      // Revoke all active sessions belonging to this user.
      const result = await tx.session.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      // Revoke all refresh tokens belonging to this user's sessions.
      await tx.refreshToken.updateMany({
        where: {
          session: {
            userId,
          },
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      return {
        revokedSessions: result.count,
      };
    });
  }

  async listActiveSessions(userId: string) {
    return this.prisma.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },

      // Most recently created sessions appear first.
      orderBy: {
        createdAt: 'desc',
      },

      // Never return unnecessary database fields.
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        lastUsedAt: true,
        expiresAt: true,
      },
    });
  }

  async validateAndTouchSession(
    sessionId: string,
    userId: string,
  ): Promise<boolean> {
    const now = new Date();

    // Update lastUsedAt at most once every five minutes.
    const updateIntervalMs = 5 * 60 * 1000;

    // First, find an active session belonging to this user.
    const session = await this.prisma.session.findFirst({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: {
          gt: now,
        },
      },
      select: {
        id: true,
        lastUsedAt: true,
      },
    });

    // Session does not exist, has expired, or has been revoked.
    if (!session) {
      return false;
    }

    // Check whether lastUsedAt needs an update.
    const shouldUpdate =
      session.lastUsedAt === null ||
      now.getTime() - session.lastUsedAt.getTime() >= updateIntervalMs;

    // Avoid unnecessary database writes.
    if (!shouldUpdate) {
      return true;
    }

    // Update only if the session is still active and its lastUsedAt
    // has not changed since we read it.
    const updated = await this.prisma.session.updateMany({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: {
          gt: now,
        },
        lastUsedAt: session.lastUsedAt,
      },
      data: {
        lastUsedAt: now,
      },
    });

    if (updated.count === 1) {
      return true;
    }

    // Another request may have updated lastUsedAt concurrently.
    // Recheck the session so a concurrent activity update is not
    // incorrectly treated as an authentication failure.
    return this.isSessionActive(sessionId, userId);
  }

  // Atomically consume an existing refresh token and issue its replacement.
  async rotateRefreshToken(tokenHash: string, newTokenHash: string) : Promise<RefreshTokenRotationResult>{
    const now = new Date();

    const refreshTokenTtl = this.getDurationInSeconds(
      'REFRESH_TOKEN_TTL_SECONDS',
    );

    return this.prisma.$transaction(
      async (tx):Promise<RefreshTokenRotationResult> => {
        // Find the existing token using its hash, never the raw token.
        const storedToken = await tx.refreshToken.findUnique({
          where: {
            tokenHash,
          },
          select: {
            id: true,
            sessionId: true,
            expiresAt: true,
            usedAt: true,
            revokedAt: true,
            session: {
              select: {
                id: true,
                userId: true,
                expiresAt: true,
                revokedAt: true,
              },
            },
          },
        });

        // Unknown token: reject without revealing database details.
        if (!storedToken) {
        return { status: RefreshTokenStatus.INVALID };
        }

        // A previously consumed token is being presented again.
        // Revoke the entire session and its refresh-token family.
        if (storedToken.usedAt !== null) {
          await tx.session.updateMany({
            where: {
              id: storedToken.sessionId,
              revokedAt: null,
            },
            data: {
              revokedAt: now,
            },
          });

          await tx.refreshToken.updateMany({
            where: {
              sessionId: storedToken.sessionId,
              revokedAt: null,
            },
            data: {
              revokedAt: now,
            },
          });

          return {
            status: RefreshTokenStatus.REUSE_DETECTED,
            sessionId: storedToken.sessionId,
          };
        }

        // Reject revoked or expired refresh tokens.
        if (storedToken.revokedAt !== null || storedToken.expiresAt <= now) {
          return { status: RefreshTokenStatus.INVALID };
        }

        // Reject refresh tokens belonging to an expired or revoked session.
        if (
          storedToken.session.revokedAt !== null ||
          storedToken.session.expiresAt <= now
        ) {
          return { status: RefreshTokenStatus.INVALID };
        }

        // Update the session only if it is still active.
        const sessionUpdated = await tx.session.updateMany({
          where: {
            id: storedToken.sessionId,
            userId: storedToken.session.userId,
            revokedAt: null,
            expiresAt: {
              gt: now,
            },
          },
          data: {
            lastUsedAt: now,
          },
        });

        if (sessionUpdated.count !== 1) {
          return { status: RefreshTokenStatus.INVALID };
        }

        // Conditional update: only one concurrent request can consume
        // this refresh token successfully.
        const consumed = await tx.refreshToken.updateMany({
          where: {
            id: storedToken.id,
            usedAt: null,
            revokedAt: null,
            expiresAt: {
              gt: now,
            },
            session: {
              is: {
                revokedAt: null,
                expiresAt: {
                  gt: now,
                },
              },
            },
          },
          data: {
            usedAt: now,
          },
        });

        if (consumed.count !== 1) {
          // Another request may have consumed this token first.
          // Re-read its latest state after the conditional update.
          const latestToken = await tx.refreshToken.findUnique({
            where: {
              id: storedToken.id,
            },
            select: {
              usedAt: true,
            },
          });

          if (latestToken && latestToken.usedAt !== null) {
            await tx.session.updateMany({
              where: {
                id: storedToken.sessionId,
                revokedAt: null,
              },
              data: {
                revokedAt: now,
              },
            });

            await tx.refreshToken.updateMany({
              where: {
                sessionId: storedToken.sessionId,
                revokedAt: null,
              },
              data: {
                revokedAt: now,
              },
            });

            return {
            status: RefreshTokenStatus.REUSE_DETECTED,
            sessionId: storedToken.sessionId,
          };
          }

          return { status: RefreshTokenStatus.INVALID };
        }

        // Do not let a replacement refresh token outlive its session.
        const newTokenExpiresAt = new Date(
          Math.min(
            now.getTime() + refreshTokenTtl * 1000,
            storedToken.session.expiresAt.getTime(),
          ),
        );

        // Store only the hash of the replacement token.
        const newRefreshToken = await tx.refreshToken.create({
          data: {
            sessionId: storedToken.sessionId,
            tokenHash: newTokenHash,
            expiresAt: newTokenExpiresAt,
          },
          select: {
            id: true,
            sessionId: true,
            expiresAt: true,
            createdAt: true,
          },
        });

        return {
          status: RefreshTokenStatus.ROTATED,
          userId: storedToken.session.userId,
          sessionId: storedToken.sessionId,
          refreshToken: newRefreshToken,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      },
    );
  }
}
