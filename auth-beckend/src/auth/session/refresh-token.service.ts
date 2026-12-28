import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';

@Injectable()
export class RefreshTokenService {
  generate() {
    // Generate 32 random bytes (256 bits of entropy).
    // Base64URL makes the token safe to transmit in HTTP requests.
    const randomSecret = randomBytes(32).toString('base64url');
    // Add a prefix to distinguish refresh tokens from other values.
    const token = `rt_${randomSecret}`;
    // Generate a SHA-256 hash of the original token.
    const tokenHash = this.hash(token);
    return {
      token,
      tokenHash,
    };
  }
  hash(token: string): string {
    return createHash('sha256').update(token, 'utf8').digest('hex');
  }
}
