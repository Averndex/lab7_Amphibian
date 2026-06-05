// src/files/pipes/file-validation.pipe.ts
import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';


export interface UploadedFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

@Injectable()
export class FileValidationPipe implements PipeTransform {
  private readonly maxSize: number;
  private readonly allowedAvatarMimeTypes = ['image/png', 'image/jpeg', 'image/jpg'];
  private readonly allowedGeneralMimeTypes = [
    'image/png', 'image/jpeg', 'image/jpg',
    'application/pdf', 'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  constructor(private readonly configService: ConfigService) {
    this.maxSize = parseInt(
      this.configService.get('MAX_FILE_SIZE', '10485760'),
      10
    );
  }

  async transform(file: UploadedFile): Promise<UploadedFile> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    // Валидация размера
    if (file.size > this.maxSize) {
      const maxMB = this.maxSize / (1024 * 1024);
      throw new BadRequestException(
        `File size exceeds ${this.maxSize} bytes (max ${maxMB} MB). ` +
        `Current file size: ${(file.size / (1024 * 1024)).toFixed(2)} MB`
      );
    }

    return file;
  }

  // Метод для валидации аватара
  validateAvatar(file: UploadedFile): void {
    if (!this.allowedAvatarMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Invalid file type for avatar. Allowed types: ${this.allowedAvatarMimeTypes.join(', ')}. ` +
        `Received: ${file.mimetype}`
      );
    }
  }

  // Метод для валидации общего файла
  validateGeneralFile(file: UploadedFile): void {
    if (!this.allowedGeneralMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `File type ${file.mimetype} is not allowed. ` +
        `Allowed types: ${this.allowedGeneralMimeTypes.join(', ')}`
      );
    }
  }
}