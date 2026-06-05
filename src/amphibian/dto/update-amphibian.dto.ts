import { CreateAmphibianDto } from './create-amphibian.dto';
import { PartialType } from '@nestjs/swagger';  // ← ИЗМЕНИТЬ (было @nestjs//mapped-types)

export class UpdateAmphibianDto extends PartialType(CreateAmphibianDto) {}