import { IsIn, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';
import { ItemRules } from '../../../core/domain/item-rules';
import { SatisfiesRule } from './item-rule.decorator';

const MODES = ['EXISTING', 'NEW', 'NEW_REVISION', 'NEW_VARIANT', 'NEW_WITHOUT_DRAWING'];
const text = (max: number) => ({ message: `Tiene como máximo ${max} caracteres` });
const isText = { message: 'Tiene que ser un texto.' };

/** La pieza del ítem, según su `mode` (contrato §3.13). Qué campos exige cada modo lo decide el dominio. */
export class QuoteItemPartDto {
  @IsIn(MODES, { message: 'Indicá cómo se identifica la pieza.' })
  mode!: string;

  @ValidateIf((part: QuoteItemPartDto) => part.mode === 'EXISTING' || part.partId !== undefined)
  @SatisfiesRule((v) => ItemRules.id('partId', v, 'Elegí la pieza de la fábrica.'))
  partId?: unknown;

  @IsOptional()
  @IsString(isText)
  @MaxLength(60, text(60))
  drawingNumber?: string | null;

  @IsOptional()
  @IsString(isText)
  @MaxLength(20, text(20))
  revision?: string | null;

  @IsOptional()
  @IsString(isText)
  @MaxLength(500, text(500))
  variant?: string | null;

  @IsOptional()
  @IsString(isText)
  @MaxLength(120, text(120))
  name?: string | null;
}
