import { Injectable } from '@nestjs/common';
import { QuotationListReader } from '../../domain/ports/quotation-list-reader.port';
import { StaffDirectory, StaffRef } from '../../domain/ports/staff-directory.port';

@Injectable()
export class ListQuotationResponsibles {
  constructor(
    private readonly list: QuotationListReader,
    private readonly staff: StaffDirectory,
  ) {}

  /** Los usuarios que crearon al menos una cotización, ordenados por nombre y apellido (alimenta un filtro). */
  async execute(): Promise<StaffRef[]> {
    const users: StaffRef[] = [];
    for (const id of await this.list.responsibleIds()) {
      users.push(await this.staff.user(id));
    }
    const collator = new Intl.Collator('es');
    return users.sort(
      (a, b) => collator.compare(a.firstName, b.firstName) || collator.compare(a.lastName, b.lastName),
    );
  }
}
