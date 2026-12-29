import { ArrayUnique, IsArray, IsEmail, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { RegisterUserDto } from '../../auth/dto/register.dto.js';
import { UpdateProfileDto } from './update-profile.dto.js';

export class CreateUserDto extends RegisterUserDto {}
export class UpdateUserDto extends UpdateProfileDto {
  @IsOptional() @IsEmail() @MaxLength(254) email?: string;
}
export class IdsDto {
  @IsArray() @ArrayUnique() @IsUUID('4', { each: true }) ids: string[];
}
export class RoleDto extends IdsDto {
  @Matches(/^[A-Z][A-Z0-9_]{2,49}$/, { message: 'Role name: capitals, digits and _ only' }) name: string;
  @IsOptional() @IsString() @MaxLength(255) description?: string;
}
export class PermissionDto {
  @Matches(/^[a-z_]{2,80}$/) resource: string;
  @Matches(/^[a-z_]{2,80}$/) action: string;
  @IsOptional() @IsString() @MaxLength(255) description?: string;
}
