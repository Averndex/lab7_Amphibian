import { 
  Body, Post, Get, Controller, Query, Param, 
  Patch, Delete, HttpCode, Put, UseGuards, Req
} from '@nestjs/common';
import { AmphibianService } from './amphibian.service';
import { UpdateAmphibianDto } from './dto/update-amphibian.dto';
import { CreateAmphibianDto } from './dto/create-amphibian.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OwnershipGuard } from '../auth/guards/ownership.guard';
import type { Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiCookieAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';

@ApiTags('amphibian')
@UseGuards(JwtAuthGuard)
@Controller('amphibian')
export class AmphibianController {
  constructor(private readonly amphibianService: AmphibianService) {}

  @Post()
  @ApiOperation({ summary: 'Создать новую амфибию' })
  @ApiCookieAuth('access_token')
  @ApiResponse({ status: 201, description: 'Амфибия создана' })
  @ApiResponse({ status: 401, description: 'Не авторизован' })
  create(
    @Req() request: Request,
    @Body() createAmphibianDto: CreateAmphibianDto,
  ) {
    const userId = request['user'].sub;
    return this.amphibianService.create(createAmphibianDto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Получить всех амфибий (с пагинацией)' })
  @ApiCookieAuth('access_token')
  @ApiQuery({ name: 'page', required: false, example: 1, description: 'Номер страницы' })
  @ApiQuery({ name: 'limit', required: false, example: 10, description: 'Количество на странице' })
  @ApiResponse({ status: 200, description: 'Успешный ответ' })
  findAll(@Query() paginationQueryDto: PaginationQueryDto) {
    return this.amphibianService.findAll(paginationQueryDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить амфибию по ID' })
  @ApiParam({ name: 'id', description: 'UUID амфибии' })
  @ApiCookieAuth('access_token')
  @ApiResponse({ status: 200, description: 'Амфибия найдена' })
  @ApiResponse({ status: 404, description: 'Амфибия не найдена' })
  findId(@Param('id') id: string) {
    return this.amphibianService.findOne(id);
  }

  @UseGuards(OwnershipGuard)
  @Patch(':id')
  @ApiOperation({ summary: 'Частичное обновление амфибии' })
  @ApiParam({ name: 'id', description: 'UUID амфибии' })
  @ApiCookieAuth('access_token')
  @ApiResponse({ status: 200, description: 'Амфибия обновлена' })
  @ApiResponse({ status: 403, description: 'Нет прав (не владелец)' })
  @ApiResponse({ status: 404, description: 'Амфибия не найдена' })
  update(
    @Param('id') id: string,
    @Body() updateAmphibianDto: UpdateAmphibianDto
  ) {
    return this.amphibianService.update(id, updateAmphibianDto);
  }

  @UseGuards(OwnershipGuard)
  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Удалить амфибию (soft delete)' })
  @ApiParam({ name: 'id', description: 'UUID амфибии' })
  @ApiCookieAuth('access_token')
  @ApiResponse({ status: 204, description: 'Амфибия удалена' })
  @ApiResponse({ status: 403, description: 'Нет прав (не владелец)' })
  @ApiResponse({ status: 404, description: 'Амфибия не найдена' })
  remove(@Param('id') id: string) {
    return this.amphibianService.remove(id);
  }

  @UseGuards(OwnershipGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Полное обновление амфибии' })
  @ApiParam({ name: 'id', description: 'UUID амфибии' })
  @ApiCookieAuth('access_token')
  @ApiResponse({ status: 200, description: 'Амфибия полностью обновлена' })
  @ApiResponse({ status: 403, description: 'Нет прав (не владелец)' })
  updateFully(
    @Param('id') id: string,
    @Body() createAmphibianDto: CreateAmphibianDto
  ) {
    return this.amphibianService.updateFully(id, createAmphibianDto);
  }
}