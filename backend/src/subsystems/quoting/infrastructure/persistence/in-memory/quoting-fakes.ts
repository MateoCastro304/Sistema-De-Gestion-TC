import { ClockPort } from '../../../../../shared/clock/clock.port';
import {
  CatalogDirectory,
  CatalogReferences,
  ItemCatalog,
  MaterialRef,
  ProcessTypeRef,
  SupplierRef,
} from '../../../core/domain/ports/catalog-directory.port';
import { MaterialNotFound } from '../../../core/domain/errors/material-not-found.error';
import { ProcessTypeNotFound } from '../../../core/domain/errors/process-type-not-found.error';
import { SupplierNotFound } from '../../../core/domain/errors/supplier-not-found.error';
import { ItemDocument, ItemDocuments } from '../../../core/domain/ports/item-documents.port';
import { PartDirectory, PartRef, PartSelection } from '../../../core/domain/ports/part-directory.port';
import { QuotationHeader, QuotationHeaderReader } from '../../../core/domain/ports/quotation-header.reader';

/** Piezas en memoria. Registra lo que se pidió, para que los specs lo comprueben. */
export class FakePartDirectory extends PartDirectory {
  readonly parts = new Map<number, PartRef & { factoryId: number }>();
  readonly deleted: number[] = [];
  private nextId = 1;

  add(factoryId: number, overrides: Partial<PartRef> = {}): PartRef {
    const part = {
      id: this.nextId++,
      drawingNumber: 'P-450',
      revision: 'B',
      variant: null,
      internalCode: null,
      name: 'Brida ciega 4"',
      ...overrides,
      factoryId,
    };
    this.parts.set(part.id, part);
    return part;
  }

  async register(input: { factoryId: number; userId: number; part: PartSelection }): Promise<PartRef> {
    if (input.part.mode === 'EXISTING') {
      const part = this.parts.get(input.part.partId);
      if (!part) throw new Error(`Pieza ${input.part.partId} inexistente en el fake`);
      return part;
    }
    return this.add(input.factoryId, {
      drawingNumber: input.part.drawingNumber ?? null,
      revision: input.part.revision ?? null,
      name: input.part.name ?? '',
    });
  }

  async findByDrawing(factoryId: number, drawingNumber: string, revision?: string | null) {
    const same = [...this.parts.values()].filter(
      (part) => part.factoryId === factoryId && part.drawingNumber === drawingNumber,
    );
    return {
      exactMatches: same.filter((part) => part.revision === (revision || null)),
      otherVersions: same.filter((part) => part.revision !== (revision || null)),
    };
  }

  async listWithoutDrawing(factoryId: number) {
    const items = [...this.parts.values()].filter((part) => part.factoryId === factoryId && part.drawingNumber === null);
    return { items, nextInternalCode: 'OXY-0001' };
  }

  async getMany(ids: number[]): Promise<PartRef[]> {
    return ids.map((id) => this.parts.get(id)).filter((part): part is PartRef & { factoryId: number } => part !== undefined);
  }

  async delete(partId: number): Promise<void> {
    this.deleted.push(partId);
    this.parts.delete(partId);
  }
}

/** Catálogo en memoria: lo que no se agregó no existe. */
export class FakeCatalogDirectory extends CatalogDirectory {
  readonly materialRefs: MaterialRef[] = [];
  readonly processTypeRefs: ProcessTypeRef[] = [];
  readonly supplierRefs: SupplierRef[] = [];

  async resolve(references: CatalogReferences): Promise<ItemCatalog> {
    const materials = references.materialIds.map((id) => this.materialRefs.find((ref) => ref.id === id) ?? this.missing(new MaterialNotFound(id)));
    const processTypes = references.processTypeIds.map((id) => this.processTypeRefs.find((ref) => ref.id === id) ?? this.missing(new ProcessTypeNotFound(id)));
    const suppliers = references.supplierIds.map((id) => this.supplierRefs.find((ref) => ref.id === id) ?? this.missing(new SupplierNotFound(id)));
    return { materials, processTypes, suppliers };
  }

  private missing(error: Error): never {
    throw error;
  }
}

/** Archivos en memoria. Registra qué se asoció a qué pieza. */
export class FakeItemDocuments extends ItemDocuments {
  readonly attached: { documentIds: string[]; quoteRequestId: number; partId: number }[] = [];

  async attach(input: { documentIds: string[]; quoteRequestId: number; partId: number }): Promise<ItemDocument[]> {
    this.attached.push(input);
    return input.documentIds.map((id) => ({ id }));
  }

  async describe(documentIds: string[]): Promise<ItemDocument[]> {
    return documentIds.map((id) => ({ id }));
  }
}

/** Reloj fijo: hoy es el viernes 04/12/2026. */
export class FakeClock extends ClockPort {
  now(): Date {
    return new Date('2026-12-04T12:00:00.000Z');
  }
  today(): string {
    return '2026-12-04';
  }
  endOfDay(date: string): Date {
    return new Date(`${date}T23:59:59.999Z`);
  }
}

export class FakeQuotationHeaderReader extends QuotationHeaderReader {
  async read(quotationId: number): Promise<QuotationHeader> {
    return {
      id: quotationId,
      code: `COT-1-${quotationId}`,
      sequence: 1,
      status: 'DRAFT',
      request: {
        id: 10,
        code: 'COT-1',
        status: 'IN_QUOTATION',
        requestDate: '2026-12-01',
        customerReference: null,
        description: 'Solicitud',
        manager: { factoryId: '2', id: '1', firstName: 'Martín', lastName: 'Pérez' },
        factory: { id: '2', legalName: 'OxyCAM', code: 'OXY', paymentTerms: null },
        assignee: { id: 3, firstName: 'Federico', lastName: 'Paz' },
      },
      responsible: { id: 7, firstName: 'Daniel', lastName: 'Castro' },
      currency: 'ARS',
      exchangeRate: 1380,
      validityDays: 10,
      notes: null,
      createdAt: '2026-12-01T10:00:00.000Z',
      quotedAt: null,
      expiresAt: null,
      commercialConditions: { paymentTerms: null, generalDiscount: null, downPaymentPercentage: null },
    };
  }
}
