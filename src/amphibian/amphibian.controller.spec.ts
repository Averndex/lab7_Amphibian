import { Test, TestingModule } from '@nestjs/testing';
import { AmphibianController } from './amphibian.controller';
import { AmphibianService } from './amphibian.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OwnershipGuard } from '../auth/guards/ownership.guard';

describe('AmphibianController', () => {
  let controller: AmphibianController;
  let service: AmphibianService;

  const mockAmphibianService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    updateFully: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AmphibianController],
      providers: [
        {
          provide: AmphibianService,
          useValue: mockAmphibianService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OwnershipGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AmphibianController>(AmphibianController);
    service = module.get<AmphibianService>(AmphibianService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});