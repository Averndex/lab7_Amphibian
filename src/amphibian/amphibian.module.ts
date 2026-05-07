import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { AmphibianItem } from './entities/amphibian-item.entity';
import { AmphibianService } from './amphibian.service';
import { AmphibianController } from './amphibian.controller';
import { User } from '../users/users.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AmphibianItem, User])],
  controllers: [AmphibianController],
  providers: [AmphibianService],
  exports: [AmphibianService],
})
export class AmphibianModule {}