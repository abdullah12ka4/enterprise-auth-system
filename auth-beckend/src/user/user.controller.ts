import {
  Body, Controller, Patch, Post, Req, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
// import { Throttle } from '@nestjs/throttler';
import {
  AccessTokenGuard,
  type AuthenticatedRequest,
} from '../auth/guards/access-token.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UserService } from './user.service.js';
import { Throttle } from '../config/rate-limit.guard.js';
import { AuthorizationGuard } from '../auth/authorization/guards/authorization.guard.js';


@Controller('users/me')
@UseGuards(AccessTokenGuard, AuthorizationGuard) // users can change only their own account
export class UserController {
  constructor(private readonly users: UserService) {}

  @Patch()
  update(@Req() req: AuthenticatedRequest, @Body() body: UpdateProfileDto) {
    return this.users.updateProfile(req.user!.id, body);
  }

  @Post('avatar')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 64 * 1024, files: 1 } }),
  )
  avatar(
    @Req() req: AuthenticatedRequest,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    return this.users.updateAvatar(req.user!.id, file);
  }
}
