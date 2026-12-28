import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import { emptyToNull, trim } from '../../config/dto.validate.js';

export class RegisterUserDto {
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  firstName: string;

  @emptyToNull()
  @IsString()
  @IsOptional()
  @MaxLength(50)
  lastName?: string;

  @emptyToNull()
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  avatar?: string;

  @trim()
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;
}
