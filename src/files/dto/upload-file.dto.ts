// src/files/dto/upload-file.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsIn } from 'class-validator';

export class UploadFileDto {
  @ApiProperty({ 
    type: 'string', 
    format: 'binary',
    description: 'Файл для загрузки (максимум 10MB)',
  })
  file: any;  // Express.Multer.File

  @ApiProperty({ 
    required: false, 
    enum: ['general', 'avatar'],
    description: 'Тип файла: avatar - для аватара (только изображения), general - для других файлов',
    default: 'general',
    example: 'avatar'
  })
  @IsOptional()
  @IsString()
  @IsIn(['general', 'avatar'], { message: 'type must be either "general" or "avatar"' })
  type?: 'general' | 'avatar';
}