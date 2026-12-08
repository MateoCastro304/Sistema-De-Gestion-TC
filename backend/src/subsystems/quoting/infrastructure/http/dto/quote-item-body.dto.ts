import { Allow, IsArray, IsObject, IsOptional, IsUUID, ValidateIf } from 'class-validator';
import {
  MaterialData,
  OutsourcedProcessData,
  OwnProcessData,
  PaintingData,
  SparePartData,
} from '../../../core/domain/value-objects/item-components';

/**
 * Lo que comparten el alta y la modificación de un ítem. El DTO solo comprueba la forma (que un objeto sea un objeto,
 * que una lista sea una lista): el contenido de cada dato lo valida el dominio, que informa el campo y el mensaje.
 */
export abstract class QuoteItemBodyDto {
  @Allow()
  description?: unknown;

  @Allow()
  quantity?: unknown;

  @Allow()
  deliveryDays?: unknown;

  @IsOptional()
  @IsArray({ message: 'Los archivos tienen que ser una lista de identificadores.' })
  @IsUUID('all', { each: true, message: 'Alguno de los archivos no tiene un identificador válido.' })
  documentIds?: string[];

  @ValidateIf((body: QuoteItemBodyDto) => body.material !== undefined)
  @IsObject({ message: 'El material es obligatorio: elegilo de la lista o registrá uno nuevo' })
  material?: Partial<MaterialData>;

  @IsOptional()
  @IsObject({ message: 'La pintura tiene que ser un objeto, o null para quitarla.' })
  painting?: Partial<PaintingData> | null;

  @IsOptional()
  @IsArray({ message: 'Los procesos propios tienen que ser una lista.' })
  @IsObject({ each: true, message: 'Cada proceso propio tiene que ser un objeto.' })
  ownProcesses?: Partial<OwnProcessData>[];

  @IsOptional()
  @IsArray({ message: 'Los procesos tercerizados tienen que ser una lista.' })
  @IsObject({ each: true, message: 'Cada proceso tercerizado tiene que ser un objeto.' })
  outsourcedProcesses?: Partial<OutsourcedProcessData>[];

  @IsOptional()
  @IsArray({ message: 'Los repuestos tienen que ser una lista.' })
  @IsObject({ each: true, message: 'Cada repuesto tiene que ser un objeto.' })
  spareParts?: Partial<SparePartData>[];
}
