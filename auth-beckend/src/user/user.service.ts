import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

const MAX_AVATAR_BYTES = 64 * 1024; // 64 KB max (frontend optimizes icons to ~4–20 KB)

function detectImageMimeType(buffer: Buffer): 'image/webp' | 'image/jpeg' | null {
  // Check the real magic bytes, never trust the client's filename or Content-Type header.
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async updateProfile(userId: string, data: UpdateProfileDto) {
    await this.prisma.user.update({ where: { id: userId }, data });
    return { message: 'Profile updated' };
  }

  async updateAvatar(userId: string, file?: { buffer: Buffer }) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Upload a WebP or JPEG image');
    }
    if (file.buffer.length > MAX_AVATAR_BYTES) {
      throw new BadRequestException('Optimized avatar must be 64 KB or smaller');
    }

    const mimeType = detectImageMimeType(file.buffer);
    if (!mimeType) {
      throw new BadRequestException('Upload a WebP or JPEG image');
    }

    // Store the compact optimized avatar icon directly as a data URL in PostgreSQL
    // so uploads work identically on localhost and Vercel serverless with no extra storage service.
    const avatar = `data:${mimeType};base64,${file.buffer.toString('base64')}`;
    await this.prisma.user.update({ where: { id: userId }, data: { avatar } });

    return { message: 'Profile picture updated', avatar };
  }

  async findAll() {
  return this.prisma.user.findMany({
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      avatar: true,
      createdAt: true,
    },
  });
}
}
