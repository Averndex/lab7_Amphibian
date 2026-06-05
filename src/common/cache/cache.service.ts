import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class CacheService {
  private readonly redis: Redis | null = null;
  private readonly logger = new Logger(CacheService.name);
  private readonly defaultTtl: number;
  private readonly prefix = 'amphibian:';

  constructor() {
    this.defaultTtl = parseInt(process.env.CACHE_TTL_DEFAULT || '300', 10);

    try {
      this.redis = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || undefined,
        retryStrategy: (times) => {
          if (times > 5) {
            this.logger.warn('Redis connection failed, continuing without cache');
            return null;
          }
          return Math.min(times * 100, 3000);
        },
      });

      this.redis.on('connect', () => {
        this.logger.log('✅ Redis connected successfully');
      });

      this.redis.on('error', (error: Error) => {
        this.logger.warn(`Redis error: ${error.message} — operating without cache`);
      });
    } catch (error: unknown) {
      const err = error as Error;
      this.logger.warn(`Failed to initialize Redis: ${err.message}, operating without cache`);
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.redis) return null;

    try {
      const fullKey = this.prefix + key;
      const data = await this.redis.get(fullKey);
      if (!data) return null;
      return JSON.parse(data) as T;
    } catch (error: unknown) {
      const err = error as Error;
      this.logger.error(`Failed to get key ${key}: ${err.message}`);
      return null;
    }
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    if (!this.redis) return;

    try {
      const fullKey = this.prefix + key;
      const serialized = JSON.stringify(value);
      const ttlMs = ttl || this.defaultTtl;
      await this.redis.setex(fullKey, ttlMs, serialized);
    } catch (error: unknown) {
      const err = error as Error;
      this.logger.error(`Failed to set key ${key}: ${err.message}`);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.redis) return;

    try {
      const fullKey = this.prefix + key;
      await this.redis.del(fullKey);
    } catch (error: unknown) {
      const err = error as Error;
      this.logger.error(`Failed to delete key ${key}: ${err.message}`);
    }
  }

  async delByPattern(pattern: string): Promise<void> {
    if (!this.redis) return;

    try {
      const fullPattern = this.prefix + pattern;
      const keys = await this.redis.keys(fullPattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error: unknown) {
      const err = error as Error;
      this.logger.error(`Failed to delete keys by pattern ${pattern}: ${err.message}`);
    }
  }

  isAvailable(): boolean {
    return this.redis !== null;
  }
}