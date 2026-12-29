import { Injectable } from '@nestjs/common';
import { PartSearchCriteria } from '../../../domain/part-search-criteria';
import { PartDirectory, PartRef } from '../../../domain/ports/part-directory.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

export type PartWithIssuedCount = PartRef & { issuedQuotationCount: number };

export type FactoryPartsResult = {
  exact: PartWithIssuedCount[];
  others: PartWithIssuedCount[];
  nextInternalCode: string | null;
};

@Injectable()
export class SearchFactoryParts {
  constructor(
    private readonly parts: PartDirectory,
    private readonly quotations: QuotationRepository,
  ) {}

  /**
   * Busca las piezas de la fábrica con el criterio dado y le suma a cada una cuántas cotizaciones emitidas tiene,
   * sin contar los borradores (CU-14.1, A19).
   */
  async execute(input: { factoryId: number; criteria: PartSearchCriteria }): Promise<FactoryPartsResult> {
    const found = await input.criteria.find(input.factoryId, this.parts);
    const counts = await this.quotations.countIssuedQuotationsByPart(
      [...found.exact, ...found.others].map((part) => part.id),
    );
    const withCount = (part: PartRef): PartWithIssuedCount => ({
      ...part,
      issuedQuotationCount: counts.get(part.id) ?? 0,
    });
    return {
      exact: found.exact.map(withCount),
      others: found.others.map(withCount),
      nextInternalCode: found.nextInternalCode,
    };
  }
}
