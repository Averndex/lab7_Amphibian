import { CanActivate, ExecutionContext, Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Request } from 'express';
import { Amphibian, AmphibianDocument } from '../../amphibian/schemas/amphibian.schema';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(
    @InjectModel(Amphibian.name) private amphibianModel: Model<AmphibianDocument>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const user = request['user'];
    const idParam = request.params.id;

    // Проверяем, что id - это строка, а не массив
    if (!idParam || Array.isArray(idParam)) {
      throw new NotFoundException('Invalid resource identifier');
    }

    const id = idParam as string;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Проверяем, что id - валидный ObjectId
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid ID format');
    }

    const amphibian = await this.amphibianModel
      .findOne({ _id: new Types.ObjectId(id), deletedAt: null })
      .exec();

    if (!amphibian) {
      throw new NotFoundException('Resource not found');
    }

    // Преобразуем ObjectId к строке для сравнения
    if (amphibian.ownerId.toString() !== user.sub) {
      throw new ForbiddenException('You are not the owner');
    }

    return true;
  }
}