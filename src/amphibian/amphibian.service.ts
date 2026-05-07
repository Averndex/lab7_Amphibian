import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AmphibianItem } from './entities/amphibian-item.entity';
import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateAmphibianDto } from './dto/update-amphibian.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { CreateAmphibianDto } from './dto/create-amphibian.dto';

@Injectable()
export class AmphibianService {
  constructor(
    @InjectRepository(AmphibianItem)
    private readonly amphibianRepository: Repository<AmphibianItem>,
  ) {}

  async create(createAmphibianDto: CreateAmphibianDto, userId: string): Promise<AmphibianItem> {
    const amphibian = this.amphibianRepository.create({
      ...createAmphibianDto,
      owner: { id: userId }
    });
    return await this.amphibianRepository.save(amphibian);
  }

  async findAll(paginationQueryDto: PaginationQueryDto): Promise<{
    data: AmphibianItem[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const { page = 1, limit = 10 } = paginationQueryDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.amphibianRepository.findAndCount({
      skip,
      take: limit,
      relations: ['owner'],
    });

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  async findOne(id: string): Promise<AmphibianItem> {
    const amphibian = await this.amphibianRepository.findOne({
      where: { id },
      relations: ['owner'],
    });

    if (!amphibian) {
      throw new NotFoundException('Amphibian not found');
    }

    return amphibian;
  }

  async update(id: string, updateAmphibianDto: UpdateAmphibianDto): Promise<AmphibianItem> {
    const amphibian = await this.findOne(id);
    const merged = this.amphibianRepository.merge(amphibian, updateAmphibianDto);
    return await this.amphibianRepository.save(merged);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.amphibianRepository.softDelete(id);
  }

  async updateFully(id: string, createAmphibianDto: CreateAmphibianDto): Promise<AmphibianItem> {
    const amphibian = await this.findOne(id);
    
    // Полное обновление всех полей
    amphibian.name = createAmphibianDto.name;
    amphibian.species = createAmphibianDto.species;
    amphibian.price = createAmphibianDto.price;
    amphibian.description = createAmphibianDto.description || null;
    
    return await this.amphibianRepository.save(amphibian);
  }
}