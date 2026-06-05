// src/files/files.controller.ts
import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Req,
  Res,
  StreamableFile,
  BadRequestException,
  NotFoundException,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FilesService } from './files.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';
import type { Request, Response } from 'express';

interface MulterFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

@ApiTags('files')
@Controller('files')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  @ApiOperation({ summary: 'Загрузить файл' })
  @ApiQuery({ name: 'type', required: false, enum: ['general', 'avatar'] })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: MulterFile,
    @Req() req: Request,
    @Query('type') type: 'general' | 'avatar' = 'general',
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const userId = req['user'].sub;
    const isAvatar = type === 'avatar';
    
    const savedFile = await this.filesService.uploadFile(
      file.buffer,
      file.originalname,
      file.mimetype,
      file.size,
      userId,
      isAvatar,
    );

    return {
      id: savedFile._id,
      originalName: savedFile.originalName,
      size: savedFile.size,
      mimetype: savedFile.mimetype,
      url: `/files/${savedFile._id}`,
      createdAt: savedFile.createdAt,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Скачать файл по ID' })
  @ApiResponse({ status: 200, description: 'Файл успешно получен' })
  async downloadFile(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const userId = req['user'].sub;
    const { stream, metadata } = await this.filesService.getFile(id, userId);

    if (!stream) {
      throw new NotFoundException('File stream not available');
    }

    // ВСЕГДА возвращаем HTML с автоматическим скачиванием
    const downloadUrl = `${req.protocol}://${req.get('host')}/files/${id}/raw`;
    
    res.setHeader('Content-Type', 'text/html');
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Скачивание файла</title>
        <meta charset="utf-8">
        <script>
          // Автоматическое скачивание при загрузке страницы
          window.onload = function() {
            window.location.href = '${downloadUrl}';
          }
        </script>
      </head>
      <body style="text-align:center; padding-top:50px; font-family:Arial;">
        <h2> Файл "${metadata.originalName}"</h2>
        <p>Размер: ${(metadata.size / 1024).toFixed(2)} KB</p>
        <p>Тип: ${metadata.mimetype}</p>
        <p>Скачивание началось...</p>
        <p>Если скачивание не началось, <a href="${downloadUrl}">нажмите здесь</a></p>
      </body>
      </html>
    `);
  }

  @Get(':id/raw')
  @ApiOperation({ summary: 'Прямая ссылка на файл' })
  @ApiResponse({ status: 200, description: 'Файл' })
  async getRawFile(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const userId = req['user'].sub;
    const { stream, metadata } = await this.filesService.getFile(id, userId);

    if (!stream) {
      throw new NotFoundException('File stream not available');
    }

    res.setHeader('Content-Type', metadata.mimetype);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(metadata.originalName)}"`);
    res.setHeader('Content-Length', metadata.size);
    stream.pipe(res);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Удалить файл' })
  @ApiResponse({ status: 200, description: 'Файл успешно удален' })
  async deleteFile(
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    const userId = req['user'].sub;
    await this.filesService.deleteFile(id, userId);
    return { message: 'File deleted successfully' };
  }

  @Get()
  @ApiOperation({ summary: 'Получить список всех файлов пользователя' })
  @ApiResponse({ status: 200, description: 'Список файлов успешно получен' })
  async getUserFiles(@Req() req: Request) {
    const userId = req['user'].sub;
    const files = await this.filesService.getUserFiles(userId);
    
    return files.map(file => ({
      id: file._id,
      originalName: file.originalName,
      size: file.size,
      mimetype: file.mimetype,
      url: `/files/${file._id}`,
      createdAt: file.createdAt,
    }));
  }
}