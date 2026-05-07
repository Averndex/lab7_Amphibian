import {
  IsString,
  IsNotEmpty,
  IsEmail,
  MinLength,
} from 'class-validator';

export class RegisterDto {


  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @MinLength(10)
  @IsNotEmpty()
  @IsString()
  password!: string;

}