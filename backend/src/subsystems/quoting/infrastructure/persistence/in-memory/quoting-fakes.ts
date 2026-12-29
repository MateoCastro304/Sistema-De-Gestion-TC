import { ClockPort } from '../../../../../shared/clock/clock.port';
import { SystemClock } from '../../../../../shared/clock/system-clock';
import {
  CatalogDirectory,
  CatalogReferences,
  ItemCatalog,
  MaterialRef,
  ProcessTypeRef,
  SupplierRef,
} from '../../../core/domain/ports/catalog-directory.port';
import { DocumentNotFound } from '../../../core/domain/errors/document-not-found.error';
import { MaterialNotFound } from '../../../core/domain/errors/material-not-found.error';
import { ProcessTypeNotFound } from '../../../core/domain/errors/process-type-not-found.error';
import { SupplierNotFound } from '../../../core/domain/errors/supplier-not-found.error';
import { ItemWorkOrder, ItemWorkOrders } from '../../../core/domain/ports/item-work-orders.port';
import {
  QuotationHistoryReader,
  QuotationHistoryRecord,
} from '../../../core/domain/ports/quotation-history-reader.port';
import { ItemDocument, ItemDocuments } from '../../../core/domain/ports/item-documents.port';
import {
  NewPurchaseOrderDocument,
  PurchaseOrderDocument,
  PurchaseOrderDocuments,
} from '../../../core/domain/ports/purchase-order-documents.port';
import { DocumentUploadTicket } from '../../../core/domain/ports/request-documents.port';
import {
  CreatedWorkOrder,
  NewAwardedWorkOrder,
  WorkOrderCreator,
} from '../../../core/domain/ports/work-order-creator.port';
import { PartDirectory, PartRef, PartSelection } from '../../../core/domain/ports/part-directory.port';
import {
  QuotationListFilter,
  QuotationListReader,
  QuotationListRecord,
} from '../../../core/domain/ports/quotation-list-reader.port';
import { QuotationHeaderReader, QuotationRecord } from '../../../core/domain/ports/quotation-header-reader.port';
import {
  FactoryRef,
  ManagerRef,
  RequesterDirectory,
  RequesterKey,
  RequesterProfile,
} from '../../../core/domain/ports/requester-directory.port';
import { RequestHistoryReader, RequestHistoryRecord } from '../../../core/domain/ports/request-history-reader.port';
import { RequestOffer, RequestOffersReader } from '../../../core/domain/ports/request-offers-reader.port';
import { StaffDirectory, StaffRef } from '../../../core/domain/ports/staff-directory.port';

/** Piezas en memoria. Registra lo que se pidió, para que los specs lo comprueben. */
export class FakePartDirectory extends PartDirectory {
  readonly parts = new Map<number, PartRef & { factoryId: number }>();
  readonly deleted: number[] = [];
  /** Lo que se rechaza al registrar, por número de plano o por id de pieza existente. */
  readonly rejections = new Map<string, Error>();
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
    const rejected = this.rejections.get(
      input.part.mode === 'EXISTING' ? String(input.part.partId) : (input.part.drawingNumber ?? ''),
    );
    if (rejected) throw rejected;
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

  async listWithoutDrawing(factoryId: number, code?: string) {
    const items = [...this.parts.values()].filter(
      (part) =>
        part.factoryId === factoryId &&
        part.drawingNumber === null &&
        (code === undefined || part.internalCode === code),
    );
    return { items, nextInternalCode: 'OXY-0001' };
  }

  async findIdsByText(text: string): Promise<number[]> {
    const key = text.toLowerCase().replace(/[\s-]/g, '');
    return [...this.parts.values()]
      .filter((part) => (part.drawingNumber ?? '').toLowerCase().replace(/[\s-]/g, '').includes(key))
      .map((part) => part.id);
  }

  async getMany(ids: number[]): Promise<PartRef[]> {
    return ids
      .map((id) => this.parts.get(id))
      .filter((part): part is PartRef & { factoryId: number } => part !== undefined);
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
    const materials = references.materialIds.map(
      (id) => this.materialRefs.find((ref) => ref.id === id) ?? this.missing(new MaterialNotFound(id)),
    );
    const processTypes = references.processTypeIds.map(
      (id) => this.processTypeRefs.find((ref) => ref.id === id) ?? this.missing(new ProcessTypeNotFound(id)),
    );
    const suppliers = references.supplierIds.map(
      (id) => this.supplierRefs.find((ref) => ref.id === id) ?? this.missing(new SupplierNotFound(id)),
    );
    return { materials, processTypes, suppliers };
  }

  private missing(error: Error): never {
    throw error;
  }
}

/** Archivos en memoria. Registra qué se asoció a qué pieza. */
export class FakeItemDocuments extends ItemDocuments {
  readonly attached: { documentIds: string[]; quoteRequestId: number; partId: number; treePartIds: number[] }[] = [];
  /** Lo que rechaza `attach` para un archivo en particular. */
  readonly rejections = new Map<string, Error>();
  /** Ids que no existen. */
  readonly missing = new Set<string>();
  /** Error con el que falla `attach` (por ejemplo, un archivo que ya es de otra pieza). */
  attachError: Error | null = null;

  async assertExist(documentIds: string[]): Promise<void> {
    const absent = documentIds.find((id) => this.missing.has(id));
    if (absent !== undefined) {
      throw new DocumentNotFound(absent);
    }
  }

  async attach(input: {
    documentIds: string[];
    quoteRequestId: number;
    partId: number;
    treePartIds: number[];
  }): Promise<void> {
    const failure =
      this.attachError ?? input.documentIds.map((id) => this.rejections.get(id)).find((error) => error !== undefined);
    if (failure) {
      throw failure;
    }
    this.attached.push(input);
  }

  async describe(documentIds: string[]): Promise<ItemDocument[]> {
    return documentIds.map((id) => ({ id }));
  }
}

/** Reloj fijo: por omisión, hoy es el viernes 04/12/2026. */
export class FakeClock extends ClockPort {
  constructor(private readonly date = '2026-12-04') {
    super();
  }

  now(): Date {
    return new Date(`${this.date}T12:00:00.000Z`);
  }
  dateOf(instant: Date): string {
    return new SystemClock().dateOf(instant);
  }

  today(): string {
    return this.date;
  }
  endOfDay(date: string): Date {
    return new Date(`${date}T23:59:59.999Z`);
  }
}

export class FakeQuotationHeaderReader extends QuotationHeaderReader {
  async read(quotationId: number): Promise<QuotationRecord> {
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
        managerFactoryId: 2,
        managerId: 1,
        assigneeUserId: 3,
      },
      responsibleUserId: 7,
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

/** Lista en memoria: devuelve lo que se cargó y registra con qué filtros y página se la consultó. */
export class FakeQuotationListReader extends QuotationListReader {
  records: QuotationListRecord[] = [];
  total = 0;
  responsibles: number[] = [];
  readonly searches: { filter: QuotationListFilter; page: { page: number; limit: number } }[] = [];

  async search(filter: QuotationListFilter, page: { page: number; limit: number }) {
    this.searches.push({ filter, page });
    return { records: this.records, total: this.total };
  }

  async ofRequest(requestId: number): Promise<QuotationListRecord[]> {
    return this.records.filter((record) => record.request.id === requestId);
  }

  async responsibleIds(): Promise<number[]> {
    return this.responsibles;
  }
}

export class FakeRequestOffersReader extends RequestOffersReader {
  offers: RequestOffer[] = [];

  async ofRequests(requestIds: number[]): Promise<RequestOffer[]> {
    return this.offers.filter((offer) => requestIds.includes(offer.requestId));
  }
}

export class FakeRequestHistoryReader extends RequestHistoryReader {
  readonly byRequest = new Map<number, RequestHistoryRecord[]>();

  async ofRequest(requestId: number): Promise<RequestHistoryRecord[]> {
    return this.byRequest.get(requestId) ?? [];
  }
}

/** Encargado y fábrica fijos del solicitante. */
export class FakeRequesterDirectory extends RequesterDirectory {
  async find(): Promise<RequesterProfile | null> {
    return null;
  }

  async findMatching(): Promise<RequesterKey[]> {
    return [];
  }

  async manager(factoryId: number, managerId: number): Promise<ManagerRef> {
    return { factoryId, id: managerId, firstName: 'Martín', lastName: 'Pérez' };
  }

  async factory(factoryId: number): Promise<FactoryRef> {
    return { id: factoryId, legalName: 'OxyCAM', code: 'OXY', paymentTerms: null };
  }
}

export const purchaseOrderDocument = (overrides: Partial<PurchaseOrderDocument> = {}): PurchaseOrderDocument => ({
  id: 'doc-1',
  quotationId: 1,
  type: 'PURCHASE_ORDER',
  category: 'TWO_D',
  fileName: 'orden.pdf',
  extension: 'pdf',
  sizeBytes: 100,
  status: 'PROCESSING',
  thumbnailUrl: null,
  hasPrintable: false,
  ...overrides,
});

/** Documentos de órdenes de compra en memoria: registra lo que se pidió y distingue los confirmados. */
export class FakePurchaseOrderDocuments extends PurchaseOrderDocuments {
  readonly registered: NewPurchaseOrderDocument[] = [];
  /** Los documentos confirmados: solo estos los encuentra `find`. */
  confirmed: PurchaseOrderDocument[] = [];

  async register(document: NewPurchaseOrderDocument): Promise<{
    document: PurchaseOrderDocument;
    upload: DocumentUploadTicket;
  }> {
    this.registered.push(document);
    return {
      document: purchaseOrderDocument({
        quotationId: document.quotationId,
        fileName: document.fileName,
        extension: document.extension,
        sizeBytes: document.sizeBytes,
      }),
      upload: { url: 'https://storage.test/doc-1', headers: {}, expiresAt: new Date(0) },
    };
  }

  async confirm(quotationId: number, documentId: string): Promise<PurchaseOrderDocument> {
    return purchaseOrderDocument({ quotationId, id: documentId });
  }

  async find(quotationId: number, documentId: string): Promise<PurchaseOrderDocument | null> {
    return this.confirmed.find((doc) => doc.quotationId === quotationId && doc.id === documentId) ?? null;
  }

  /** Para simular que la limpieza reservó el documento después de que `find` lo encontró. */
  unavailableToHold = false;
  /** Los documentos que se bloquearon. */
  readonly held: string[] = [];
  /** Los plazos con que se pidió la limpieza. */
  readonly purgeCutoffs: Date[] = [];

  async hold(quotationId: number, documentId: string): Promise<boolean> {
    if (this.unavailableToHold || !(await this.find(quotationId, documentId))) {
      return false;
    }
    this.held.push(documentId);
    return true;
  }

  /** Como `files`: de los confirmados, elimina los que `findInUse` no informa. */
  async purgeUnused(
    confirmedUpTo: Date,
    findInUse: (documentIds: string[]) => Promise<string[]>,
  ): Promise<{ purged: number; failed: number }> {
    this.purgeCutoffs.push(confirmedUpTo);
    const inUse = await findInUse(this.confirmed.map((doc) => doc.id));
    const unused = this.confirmed.filter((doc) => !inUse.includes(doc.id));
    this.confirmed = this.confirmed.filter((doc) => inUse.includes(doc.id));
    return { purged: unused.length, failed: 0 };
  }
}

/** Crea órdenes de trabajo en memoria: numera desde OT-0051 y puede fallar en la llamada que se indique. */
export class FakeWorkOrderCreator extends WorkOrderCreator {
  readonly created: NewAwardedWorkOrder[] = [];
  /** Número de llamada (desde 1) que falla; `null` si ninguna. */
  failOnCall: number | null = null;
  private nextId = 51;

  async createFor(order: NewAwardedWorkOrder): Promise<CreatedWorkOrder> {
    if (this.failOnCall === this.created.length + 1) {
      throw new Error('Falla simulada al crear la orden de trabajo');
    }
    this.created.push(order);
    const id = this.nextId++;
    return {
      id,
      code: `OT-${String(id).padStart(4, '0')}`,
      status: order.hasMaterial ? 'PENDING_MATERIAL_PURCHASE' : 'PENDING_CONSTRUCTION',
    };
  }
}

/** Usuarios fijos: el 3 es el asignado y el 7, el responsable. */
export class FakeStaffDirectory extends StaffDirectory {
  async user(userId: number): Promise<StaffRef> {
    return userId === 3
      ? { id: 3, firstName: 'Federico', lastName: 'Paz' }
      : { id: userId, firstName: 'Daniel', lastName: 'Castro' };
  }
}

/** Las órdenes de trabajo de los ítems, tal como las informa `work-orders`. */
export class FakeItemWorkOrders extends ItemWorkOrders {
  workOrders: ItemWorkOrder[] = [];

  async findByItemIds(quoteItemIds: number[]): Promise<ItemWorkOrder[]> {
    return this.workOrders.filter((order) => quoteItemIds.includes(order.quoteItemId));
  }
}

/** El historial de cambios de estado de las cotizaciones, por id de cotización. */
export class FakeQuotationHistoryReader extends QuotationHistoryReader {
  readonly records = new Map<number, QuotationHistoryRecord[]>();

  async ofQuotation(quotationId: number): Promise<QuotationHistoryRecord[]> {
    return this.records.get(quotationId) ?? [];
  }
}
