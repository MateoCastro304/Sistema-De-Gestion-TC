import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ModifyQuoteItemInput } from '../../../core/application/use-cases/modify-quote-item.use-case';
import { RegisterQuoteItemInput } from '../../../core/application/use-cases/register-quote-item.use-case';
import { ItemChanges } from '../../../core/domain/entities/quote-item';
import { PartSelection } from '../../../core/domain/ports/part-directory.port';
import { ModifyQuoteItemRequestDto } from '../dto/modify-quote-item.request.dto';
import { RegisterQuoteItemRequestDto } from '../dto/register-quote-item.request.dto';

const NEW_PART_MODES = ['NEW', 'NEW_REVISION', 'NEW_VARIANT', 'NEW_WITHOUT_DRAWING'] as const;
const PART_TEXT_FIELDS = ['drawingNumber', 'revision', 'variant', 'name'] as const;

/** Del cuerpo HTTP a lo que reciben los casos de uso. */
export class QuoteItemRequestMapper {
  static toRegisterInput(
    dto: RegisterQuoteItemRequestDto,
    quotationId: number,
    userId: number,
  ): RegisterQuoteItemInput {
    return {
      quotationId,
      userId,
      part: QuoteItemRequestMapper.toPartSelection(dto.part),
      description: dto.description as string | undefined,
      quantity: dto.quantity as number | undefined,
      deliveryDays: dto.deliveryDays as number | undefined,
      documentIds: dto.documentIds,
      material: dto.material,
      ownProcesses: dto.ownProcesses,
      outsourcedProcesses: dto.outsourcedProcesses,
      painting: dto.painting,
      spareParts: dto.spareParts,
    };
  }

  static toModifyInput(dto: ModifyQuoteItemRequestDto, quotationId: number, itemId: number): ModifyQuoteItemInput {
    const changes: ItemChanges = {
      description: dto.description as string | undefined,
      quantity: dto.quantity as number | undefined,
      deliveryDays: dto.deliveryDays as number | undefined,
      documentIds: dto.documentIds,
      material: dto.material,
      painting: dto.painting,
      ownProcesses: dto.ownProcesses,
      outsourcedProcesses: dto.outsourcedProcesses,
      spareParts: dto.spareParts,
    };
    if (Object.values(changes).every((value) => value === undefined)) {
      throw QuoteItemRequestMapper.invalid('body', 'Enviá al menos un dato para modificar el ítem.');
    }
    return { quotationId, itemId, changes };
  }

  private static toPartSelection(raw: Record<string, unknown>): PartSelection {
    if (raw.mode === 'EXISTING') {
      if (typeof raw.partId !== 'number' || !Number.isInteger(raw.partId) || raw.partId <= 0) {
        throw QuoteItemRequestMapper.invalid('part.partId', 'Elegí la pieza de la fábrica.');
      }
      return { mode: 'EXISTING', partId: raw.partId };
    }
    if (!NEW_PART_MODES.includes(raw.mode as (typeof NEW_PART_MODES)[number])) {
      throw QuoteItemRequestMapper.invalid('part.mode', 'Indicá cómo se identifica la pieza.');
    }
    const part: Record<string, unknown> = { mode: raw.mode };
    for (const field of PART_TEXT_FIELDS) {
      const value = raw[field];
      if (value !== undefined && value !== null && typeof value !== 'string') {
        throw QuoteItemRequestMapper.invalid(`part.${field}`, 'Tiene que ser un texto.');
      }
      if (value !== undefined) part[field] = value;
    }
    return part as PartSelection;
  }

  private static invalid(field: string, message: string) {
    return ValidationExceptionFactory.create([{ property: field, constraints: { invalid: message } }]);
  }
}
