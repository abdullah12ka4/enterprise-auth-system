export enum RefreshTokenStatus {
  INVALID = 'invalid',
  REUSE_DETECTED = 'reuse_detected',
  ROTATED = 'rotated',
}
export type RefreshTokenRotationResult =
  | {
      status: RefreshTokenStatus.INVALID;
    }
  | {
      status: RefreshTokenStatus.REUSE_DETECTED;
      sessionId: string;
    }
  | {
      status: RefreshTokenStatus.ROTATED;
      userId: string;
      sessionId: string;
      refreshToken: {
        id: string;
        sessionId: string;
        expiresAt: Date;
        createdAt: Date;
      };
    };
