import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEmail,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com', description: 'Email пользователя' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: '1234567890', description: 'Пароль (минимум 10 символов)', minLength: 10 })
  @MinLength(10)
  @IsNotEmpty()
  @IsString()
  password!: string;
}