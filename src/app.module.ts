import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AmphibianModule } from './amphibian/amphibian.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { FilesModule } from './files/files.module';  // ← ЗАКОММЕНТИРОВАТЬ
import { CacheModule } from './common/cache/cache.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGO_URI'),
      }),
    }),
    CacheModule.forRoot(),
    UsersModule,
    AmphibianModule,
    AuthModule,
    FilesModule,  // ← ЗАКОММЕНТИРОВАТЬ
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}