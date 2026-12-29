import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { AccessTokenGuard, type AuthenticatedRequest as R } from '../auth/guards/access-token.guard.js';
import { AuthorizationGuard } from '../auth/authorization/guards/authorization.guard.js';
import { RequirePermissions as Need } from '../auth/authorization/decorators/require-permissions.decorator.js';
import { AdminService } from './admin.service.js';
import { CreateUserDto, IdsDto, PermissionDto, RoleDto, UpdateUserDto } from './dto/admin.dto.js';

@Controller('admin')
@UseGuards(AccessTokenGuard, AuthorizationGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('users') @Need('users.read')
  usersGet(@Req() r: R) {
    return this.admin.users(r.user!.id);
  }

  @Post('users') @Need('users.create')
  createUserPost(@Body() b: CreateUserDto) {
    return this.admin.createUser(b);
  }

  @Patch('users/:id') @Need('users.update')
  updateUserPatch(@Req() r: R, @Param('id', ParseUUIDPipe) id: string, @Body() b: UpdateUserDto) {
    return this.admin.updateUser(r.user!.id, id, b);
  }

  @Delete('users/:id') @Need('users.delete')
  deleteUserDelete(@Req() r: R, @Param('id', ParseUUIDPipe) id: string) {
    return this.admin.deleteUser(r.user!.id, id);
  }

  @Put('users/:id/roles') @Need('roles.assign')
  assignRolesPut(@Req() r: R, @Param('id', ParseUUIDPipe) id: string, @Body() b: IdsDto) {
    return this.admin.assignRoles(r.user!.id, id, b.ids);
  }

  @Get('roles') @Need('roles.read')
  catalogGet() {
    return this.admin.catalog();
  }

  @Post('roles') @Need('roles.create')
  saveRolePost(@Req() r: R, @Body() b: RoleDto) {
    return this.admin.saveRole(r.user!.id, b);
  }

  @Put('roles/:id') @Need('roles.update')
  saveRolePut(@Req() r: R, @Param('id', ParseUUIDPipe) id: string, @Body() b: RoleDto) {
    return this.admin.saveRole(r.user!.id, b, id);
  }

  @Delete('roles/:id') @Need('roles.delete')
  deleteRoleDelete(@Req() r: R, @Param('id', ParseUUIDPipe) id: string) {
    return this.admin.deleteRole(r.user!.id, id);
  }

  @Post('permissions') @Need('permissions.manage')
  savePermissionPost(@Req() r: R, @Body() b: PermissionDto) {
    return this.admin.savePermission(r.user!.id, b);
  }

  @Put('permissions/:id') @Need('permissions.manage')
  savePermissionPut(@Req() r: R, @Param('id', ParseUUIDPipe) id: string, @Body() b: PermissionDto) {
    return this.admin.savePermission(r.user!.id, b, id);
  }

  @Delete('permissions/:id') @Need('permissions.manage')
  deletePermissionDelete(@Req() r: R, @Param('id', ParseUUIDPipe) id: string) {
    return this.admin.deletePermission(r.user!.id, id);
  }
}
