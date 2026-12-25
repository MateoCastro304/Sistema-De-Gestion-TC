import { PartialType } from '@nestjs/mapped-types';
import { IsInt, IsOptional, Min } from 'class-validator';
import { ItemRules } from '../../../core/domain/item-rules';
import { SatisfiesRule } from './item-rule.decorator';

const ID = 'Elegí el proveedor';

/** Material del ítem (contrato §3.13). Todos sus campos son obligatorios. */
export class MaterialDto {
  @SatisfiesRule((v) => ItemRules.id('materialId', v, 'Elegí el material'))
  materialId!: number;

  @SatisfiesRule((v) => ItemRules.text('presentation', v, 100, 'Ingresá la presentación'))
  presentation!: string;

  @SatisfiesRule((v) => ItemRules.unit('unit', v))
  unit!: 'KG' | 'M';

  @SatisfiesRule((v) => ItemRules.id('supplierId', v, ID))
  supplierId!: number;

  @SatisfiesRule((v) => ItemRules.amount('quantity', v, 'Ingresá la cantidad'))
  quantity!: number;

  @SatisfiesRule((v) => ItemRules.amount('unitPrice', v, 'Ingresá el precio'))
  unitPrice!: number;
}

/** En la modificación del ítem el material cambia solo los campos que llegan. */
export class MaterialChangesDto extends PartialType(MaterialDto) {}

export class OwnProcessDto {
  @IsOptional()
  @IsInt({ message: 'El número del proceso tiene que ser un entero.' })
  @Min(1, { message: 'El número del proceso tiene que ser un entero.' })
  id?: number;

  @SatisfiesRule((v) => ItemRules.id('processTypeId', v, 'Elegí el tipo de proceso'))
  processTypeId!: number;

  @SatisfiesRule((v) => ItemRules.text('description', v, 300, 'Ingresá la descripción'))
  description!: string;

  @SatisfiesRule((v) => ItemRules.amount('hoursPerUnit', v, 'Ingresá las horas por unidad'))
  hoursPerUnit!: number;

  @SatisfiesRule((v) => ItemRules.amount('hourlyRate', v, 'Ingresá el costo hora'))
  hourlyRate!: number;
}

export class OutsourcedProcessDto {
  @IsOptional()
  @IsInt({ message: 'El número del proceso tiene que ser un entero.' })
  @Min(1, { message: 'El número del proceso tiene que ser un entero.' })
  id?: number;

  @SatisfiesRule((v) => ItemRules.text('name', v, 100, 'Ingresá el nombre'))
  name!: string;

  @SatisfiesRule((v) => ItemRules.text('description', v, 300, 'Ingresá la descripción'))
  description!: string;

  @SatisfiesRule((v) => ItemRules.id('supplierId', v, ID))
  supplierId!: number;

  @SatisfiesRule((v) => ItemRules.amount('totalCost', v, 'Ingresá el costo total'))
  totalCost!: number;
}

export class PaintingDto {
  @SatisfiesRule((v) => ItemRules.text('paintType', v, 100, 'Ingresá el tipo de pintura'))
  paintType!: string;

  @SatisfiesRule((v) => ItemRules.id('supplierId', v, ID))
  supplierId!: number;

  @SatisfiesRule((v) => ItemRules.amount('liters', v, 'Ingresá los litros'))
  liters!: number;

  @SatisfiesRule((v) => ItemRules.amount('pricePerLiter', v, 'Ingresá el precio por litro'))
  pricePerLiter!: number;

  @SatisfiesRule((v) => ItemRules.amount('hoursPerUnit', v, 'Ingresá las horas por unidad'))
  hoursPerUnit!: number;

  @SatisfiesRule((v) => ItemRules.amount('hourlyRate', v, 'Ingresá el precio hora'))
  hourlyRate!: number;
}

/** En la modificación la pintura cambia solo los campos que llegan. */
export class PaintingChangesDto extends PartialType(PaintingDto) {}

export class SparePartDto {
  @IsOptional()
  @IsInt({ message: 'El número del repuesto tiene que ser un entero.' })
  @Min(1, { message: 'El número del repuesto tiene que ser un entero.' })
  id?: number;

  @SatisfiesRule((v) => ItemRules.text('description', v, 200, 'Ingresá la descripción'))
  description!: string;

  @SatisfiesRule((v) => ItemRules.id('supplierId', v, ID))
  supplierId!: number;

  @SatisfiesRule((v) => ItemRules.amount('quantityPerUnit', v, 'Ingresá la cantidad por unidad'))
  quantityPerUnit!: number;

  @SatisfiesRule((v) => ItemRules.amount('unitPrice', v, 'Ingresá el precio unitario'))
  unitPrice!: number;
}
