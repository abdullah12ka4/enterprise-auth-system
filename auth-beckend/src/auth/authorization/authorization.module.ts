import { Module } from '@nestjs/common';

import { AuthorizationService } from './authorization.service.js';
import { AuthorizationGuard } from './guards/authorization.guard.js';
import { PrismaModule } from '../../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],

  providers: [AuthorizationService, AuthorizationGuard],

  exports: [AuthorizationService, AuthorizationGuard],
})
export class AuthorizationModule {}
