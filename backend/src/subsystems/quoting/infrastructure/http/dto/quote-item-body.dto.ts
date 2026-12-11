import { Type } from 'class-transformer';
import { IsArray, IsObject, IsOptional, IsUUID, ValidateNested } from 'class-validator';
import { OutsourcedProcessDto, OwnProcessDto, PaintingDto, SparePartDto } from './quote-item-components.dto';

/**
 * Lo que comparten el alta y la modificación de un ítem: la lista de archivos y los componentes. El DTO comprueba la
 * forma y el contenido de cada campo con las reglas del dominio, así un cuerpo mal formado se rechaza con `400` antes
 * de consultar nada. Lo que depende de varios datos juntos (qué pide cada `mode` de la pieza, que un proveedor sea del
 * tipo del componente) lo decide el dominio.
 */
export abstract class QuoteItemBodyDto {
  @IsOptional()
  @IsArray({ message: 'Los archivos tienen que ser una lista de identificadores.' })
  @IsUUID('all', { each: true, message: 'Alguno de los archivos no tiene un identificador válido.' })
  documentIds?: string[];

  /** Objeto: reemplaza la pintura completa. `null`: la quita. */
  @IsOptional()
  @IsObject({ message: 'La pintura tiene que ser un objeto, o null para quitarla.' })
  @ValidateNested()
  @Type(() => PaintingDto)
  painting?: PaintingDto | null;

  @IsOptional()
  @IsArray({ message: 'Los procesos propios tienen que ser una lista.' })
  @ValidateNested({ each: true })
  @Type(() => OwnProcessDto)
  ownProcesses?: OwnProcessDto[];

  @IsOptional()
  @IsArray({ message: 'Los procesos tercerizados tienen que ser una lista.' })
  @ValidateNested({ each: true })
  @Type(() => OutsourcedProcessDto)
  outsourcedProcesses?: OutsourcedProcessDto[];

  @IsOptional()
  @IsArray({ message: 'Los repuestos tienen que ser una lista.' })
  @ValidateNested({ each: true })
  @Type(() => SparePartDto)
  spareParts?: SparePartDto[];
}
