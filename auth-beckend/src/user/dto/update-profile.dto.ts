import {
    IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { emptyToNull, trim } from '../../config/dto.validate.js';
import { Gender } from '../../enum/user.enum.js';

export class UpdateProfileDto {
  @trim()
  @ValidateIf((_, v) => v !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  firstName?: string;

  @emptyToNull()
  @IsString()
  @IsOptional()
  @MaxLength(50)
  lastName?: string;

  @emptyToNull()
  @IsOptional()
  @Matches(/^\+?[0-9 ()-]{7,20}$/, { message: 'Invalid phone number' })
  phoneNumber?: string | null;

  @emptyToNull()
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender | null;

  @emptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string | null;

  @emptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @emptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string | null;

  @emptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  zipCode?: string | null;
}
