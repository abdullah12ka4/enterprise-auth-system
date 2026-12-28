import { IsString, Matches } from 'class-validator';

export class RefreshTokenDto {
  @IsString()
  @Matches(/^rt_[A-Za-z0-9_-]{43}$/, {
    message: 'Invalid refresh token format',
  })
  refreshToken: string;
}
