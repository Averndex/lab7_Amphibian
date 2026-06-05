import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AmphibianService } from './amphibian.service';
import { Amphibian, AmphibianDocument } from './schemas/amphibian.schema';
import { CacheService } from '../common/cache/cache.service';

describe('AmphibianService', () => {
  let service: AmphibianService;
  let model: Model<AmphibianDocument>;
  let cacheService: CacheService;

  const mockAmphibian = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Лягушка',
    species: 'Озерная',
    price: 100,
    description: 'Зеленая',
    ownerId: '507f1f77bcf86cd799439012',
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockAmphibianModel = {
    new: jest.fn().mockResolvedValue(mockAmphibian),
    constructor: jest.fn().mockResolvedValue(mockAmphibian),
    create: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    updateOne: jest.fn(),
    countDocuments: jest.fn(),
    exec: jest.fn(),
    save: jest.fn(),
  };

  const mockCacheService = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    delByPattern: jest.fn(),
    isAvailable: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AmphibianService,
        {
          provide: getModelToken(Amphibian.name),
          useValue: mockAmphibianModel,
        },
        {
          provide: CacheService,
          useValue: mockCacheService,
        },
      ],
    }).compile();

    service = module.get<AmphibianService>(AmphibianService);
    model = module.get<Model<AmphibianDocument>>(getModelToken(Amphibian.name));
    cacheService = module.get<CacheService>(CacheService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new amphibian', async () => {
      const createDto = {
        name: 'Лягушка',
        species: 'Озерная',
        price: 100,
        description: 'Зеленая',
      };
      const userId = '507f1f77bcf86cd799439012';

      mockAmphibianModel.save = jest.fn().mockResolvedValue(mockAmphibian);
      mockAmphibianModel.create = jest.fn().mockResolvedValue(mockAmphibian);
      mockCacheService.delByPattern = jest.fn().mockResolvedValue(undefined);

      const result = await service.create(createDto, userId);
      
      expect(result).toBeDefined();
      expect(mockCacheService.delByPattern).toHaveBeenCalledWith('amphibian:list:*');
    });
  });

  describe('findAll', () => {
    it('should return paginated amphibians', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const mockData = [mockAmphibian];
      const mockTotal = 1;

      mockCacheService.get = jest.fn().mockResolvedValue(null);
      mockAmphibianModel.find = jest.fn().mockReturnValue({
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockData),
      });
      mockAmphibianModel.countDocuments = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockTotal),
      });
      mockCacheService.set = jest.fn().mockResolvedValue(undefined);

      const result = await service.findAll(paginationDto);
      
      expect(result.data).toEqual(mockData);
      expect(result.meta.total).toEqual(mockTotal);
      expect(result.meta.page).toEqual(1);
      expect(result.meta.limit).toEqual(10);
      expect(mockCacheService.set).toHaveBeenCalled();
    });

    it('should return cached data if available', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const cachedData = { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } };

      mockCacheService.get = jest.fn().mockResolvedValue(cachedData);

      const result = await service.findAll(paginationDto);
      
      expect(result).toEqual(cachedData);
      expect(mockAmphibianModel.find).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a single amphibian', async () => {
      const id = '507f1f77bcf86cd799439011';

      mockCacheService.get = jest.fn().mockResolvedValue(null);
      mockAmphibianModel.findOne = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockAmphibian),
      });
      mockCacheService.set = jest.fn().mockResolvedValue(undefined);

      const result = await service.findOne(id);
      
      expect(result).toEqual(mockAmphibian);
      expect(mockCacheService.set).toHaveBeenCalled();
    });

    it('should throw NotFoundException if amphibian not found', async () => {
      const id = '507f1f77bcf86cd799439011';

      mockCacheService.get = jest.fn().mockResolvedValue(null);
      mockAmphibianModel.findOne = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.findOne(id)).rejects.toThrow('Amphibian not found');
    });
  });

  describe('update', () => {
    it('should update an amphibian', async () => {
      const id = '507f1f77bcf86cd799439011';
      const updateDto = { price: 150 };
      const updatedAmphibian = { ...mockAmphibian, price: 150 };

      mockAmphibianModel.findOneAndUpdate = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(updatedAmphibian),
      });
      mockCacheService.del = jest.fn().mockResolvedValue(undefined);
      mockCacheService.delByPattern = jest.fn().mockResolvedValue(undefined);

      const result = await service.update(id, updateDto);
      
      expect(result.price).toEqual(150);
      expect(mockCacheService.del).toHaveBeenCalledWith(`amphibian:item:${id}`);
      expect(mockCacheService.delByPattern).toHaveBeenCalledWith('amphibian:list:*');
    });
  });

  describe('remove', () => {
    it('should soft delete an amphibian', async () => {
      const id = '507f1f77bcf86cd799439011';

      mockAmphibianModel.updateOne = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({ matchedCount: 1 }),
      });
      mockCacheService.del = jest.fn().mockResolvedValue(undefined);
      mockCacheService.delByPattern = jest.fn().mockResolvedValue(undefined);

      await service.remove(id);
      
      expect(mockCacheService.del).toHaveBeenCalledWith(`amphibian:item:${id}`);
      expect(mockCacheService.delByPattern).toHaveBeenCalledWith('amphibian:list:*');
    });

    it('should throw NotFoundException if amphibian not found', async () => {
      const id = '507f1f77bcf86cd799439011';

      mockAmphibianModel.updateOne = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({ matchedCount: 0 }),
      });

      await expect(service.remove(id)).rejects.toThrow('Amphibian not found');
    });
  });
});