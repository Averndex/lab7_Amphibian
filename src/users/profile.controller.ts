// src/users/profile.controller.ts
import { Controller, Get, Post, Body, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateProfileDto } from '../files/dto/update-profile.dto';
import { 
  ApiTags, 
  ApiOperation, 
  ApiBearerAuth, 
  ApiOkResponse, 
  ApiNotFoundResponse, 
  ApiUnauthorizedResponse,
  ApiBody  // ← ДОБАВЬТЕ ЭТОТ ИМПОРТ
} from '@nestjs/swagger';
import type { Request } from 'express';

@ApiTags('profile')
@Controller('profile')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProfileController {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Получение профиля текущего пользователя' })
  @ApiOkResponse({ description: 'Профиль успешно получен' })
  @ApiUnauthorizedResponse({ description: 'Не авторизован' })
  @ApiNotFoundResponse({ description: 'Пользователь не найден' })
  async getProfile(@Req() req: Request) {
    const userId = req['user'].sub;
    const user = await this.userModel.findById(userId).populate('avatarFileId').exec();
    
    if (!user) throw new Error('User not found');

    return {
      id: user._id,
      email: user.email,
      displayName: user.displayName,
      bio: user.bio,
      avatar: user.avatarFileId ? {
        id: user.avatarFileId._id,
        url: `/files/${user.avatarFileId._id}`,
      } : null,
      createdAt: user.createdAt,
    };
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Обновление профиля' })
  @ApiBody({ type: UpdateProfileDto })  // ← ДОБАВЬТЕ ЭТУ СТРОКУ!
  @ApiOkResponse({ description: 'Профиль успешно обновлен' })
  @ApiUnauthorizedResponse({ description: 'Не авторизован' })
  @ApiNotFoundResponse({ description: 'Пользователь не найден' })
  async updateProfile(
    @Req() req: Request, 
    @Body() updateProfileDto: UpdateProfileDto
  ) {
    const userId = req['user'].sub;
    
    const updateData: any = {};
    if (updateProfileDto.displayName !== undefined) updateData.displayName = updateProfileDto.displayName;
    if (updateProfileDto.bio !== undefined) updateData.bio = updateProfileDto.bio;
    if (updateProfileDto.avatarFileId !== undefined) {
      updateData.avatarFileId = new Types.ObjectId(updateProfileDto.avatarFileId);
    }

    const user = await this.userModel
      .findByIdAndUpdate(userId, { $set: updateData }, { new: true })
      .populate('avatarFileId')
      .exec();

    if (!user) throw new Error('User not found');

    return {
      id: user._id,
      email: user.email,
      displayName: user.displayName,
      bio: user.bio,
      avatar: user.avatarFileId ? {
        id: user.avatarFileId._id,
        url: `/files/${user.avatarFileId._id}`,
      } : null,
      updatedAt: user.updatedAt,
    };
  }
}