import { Module, Global } from '@nestjs/common';
import { CacheService } from './cache.service';

@Global()
export class CacheModule {
  static forRoot() {
    return {
      module: CacheModule,
      providers: [CacheService],
      exports: [CacheService],
    };
  }
}