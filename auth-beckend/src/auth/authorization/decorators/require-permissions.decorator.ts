import { SetMetadata } from '@nestjs/common' 

export const PERMISSIONS_KEY = 'required_permission';

export const RequirePermissions = (...permission: string[])=> SetMetadata(PERMISSIONS_KEY, permission);