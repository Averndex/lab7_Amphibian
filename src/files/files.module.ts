// src/files/files.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { File, FileSchema } from './schemas/file.schema';
import { FilesService } from './files.service';
import { FilesController } from './files.controller';
import { MinioService } from './minio.service';
import { CacheService } from '../common/cache/cache.service';
import { FileValidationPipe } from './pipes/file-validation.pipe';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: File.name, schema: FileSchema }]),
  ],
  controllers: [FilesController],
  providers: [
    FilesService, 
    MinioService, 
    CacheService,
    FileValidationPipe,
    ConfigService,
  ],
  exports: [FilesService, MinioService, FileValidationPipe],
})
export class FilesModule {}