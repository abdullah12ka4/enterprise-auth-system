import { AdminService } from './admin.service.js';
import { Module } from '@nestjs/common';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthorizationModule } from '../auth/authorization/authorization.module.js';
import { AdminController } from './admin.controller.js';

@Module({
  imports: [AuthModule, AuthorizationModule],
  controllers: [UserController, AdminController],
  providers: [UserService, AdminService]
})
export class UserModule {}
