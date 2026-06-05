// src/users/dto/update-profile.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsMongoId, Length, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateProfileDto {
  @ApiPropertyOptional({ 
    example: 'Алексей', 
    description: 'Отображаемое имя пользователя',
    minLength: 2,
    maxLength: 50,
  })
  @IsOptional()
  @IsString()
  @Length(2, 50, { message: 'Display name must be between 2 and 50 characters' })
  displayName?: string;

  @ApiPropertyOptional({ 
    example: 'Люблю амфибий и программирование!', 
    description: 'Информация о себе',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Bio must not exceed 500 characters' })
  bio?: string;

  @ApiPropertyOptional({ 
    example: '507f1f77bcf86cd799439011', 
    description: 'ID аватара (из POST /files) - должен быть валидным MongoDB ObjectId',
  })
  @IsOptional()
  @IsMongoId({ message: 'avatarFileId must be a valid MongoDB ObjectId' })
  @Type(() => String)
  avatarFileId?: string;
}