import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { User, UserSchema } from '../users/schemas/user.schema';
import { RefreshToken, RefreshTokenSchema } from './schemas/refresh-token.schema';
import { YandexStrategy } from './strategies/yandex.strategy';
import { JwtRedisGuard } from './guards/jwt-redis.guard';
import { CacheService } from '../common/cache/cache.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: RefreshToken.name, schema: RefreshTokenSchema },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, YandexStrategy, CacheService, JwtRedisGuard],
  exports: [AuthService],
})
export class AuthModule {}