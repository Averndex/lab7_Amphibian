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

@UseGuards(JwtAuthGuard)
@Controller('amphibian')
export class AmphibianController {
  constructor(private readonly amphibianService: AmphibianService) {}

  @Post()
  create(
    @Req() request: Request,
    @Body() createAmphibianDto: CreateAmphibianDto,
  ) {
    const userId = request['user'].sub;
    return this.amphibianService.create(createAmphibianDto, userId);
  }

  @Get()
  findAll(@Query() paginationQueryDto: PaginationQueryDto) {
    return this.amphibianService.findAll(paginationQueryDto);
  }

  @Get(':id')
  findId(@Param('id') id: string) {
    return this.amphibianService.findOne(id);
  }

  @UseGuards(OwnershipGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAmphibianDto: UpdateAmphibianDto
  ) {
    return this.amphibianService.update(id, updateAmphibianDto);
  }

  @UseGuards(OwnershipGuard)
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.amphibianService.remove(id);
  }

  @UseGuards(OwnershipGuard)
  @Put(':id')
  updateFully(
    @Param('id') id: string,
    @Body() createAmphibianDto: CreateAmphibianDto
  ) {
    return this.amphibianService.updateFully(id, createAmphibianDto);
  }
}