import { Type } from 'class-transformer';
import { IsArray, IsEmpty, IsObject, IsOptional, ValidateIf, ValidateNested } from 'class-validator';
import { ItemRules } from '../../../core/domain/item-rules';
import { SatisfiesRule } from './item-rule.decorator';
import { MaterialDto, PaintingDto } from './quote-item-components.dto';
import { QuoteItemBodyDto } from './quote-item-body.dto';
import { QuoteItemPartDto } from './quote-item-part.dto';

const MATERIAL_REQUIRED = 'El material es obligatorio: elegilo de la lista o registrá uno nuevo';
const NOT_IN_COMPONENT = 'Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto';

/** Lo que declara un ítem nuevo en cualquier nivel: su tipo, su pieza y, si es un conjunto, sus componentes. */
export abstract class NewItemBodyDto extends QuoteItemBodyDto {
  @SatisfiesRule((v) => ItemRules.type(v))
  type!: unknown;

  @IsObject({ message: 'Indicá la pieza del ítem.' })
  @ValidateNested()
  @Type(() => QuoteItemPartDto)
  part!: QuoteItemPartDto;

  @SatisfiesRule((v) => ItemRules.description(v))
  description!: unknown;

  /** Obligatorio en una pieza individual; un conjunto o una reparación pueden no llevarlo. */
  @ValidateIf((body: NewItemBodyDto) => body.type === 'SINGLE_PART' || (body.material ?? null) !== null)
  @IsObject({ message: MATERIAL_REQUIRED })
  @ValidateNested()
  @Type(() => MaterialDto)
  material?: MaterialDto | null;

  @IsOptional()
  @IsObject({ message: 'La pintura tiene que ser un objeto, o null para quitarla.' })
  @ValidateNested()
  @Type(() => PaintingDto)
  painting?: PaintingDto | null;

  /** Que un conjunto tenga al menos uno lo decide el dominio (`422`). */
  @IsOptional()
  @SatisfiesRule((value, body) => {
    if ((body as NewItemBodyDto).type === 'SINGLE_PART' && Array.isArray(value) && value.length > 0) {
      throw new Error('Una pieza individual no tiene componentes');
    }
  })
  @IsArray({ message: 'Los componentes tienen que ser una lista.' })
  @ValidateNested({ each: true })
  @Type(() => NewComponentDto)
  components?: NewComponentDto[];
}

/** Un componente nuevo, del alta o de la modificación: lleva cantidad por conjunto y no tiene cantidad ni plazo. */
export class NewComponentDto extends NewItemBodyDto {
  @SatisfiesRule((v) => ItemRules.quantityPerAssembly(v))
  quantityPerAssembly!: unknown;

  @IsEmpty({ message: NOT_IN_COMPONENT })
  quantity?: unknown;

  @IsEmpty({ message: NOT_IN_COMPONENT })
  deliveryDays?: unknown;
}
