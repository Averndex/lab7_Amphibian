import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CacheService } from '../../common/cache/cache.service';

@Injectable()
export class JwtRedisGuard extends JwtAuthGuard {
  constructor(private readonly cacheService: CacheService) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Сначала вызываем родительский синхронный метод
    const isValid = super.canActivate(context);
    if (!isValid) {
      throw new UnauthorizedException('Invalid token signature');
    }

    const request = context.switchToHttp().getRequest();
    const user = request['user'];
    const jti = user?.jti;

    if (!jti) {
      throw new UnauthorizedException('Token missing JTI');
    }

    // Проверяем наличие JTI в Redis
    const cacheKey = `auth:access:${user.sub}:${jti}`;
    const isValidToken = await this.cacheService.get(cacheKey);

    if (!isValidToken) {
      throw new UnauthorizedException('Token has been revoked');
    }

    return true;
  }
}