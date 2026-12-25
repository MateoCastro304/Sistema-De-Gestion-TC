import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ModifyQuoteItemInput } from '../../../core/application/use-cases/quote-item/modify-quote-item.use-case';
import { RegisterQuoteItemInput } from '../../../core/application/use-cases/quote-item/register-quote-item.use-case';
import { ItemChanges } from '../../../core/domain/entities/quote-item.entity';
import { PartSelection } from '../../../core/domain/ports/part-directory.port';
import { ModifyQuoteItemRequestDto } from '../dto/modify-quote-item.request.dto';
import { QuoteItemPartDto } from '../dto/quote-item-part.dto';
import { RegisterQuoteItemRequestDto } from '../dto/register-quote-item.request.dto';

/** Del cuerpo HTTP, ya validado por el DTO, a lo que reciben los casos de uso. */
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
      description: dto.description as string,
      quantity: dto.quantity as number,
      deliveryDays: dto.deliveryDays as number,
      documentIds: dto.documentIds,
      material: QuoteItemRequestMapper.plain(dto.material) as RegisterQuoteItemInput['material'],
      ownProcesses: QuoteItemRequestMapper.plainAll(dto.ownProcesses),
      outsourcedProcesses: QuoteItemRequestMapper.plainAll(dto.outsourcedProcesses),
      painting: QuoteItemRequestMapper.plain(dto.painting),
      spareParts: QuoteItemRequestMapper.plainAll(dto.spareParts),
    };
  }

  static toModifyInput(dto: ModifyQuoteItemRequestDto, quotationId: number, itemId: number): ModifyQuoteItemInput {
    const changes: ItemChanges = {
      description: dto.description as string | undefined,
      quantity: dto.quantity as number | undefined,
      deliveryDays: dto.deliveryDays as number | undefined,
      documentIds: dto.documentIds,
      material: QuoteItemRequestMapper.plain(dto.material) as ItemChanges['material'],
      painting: QuoteItemRequestMapper.plain(dto.painting),
      ownProcesses: QuoteItemRequestMapper.plainAll(dto.ownProcesses),
      outsourcedProcesses: QuoteItemRequestMapper.plainAll(dto.outsourcedProcesses),
      spareParts: QuoteItemRequestMapper.plainAll(dto.spareParts),
    };
    if (Object.values(changes).every((value) => value === undefined)) {
      throw ValidationExceptionFactory.create([
        { property: 'body', constraints: { invalid: 'Enviá al menos un dato para modificar el ítem.' } },
      ]);
    }
    return { quotationId, itemId, changes };
  }

  private static toPartSelection(part: QuoteItemPartDto): PartSelection {
    if (part.mode === 'EXISTING') {
      return { mode: 'EXISTING', partId: part.partId as number };
    }
    return {
      mode: part.mode as 'NEW',
      ...QuoteItemRequestMapper.plain({
        drawingNumber: part.drawingNumber,
        revision: part.revision,
        variant: part.variant,
        name: part.name,
      }),
    };
  }

  /** El DTO declara todas sus propiedades, también las que no llegaron (`undefined`): el dominio las toma como "no cambia". */
  private static plain<T extends object>(value: T | null | undefined): Partial<T> | null | undefined {
    if (value === null || value === undefined) return value;
    return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined)) as Partial<T>;
  }

  private static plainAll<T extends object>(values: T[] | undefined): Partial<T>[] | undefined {
    return values?.map((value) => QuoteItemRequestMapper.plain(value) as Partial<T>);
  }
}
