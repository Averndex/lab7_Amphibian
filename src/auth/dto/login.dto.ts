import {
  IsString,
  IsNotEmpty,
  IsEmail,
  MinLength,
} from 'class-validator';

export class LoginDto{

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @MinLength(10)
  @IsNotEmpty()
  @IsString()
  password!: string;
}