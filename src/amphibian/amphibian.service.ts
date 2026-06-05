import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Amphibian, AmphibianDocument } from './schemas/amphibian.schema';
import { CreateAmphibianDto } from './dto/create-amphibian.dto';
import { UpdateAmphibianDto } from './dto/update-amphibian.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { CacheService } from '../common/cache/cache.service';

@Injectable()
export class AmphibianService {
  constructor(
    @InjectModel(Amphibian.name) private amphibianModel: Model<AmphibianDocument>,
    private readonly cacheService: CacheService,
  ) {}

  async create(createAmphibianDto: CreateAmphibianDto, userId: string): Promise<AmphibianDocument> {
    const amphibian = new this.amphibianModel({
      ...createAmphibianDto,
      ownerId: new Types.ObjectId(userId),
    });
    
    const result = await amphibian.save();
    await this.cacheService.delByPattern('amphibian:list:*');
    
    return result;
  }

  async findAll(paginationQueryDto: PaginationQueryDto): Promise<{
    data: AmphibianDocument[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const { page = 1, limit = 10 } = paginationQueryDto;
    const cacheKey = `amphibian:list:page:${page}:limit:${limit}`;
    
    const cached = await this.cacheService.get<{
      data: AmphibianDocument[];
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const skip = (page - 1) * limit;
    const filter = { deletedAt: null };
    
    const [data, total] = await Promise.all([
      this.amphibianModel
        .find(filter)
        .skip(skip)
        .limit(limit)
        .populate('ownerId', 'email')
        .exec(),
      this.amphibianModel.countDocuments(filter).exec(),
    ]);

    const totalPages = Math.ceil(total / limit);
    const result = {
      data,
      meta: { total, page, limit, totalPages },
    };

    await this.cacheService.set(cacheKey, result, 300);
    
    return result;
  }

  async findOne(id: string): Promise<AmphibianDocument> {
    const cacheKey = `amphibian:item:${id}`;
    
    const cached = await this.cacheService.get<AmphibianDocument>(cacheKey);
    if (cached) {
      return cached;
    }

    const amphibian = await this.amphibianModel
      .findOne({ _id: new Types.ObjectId(id), deletedAt: null })
      .populate('ownerId', 'email')
      .exec();

    if (!amphibian) {
      throw new NotFoundException('Amphibian not found');
    }

    await this.cacheService.set(cacheKey, amphibian);
    
    return amphibian;
  }

  async update(id: string, updateAmphibianDto: UpdateAmphibianDto): Promise<AmphibianDocument> {
    const amphibian = await this.amphibianModel
      .findOneAndUpdate(
        { _id: new Types.ObjectId(id), deletedAt: null },
        { $set: updateAmphibianDto },
        { new: true, runValidators: true }
      )
      .exec();

    if (!amphibian) {
      throw new NotFoundException('Amphibian not found');
    }

    await this.cacheService.del(`amphibian:item:${id}`);
    await this.cacheService.delByPattern('amphibian:list:*');
    
    return amphibian;
  }

  async updateFully(id: string, createAmphibianDto: CreateAmphibianDto): Promise<AmphibianDocument> {
    const amphibian = await this.amphibianModel
      .findOneAndUpdate(
        { _id: new Types.ObjectId(id), deletedAt: null },
        { $set: createAmphibianDto },
        { new: true, runValidators: true }
      )
      .exec();

    if (!amphibian) {
      throw new NotFoundException('Amphibian not found');
    }

    await this.cacheService.del(`amphibian:item:${id}`);
    await this.cacheService.delByPattern('amphibian:list:*');
    
    return amphibian;
  }

  async remove(id: string): Promise<void> {
    const result = await this.amphibianModel
      .updateOne(
        { _id: new Types.ObjectId(id), deletedAt: null },
        { $set: { deletedAt: new Date() } }
      )
      .exec();

    if (result.matchedCount === 0) {
      throw new NotFoundException('Amphibian not found');
    }

    await this.cacheService.del(`amphibian:item:${id}`);
    await this.cacheService.delByPattern('amphibian:list:*');
  }
}