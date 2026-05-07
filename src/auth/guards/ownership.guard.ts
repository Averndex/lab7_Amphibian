import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AmphibianItem } from '../../amphibian/entities/amphibian-item.entity';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(
    @InjectRepository(AmphibianItem)
    private readonly amphibianRepository: Repository<AmphibianItem>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const user = request['user'];
    const id = request.params.id as string;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const amphibian = await this.amphibianRepository.findOne({
      where: { id },
      relations: ['owner'],
    });

    if (!amphibian) {
      throw new NotFoundException('Resource not found');
    }

    if (!amphibian.owner || amphibian.owner.id !== user.sub) {
      throw new ForbiddenException('You are not the owner');
    }

    return true;
  }
}