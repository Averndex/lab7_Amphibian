import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  MaxLength,
} from 'class-validator';

export class CreateAmphibianDto {
  @ApiProperty({ example: 'Лягушка', description: 'Название амфибии', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'Озерная', description: 'Вид/порода', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  species!: string;

  @ApiProperty({ example: 100, description: 'Цена в рублях' })
  @IsNumber()
  @IsNotEmpty()
  price!: number;

  @ApiProperty({ example: 'Зеленая лягушка', description: 'Описание', required: false })
  @IsString()
  @IsOptional()
  description?: string;
}