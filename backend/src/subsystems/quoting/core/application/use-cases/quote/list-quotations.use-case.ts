import { Injectable } from '@nestjs/common';
import { TextKey } from '../../../../../../shared/domain/text-key';
import { QuotingValidationError } from '../../../domain/errors/quoting-validation.error';
import { PartDirectory } from '../../../domain/ports/part-directory.port';
import { QuotationListFilter, QuotationListReader } from '../../../domain/ports/quotation-list-reader.port';
import { RequesterDirectory } from '../../../domain/ports/requester-directory.port';
import { StaffDirectory, StaffRef } from '../../../domain/ports/staff-directory.port';

export type ListQuotationsInput = {
  factoryId?: number;
  managerId?: number;
  /** Número de plano o código interno, parcial. */
  drawing?: string;
  status?: string;
  responsibleId?: number;
  /** Texto de la descripción del trabajo de la solicitud. */
  search?: string;
  requestDateFrom?: string;
  requestDateTo?: string;
  page: number;
  limit: number;
};

export type QuotationListItem = {
  id: number;
  code: string;
  status: string;
  request: { id: number; code: string; requestDate: string; description: string };
  manager: { factoryId: number; id: number; firstName: string; lastName: string | null };
  factory: { id: number; legalName: string; code: string };
  responsible: StaffRef;
  currency: string;
  itemCount: number;
  finalPrice: number | null;
  expiresAt: string | null;
};

export type QuotationListResult = { items: QuotationListItem[]; total: number; page: number; limit: number };

@Injectable()
export class ListQuotations {
  constructor(
    private readonly list: QuotationListReader,
    private readonly parts: PartDirectory,
    private readonly requesters: RequesterDirectory,
    private readonly staff: StaffDirectory,
  ) {}

  /** Consulta las cotizaciones (CU-15): valida los filtros, los traduce y completa los nombres de otros subsistemas. */
  async execute(input: ListQuotationsInput): Promise<QuotationListResult> {
    ListQuotations.validate(input);
    const { page, limit } = input;
    const empty = { items: [], total: 0, page, limit };

    const drawing = input.drawing?.trim();
    const partIds = drawing ? await this.parts.findIdsByText(drawing) : undefined;
    if (partIds?.length === 0) {
      return empty;
    }

    const descriptionKey = input.search ? TextKey.create(input.search).getValue() : '';
    const filter: QuotationListFilter = {
      factoryId: input.factoryId,
      managerId: input.managerId,
      partIds,
      status: input.status,
      responsibleId: input.responsibleId,
      descriptionKey: descriptionKey || undefined,
      requestDateFrom: input.requestDateFrom,
      requestDateTo: input.requestDateTo,
    };
    const { records, total } = await this.list.search(filter, { page, limit });

    const factories = await this.resolve(
      records.map((record) => record.managerFactoryId),
      (id) => this.requesters.factory(id),
    );
    const managers = await this.resolve(
      records.map((record) => `${record.managerFactoryId}/${record.managerId}`),
      (key) => {
        const [factoryId, managerId] = key.split('/').map(Number);
        return this.requesters.manager(factoryId, managerId);
      },
    );
    const users = await this.resolve(
      records.map((record) => record.responsibleUserId),
      (id) => this.staff.user(id),
    );

    const items = records.map((record): QuotationListItem => {
      const factory = factories.get(record.managerFactoryId)!;
      const manager = managers.get(`${record.managerFactoryId}/${record.managerId}`)!;
      return {
        id: record.id,
        code: record.code,
        status: record.status,
        request: record.request,
        manager: {
          factoryId: manager.factoryId,
          id: manager.id,
          firstName: manager.firstName,
          lastName: manager.lastName,
        },
        factory: { id: factory.id, legalName: factory.legalName, code: factory.code },
        responsible: users.get(record.responsibleUserId)!,
        currency: record.currency,
        itemCount: record.itemCount,
        finalPrice: record.finalPrice,
        expiresAt: record.expiresAt,
      };
    });
    return { items, total, page, limit };
  }

  /** Pide una sola vez cada referencia repetida de la página. */
  private async resolve<K, V>(keys: K[], load: (key: K) => Promise<V>): Promise<Map<K, V>> {
    const resolved = new Map<K, V>();
    for (const key of new Set(keys)) {
      resolved.set(key, await load(key));
    }
    return resolved;
  }

  private static validate(input: ListQuotationsInput): void {
    if (input.managerId !== undefined && input.factoryId === undefined) {
      throw new QuotingValidationError('managerId', 'Para filtrar por encargado hay que indicar la fábrica.');
    }
    if (input.requestDateFrom && input.requestDateTo && input.requestDateFrom > input.requestDateTo) {
      throw new QuotingValidationError(
        'requestDateTo',
        'El rango de fechas es inválido: la fecha «desde» es posterior a la fecha «hasta».',
      );
    }
  }
}
