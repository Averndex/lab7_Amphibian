import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AmphibianService } from './amphibian.service';
import { AmphibianItem } from './entities/amphibian-item.entity';
import { Repository } from 'typeorm';

describe('AmphibianService', () => {
  let service: AmphibianService;
  let repository: Repository<AmphibianItem>;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    merge: jest.fn(),
    softDelete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AmphibianService,
        {
          provide: getRepositoryToken(AmphibianItem),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<AmphibianService>(AmphibianService);
    repository = module.get<Repository<AmphibianItem>>(getRepositoryToken(AmphibianItem));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});