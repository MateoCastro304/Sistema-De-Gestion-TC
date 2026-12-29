import { aDraftDetails } from './quotation-details';
import { ItemCatalog } from '../../../core/domain/ports/catalog-directory.port';
import { InMemoryTransactionManager } from '../../../../../shared/infrastructure/in-memory/in-memory-transaction-manager';
import { Quotation, QuotationStatus } from '../../../core/domain/entities/quotation.entity';
import { NewItemProps, QuoteItem } from '../../../core/domain/entities/quote-item.entity';
import { QuoteRequest, QuoteRequestStatus } from '../../../core/domain/entities/quote-request.entity';
import { QuotationInMemoryRepository } from './quotation.repository';
import { InMemoryQuoteRequestRepository } from './in-memory-quote-request.repository';
import { InMemoryPurchaseOrderRepository } from './in-memory-purchase-order.repository';
import { QuoteRequestDetails } from '../../../core/domain/value-objects/quote-request-details.vo';
import {
  FakeCatalogDirectory,
  FakeClock,
  FakeItemDocuments,
  FakeItemWorkOrders,
  FakePartDirectory,
  FakePurchaseOrderDocuments,
  FakeQuotationHeaderReader,
  FakeQuotationHistoryReader,
  FakeQuotationListReader,
  FakeRequesterDirectory,
  FakeStaffDirectory,
  FakeWorkOrderCreator,
} from './quoting-fakes';

export const QUOTATION_ID = 1;
export const REQUEST_ID = 10;
export const FACTORY_ID = 2;
export const REQUEST_NUMBER = 123;
export const USER_ID = 5;

/** Todo lo que necesitan los specs de los casos de uso de ítems de cotización. */
export class QuotingWorld {
  readonly transactions = new InMemoryTransactionManager();
  readonly quotations = new QuotationInMemoryRepository();
  readonly requests = new InMemoryQuoteRequestRepository();
  readonly parts = new FakePartDirectory();
  readonly catalog = new FakeCatalogDirectory();
  readonly documents = new FakeItemDocuments();
  readonly headers = new FakeQuotationHeaderReader();
  readonly list = new FakeQuotationListReader();
  readonly requesters = new FakeRequesterDirectory();
  readonly staff = new FakeStaffDirectory();
  readonly clock = new FakeClock();
  readonly purchaseOrders = new InMemoryPurchaseOrderRepository();
  readonly purchaseOrderDocuments = new FakePurchaseOrderDocuments();
  readonly workOrderCreator = new FakeWorkOrderCreator();
  readonly itemWorkOrders = new FakeItemWorkOrders();
  readonly quotationHistory = new FakeQuotationHistoryReader();

  constructor() {
    this.catalog.materialRefs.push({ id: 2, name: 'Acero', quality: '1045', active: true });
    this.catalog.processTypeRefs.push({ id: 2, name: 'Mecanizado Torno CNC' });
    this.catalog.supplierRefs.push(
      { id: 9, legalName: 'Hierros Ferreyra', kind: 'MATERIAL', active: true },
      { id: 10, legalName: 'Cromados San Vicente', kind: 'PROCESS', active: true },
      { id: 6, legalName: 'Pinturas Sur', kind: 'PAINT', active: true },
      { id: 8, legalName: 'Rodamientos SA', kind: 'REPLACEMENT', active: true },
    );
  }

  /** La solicitud COT-123 guardada, con el último número de orden que entregó. */
  request(overrides: { status?: QuoteRequestStatus; lastSequence?: number } = {}): QuoteRequest {
    const snapshot = {
      id: REQUEST_ID,
      number: REQUEST_NUMBER,
      status: overrides.status ?? 'PENDING',
      details: QuoteRequestDetails.reconstruct({
        requestDate: '2026-11-19',
        customerReference: null,
        description: 'Eje',
      }),
      factoryId: FACTORY_ID,
      managerId: 1,
      assigneeId: USER_ID,
      createdByUserId: USER_ID,
      createdAt: new Date('2026-11-19T12:00:00.000Z'),
    };
    this.requests.seed(snapshot, overrides.lastSequence ?? 0);
    return QuoteRequest.reconstruct(snapshot);
  }

  /** Una cotización guardada, con ítems de una pieza nueva cada uno. */
  quotation(
    overrides: { id?: number; status?: QuotationStatus; items?: number; paymentTerms?: string | null } = {},
  ): Quotation {
    const items = Array.from({ length: overrides.items ?? 0 }, (_, index) => {
      const part = this.parts.add(FACTORY_ID);
      return QuoteItem.create(this.itemProps(part.id), this.itemCatalog()).withId(index + 1);
    });
    return this.quotations.seed(
      Quotation.reconstruct({
        id: overrides.id ?? QUOTATION_ID,
        quoteRequestId: REQUEST_ID,
        factoryId: FACTORY_ID,
        status: overrides.status ?? 'DRAFT',
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: null,
        items,
        paymentTerms: overrides.paymentTerms ?? null,
        details: aDraftDetails(),
      }),
    );
  }

  /** El catálogo ya resuelto, con todo lo que cargó el mundo. */
  itemCatalog(): ItemCatalog {
    return {
      materials: this.catalog.materialRefs,
      processTypes: this.catalog.processTypeRefs,
      suppliers: this.catalog.supplierRefs,
    };
  }

  itemProps(partId: number, overrides: Partial<NewItemProps> = {}): NewItemProps {
    return {
      partId,
      description: 'Eje de transmisión',
      quantity: 5,
      deliveryDays: 15,
      material: { materialId: 2, presentation: 'Barra', unit: 'KG', supplierId: 9, quantity: 12, unitPrice: 2900 },
      ...overrides,
    };
  }
}
