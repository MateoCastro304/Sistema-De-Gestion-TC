import { plainToInstance, Transform, Type } from 'class-transformer';
import { IsArray, IsEmpty, IsInt, IsObject, IsOptional, Min, ValidateIf, ValidateNested } from 'class-validator';
import { ItemRules } from '../../../core/domain/item-rules';
import { SatisfiesRule } from './item-rule.decorator';
import { NewComponentDto } from './new-quote-item.dto';
import { MaterialChangesDto, PaintingChangesDto } from './quote-item-components.dto';
import { QuoteItemBodyDto } from './quote-item-body.dto';

const NOT_MODIFIABLE = 'El tipo de ítem y la pieza no se modifican';
const NOT_IN_COMPONENT = 'Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto';
const COMPONENT_ID = 'El identificador del componente tiene que ser un entero.';

/** Lo que se puede cambiar de un ítem en cualquier nivel: solo cambia lo que llega (D-95, D-107). */
export abstract class ItemChangesBodyDto extends QuoteItemBodyDto {
  @IsEmpty({ message: NOT_MODIFIABLE })
  type?: unknown;

  @IsEmpty({ message: NOT_MODIFIABLE })
  part?: unknown;

  @ValidateIf((body: ItemChangesBodyDto) => body.description !== undefined)
  @SatisfiesRule((v) => ItemRules.description(v))
  description?: unknown;

  /** `null` lo quita: en una pieza individual lo rechaza el dominio, que conoce el tipo. */
  @IsOptional()
  @IsObject({ message: 'El material es obligatorio: elegilo de la lista o registrá uno nuevo' })
  @ValidateNested()
  @Type(() => MaterialChangesDto)
  material?: MaterialChangesDto | null;

  /** Objeto: cambian los campos que llegan. Que estén todos si no tenía pintura lo revisa el dominio. */
  @IsOptional()
  @IsObject({ message: 'La pintura tiene que ser un objeto, o null para quitarla.' })
  @ValidateNested()
  @Type(() => PaintingChangesDto)
  painting?: PaintingChangesDto | null;

  /** La lista completa que tiene que quedar. Cada elemento con `id` modifica; sin `id`, es un componente nuevo. */
  @ValidateIf((body: ItemChangesBodyDto) => body.components !== undefined)
  @IsArray({ message: 'Los componentes tienen que ser una lista.' })
  @ValidateNested({ each: true })
  @Transform(({ value }) =>
    Array.isArray(value)
      ? value.map((element: { id?: unknown } | null) =>
          element?.id === undefined
            ? plainToInstance(NewComponentDto, element)
            : plainToInstance(ComponentChangesDto, element),
        )
      : (value as unknown),
  )
  components?: (ComponentChangesDto | NewComponentDto)[];
}

export class ComponentChangesDto extends ItemChangesBodyDto {
  @IsInt({ message: COMPONENT_ID })
  @Min(1, { message: COMPONENT_ID })
  id!: number;

  @ValidateIf((body: ComponentChangesDto) => body.quantityPerAssembly !== undefined)
  @SatisfiesRule((v) => ItemRules.quantityPerAssembly(v))
  quantityPerAssembly?: unknown;

  @IsEmpty({ message: NOT_IN_COMPONENT })
  quantity?: unknown;

  @IsEmpty({ message: NOT_IN_COMPONENT })
  deliveryDays?: unknown;
}
