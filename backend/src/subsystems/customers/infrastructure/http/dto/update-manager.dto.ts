import { PartialType } from '@nestjs/mapped-types';
import { CreateManagerDto } from './create-manager.dto';

/** Cualquiera de los datos del encargado. Que llegue al menos uno lo valida el caso de uso. */
export class UpdateManagerDto extends PartialType(CreateManagerDto) {}
