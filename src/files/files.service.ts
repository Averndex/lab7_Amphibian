import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { File, FileDocument } from './schemas/file.schema';
import { MinioService } from './minio.service';
import { CacheService } from '../common/cache/cache.service';
import { Readable } from 'stream';

@Injectable()
export class FilesService {
  // Допустимые MIME-типы для изображений
  private readonly allowedAvatarMimeTypes = ['image/png', 'image/jpeg', 'image/jpg'];
  private readonly maxSize: number;

  constructor(
    @InjectModel(File.name) private fileModel: Model<FileDocument>,
    private readonly minioService: MinioService,
    private readonly cacheService: CacheService,
  ) {
    this.maxSize = parseInt(process.env.MAX_FILE_SIZE || '10485760', 10);
  }

  async uploadFile(
    fileBuffer: Buffer,
    originalName: string,
    mimetype: string,
    size: number,
    userId: string,
    isAvatar: boolean = false,  
  ): Promise<FileDocument> {
    // 1. Валидация размера
    if (size > this.maxSize) {
      throw new BadRequestException(
        `File size exceeds ${this.maxSize} bytes (max ${this.maxSize / 1024 / 1024} MB)`
      );
    }

    // 2. Валидация MIME-типа для аватаров
    if (isAvatar && !this.allowedAvatarMimeTypes.includes(mimetype)) {
      throw new BadRequestException(
        `Invalid file type for avatar. Allowed types: ${this.allowedAvatarMimeTypes.join(', ')}`
      );
    }

    // Конвертируем буфер в поток
    const stream = Readable.from(fileBuffer);

    // Загрузка в MinIO
    const { objectKey, bucket } = await this.minioService.uploadFile(
      stream,
      originalName,
      mimetype,
      size,
    );

    // Сохранение метаданных
    const file = new this.fileModel({
      userId: new Types.ObjectId(userId),
      originalName,
      objectKey,
      size,
      mimetype,
      bucket,
    });

    const savedFile = await file.save();

    // Инвалидация кеша
    await this.cacheService.delByPattern(`files:user:${userId}:*`);

    return savedFile;
  }

  // Специальный метод для загрузки аватара
  async uploadAvatar(
    fileBuffer: Buffer,
    originalName: string,
    mimetype: string,
    size: number,
    userId: string,
  ): Promise<FileDocument> {
    // Передаем isAvatar = true для дополнительной валидации
    return this.uploadFile(fileBuffer, originalName, mimetype, size, userId, true);
  }

  async getFile(fileId: string, userId: string): Promise<{ stream: Readable; metadata: FileDocument }> {
    // Проверка кеша метаданных
    const cacheKey = `file:${fileId}:metadata`;
    let file = await this.cacheService.get<FileDocument>(cacheKey);

    if (!file) {
      file = await this.fileModel.findOne({
        _id: new Types.ObjectId(fileId),
        deletedAt: null,
      }).exec();

      if (!file) {
        throw new NotFoundException('File not found');
      }

      // Сохранение в кеш
      await this.cacheService.set(cacheKey, file, 300);
    }

    // Проверка владельца
    if (file.userId.toString() !== userId) {
      throw new ForbiddenException('You do not have access to this file');
    }

    // Получение потока из MinIO
    const stream = await this.minioService.getFileStream(file.objectKey);

    return { stream, metadata: file };
  }

  async deleteFile(fileId: string, userId: string): Promise<void> {
    const file = await this.fileModel.findOne({
      _id: new Types.ObjectId(fileId),
      deletedAt: null,
    }).exec();

    if (!file) {
      throw new NotFoundException('File not found');
    }

    if (file.userId.toString() !== userId) {
      throw new ForbiddenException('You do not have access to this file');
    }

    // Soft delete в БД
    file.deletedAt = new Date();
    await file.save();

    // Удаление из MinIO
    await this.minioService.deleteFile(file.objectKey);

    // Инвалидация кеша
    await this.cacheService.del(`file:${fileId}:metadata`);
    await this.cacheService.delByPattern(`files:user:${userId}:*`);
  }

  async getUserFiles(userId: string): Promise<FileDocument[]> {
    const cacheKey = `files:user:${userId}:list`;
    const cached = await this.cacheService.get<FileDocument[]>(cacheKey);

    if (cached) {
      return cached;
    }

    const files = await this.fileModel.find({
      userId: new Types.ObjectId(userId),
      deletedAt: null,
    }).exec();

    await this.cacheService.set(cacheKey, files, 300);
    return files;
  }
}