// src/files/minio.service.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';
import { Readable } from 'stream';

@Injectable()
export class MinioService implements OnModuleInit {
  private readonly logger = new Logger(MinioService.name);
  private minioClient: Minio.Client;
  private readonly bucket: string;

  constructor(private readonly configService: ConfigService) {
    this.bucket = this.configService.get('MINIO_BUCKET')!;
    
    const endPoint = this.configService.get('MINIO_ENDPOINT')!;
    const port = parseInt(this.configService.get('MINIO_PORT') || '9000', 10);
    const useSSL = this.configService.get('MINIO_USE_SSL') === 'true';
    const accessKey = this.configService.get('MINIO_ACCESS_KEY')!;
    const secretKey = this.configService.get('MINIO_SECRET_KEY')!;

    this.logger.log(`Connecting to MinIO: ${endPoint}:${port}, SSL: ${useSSL}`);
    
    this.minioClient = new Minio.Client({
      endPoint,
      port,
      useSSL,
      accessKey,
      secretKey,
    });
  }

  async onModuleInit() {
    await this.ensureBucket();
  }

  private async ensureBucket() {
    try {
      const exists = await this.minioClient.bucketExists(this.bucket);
      if (!exists) {
        await this.minioClient.makeBucket(this.bucket);
        this.logger.log(`✅ Bucket '${this.bucket}' created successfully`);
      } else {
        this.logger.log(`✅ Bucket '${this.bucket}' already exists`);
      }
    } catch (error) {
      const err = error as Error;
      this.logger.error(`Failed to create bucket: ${err.message}`);
    }
  }

  async uploadFile(
    stream: Readable,
    originalName: string,
    mimetype: string,
    size: number,
  ): Promise<{ objectKey: string; bucket: string }> {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    const extension = originalName.split('.').pop();
    const objectKey = `${timestamp}-${random}.${extension}`;

    try {
      await this.minioClient.putObject(
        this.bucket,
        objectKey,
        stream,
        size,
        { 'Content-Type': mimetype }
      );
      return { objectKey, bucket: this.bucket };
    } catch (error) {
      const err = error as Error;
      throw new Error(`Failed to upload file: ${err.message}`);
    }
  }

  async getFileStream(objectKey: string): Promise<Readable> {
    return await this.minioClient.getObject(this.bucket, objectKey);
  }

  async deleteFile(objectKey: string): Promise<void> {
    await this.minioClient.removeObject(this.bucket, objectKey);
    this.logger.log(`🗑️ File ${objectKey} deleted from MinIO`);
  }

  async fileExists(objectKey: string): Promise<boolean> {
    try {
      await this.minioClient.statObject(this.bucket, objectKey);
      return true;
    } catch {
      return false;
    }
  }
}