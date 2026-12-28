import { RegisterUserDto } from "./register.dto.js";
import { PickType } from '@nestjs/mapped-types'

export class LoginUserDto extends PickType(RegisterUserDto, [
    'email',
    'password'
] as const){}