import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

const AVATAR_PATH = '/uploads/avatars/';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async updateProfile(userId: string, data: UpdateProfileDto) {
    await this.prisma.user.update({ where: { id: userId }, data });
    return { message: 'Profile updated' };
  }

  async updateAvatar(userId: string, file?: { buffer: Buffer }) {
    // Check the file's real first bytes, not the name or type the client sent.
    if (!file || file.buffer.subarray(0, 3).toString('hex') !== 'ffd8ff') {
      throw new BadRequestException('Upload a JPEG image');
    }
    const dir = join(process.cwd(), AVATAR_PATH);
    const name = `${randomUUID()}.jpg`; // never use the client's file name
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), file.buffer);

    const old = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatar: true },
    });
    const avatar = AVATAR_PATH + name;
    await this.prisma.user.update({ where: { id: userId }, data: { avatar } });

    if (old?.avatar?.startsWith(AVATAR_PATH)) {
      const oldName = old.avatar.slice(AVATAR_PATH.length);
      await unlink(join(dir, oldName)).catch(() => undefined);
    }
    return { message: 'Profile picture updated', avatar };
  }
}
