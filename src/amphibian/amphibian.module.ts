import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Amphibian, AmphibianSchema } from './schemas/amphibian.schema';
import { AmphibianService } from './amphibian.service';
import { AmphibianController } from './amphibian.controller';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Amphibian.name, schema: AmphibianSchema }]),
  ],
  controllers: [AmphibianController],
  providers: [AmphibianService],
  exports: [AmphibianService],
})
export class AmphibianModule {}