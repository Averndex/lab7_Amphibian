import {CreateAmphibianDto} from './create-amphibian.dto';
import {PartialType} from '@nestjs//mapped-types';


export class UpdateAmphibianDto extends PartialType(CreateAmphibianDto) {}