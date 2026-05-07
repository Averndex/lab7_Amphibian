import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { User } from '../users/users.entity';
import { RefreshToken } from './refresh-token.entity';
import { YandexStrategy } from './strategies/yandex.strategy';

@Module({
  imports: [TypeOrmModule.forFeature([User, RefreshToken])],
  controllers: [AuthController],
  providers: [AuthService, YandexStrategy],  // Добавить YandexStrategy
  exports: [AuthService],
})

export class AuthModule {}