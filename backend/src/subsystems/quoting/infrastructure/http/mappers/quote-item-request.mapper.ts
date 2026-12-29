import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import {
  ComponentChangeInput,
  ItemChangesInput,
  ModifyQuoteItemInput,
} from '../../../core/application/use-cases/quote-item/modify-quote-item.use-case';
import {
  NewComponentInput,
  RegisterQuoteItemInput,
} from '../../../core/application/use-cases/quote-item/register-quote-item.use-case';
import { ItemType } from '../../../core/domain/value-objects/item-components.vo';
import { PartSelection } from '../../../core/domain/ports/part-directory.port';
import { ModifyQuoteItemRequestDto } from '../dto/modify-quote-item.request.dto';
import { NewComponentDto, NewItemBodyDto } from '../dto/new-quote-item.dto';
import { ComponentChangesDto, ItemChangesBodyDto } from '../dto/quote-item-changes.dto';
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
      ...QuoteItemRequestMapper.newItem(dto),
      quantity: dto.quantity as number,
      deliveryDays: dto.deliveryDays as number,
    };
  }

  static toModifyInput(
    dto: ModifyQuoteItemRequestDto,
    quotationId: number,
    itemId: number,
  ): Omit<ModifyQuoteItemInput, 'userId'> {
    const changes: ItemChangesInput = {
      ...QuoteItemRequestMapper.changes(dto),
      quantity: dto.quantity as number | undefined,
      deliveryDays: dto.deliveryDays as number | undefined,
    };
    if (Object.values(changes).every((value) => value === undefined)) {
      throw ValidationExceptionFactory.create([
        { property: 'body', constraints: { invalid: 'Enviá al menos un dato para modificar el ítem.' } },
      ]);
    }
    return { quotationId, itemId, changes };
  }

  /** Un ítem o un componente nuevo, con sus componentes. */
  private static newItem(dto: NewItemBodyDto) {
    return {
      type: dto.type as ItemType,
      part: QuoteItemRequestMapper.toPartSelection(dto.part),
      description: dto.description as string,
      documentIds: dto.documentIds,
      material: QuoteItemRequestMapper.plain(dto.material),
      ownProcesses: QuoteItemRequestMapper.plainAll(dto.ownProcesses),
      outsourcedProcesses: QuoteItemRequestMapper.plainAll(dto.outsourcedProcesses),
      painting: QuoteItemRequestMapper.plain(dto.painting),
      spareParts: QuoteItemRequestMapper.plainAll(dto.spareParts),
      components: dto.components?.map((component): NewComponentInput => QuoteItemRequestMapper.newComponent(component)),
    };
  }

  private static newComponent(dto: NewComponentDto): NewComponentInput {
    return { ...QuoteItemRequestMapper.newItem(dto), quantityPerAssembly: dto.quantityPerAssembly as number };
  }

  /** Lo que cambia de un ítem en cualquier nivel: lo que no llegó queda en `undefined`. */
  private static changes(dto: ItemChangesBodyDto): ItemChangesInput {
    return {
      description: dto.description as string | undefined,
      documentIds: dto.documentIds,
      material: QuoteItemRequestMapper.plain(dto.material),
      painting: QuoteItemRequestMapper.plain(dto.painting),
      ownProcesses: QuoteItemRequestMapper.plainAll(dto.ownProcesses),
      outsourcedProcesses: QuoteItemRequestMapper.plainAll(dto.outsourcedProcesses),
      spareParts: QuoteItemRequestMapper.plainAll(dto.spareParts),
      components: dto.components?.map((component) => QuoteItemRequestMapper.componentChange(component)),
    };
  }

  private static componentChange(dto: ComponentChangesDto | NewComponentDto): ComponentChangeInput {
    if (!('id' in dto) || dto.id === undefined) {
      return QuoteItemRequestMapper.newComponent(dto as NewComponentDto);
    }
    return {
      ...QuoteItemRequestMapper.changes(dto),
      id: dto.id,
      quantityPerAssembly: dto.quantityPerAssembly as number | undefined,
    };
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
