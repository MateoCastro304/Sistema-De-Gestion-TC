import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { expectQuotationShape } from '../../shared/contract/quotation';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import { createPart } from '../../shared/factories/part.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext } from '../../shared/factories/quoting-db';
import { snapshotQuotationState } from '../../shared/factories/quote-request.factory';

describe('GET /quotations/:quotationId', () => {
  let app: INestApplication;
  let api: Api;
  let refs: ItemRefs;

  beforeAll(async () => {
    app = await startTestApp([CLOCK_OVERRIDE]);
    api = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
    refs = await createItemRefs();
  });

  describe('borrador con ítems', () => {
    it('devuelve datos generales, ítems con desglose, condiciones comerciales, totales y solicitud', async () => {
      const { factory, manager, quote, quoteRequest } = await createQuotationContext(api.userId);
      const part = await createPart({
        factoryId: factory.id,
        createdByUserId: api.userId,
        drawingNumber: 'P-450',
        revision: 'B',
      });
      const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs });
      const stored = await getPrisma().quote.update({
        where: { id: quote.id },
        data: {
          exchangeRate: 1050,
          validityDays: 7,
          notes: 'Entrega en planta',
          paymentTerms: 'Cheque a 60 días',
          downPaymentPercentage: 30,
          downPaymentAmount: 4500,
        },
      });
      const employee = await getPrisma().employee.findFirstOrThrow({ where: { user: { id: api.userId } } });
      const before = await snapshotQuotationState();

      const res = await api.get(`/quotations/${quote.id}`);

      const body = expectData(res, 200);
      expectQuotationShape(body);
      expect(Object.keys(body.items[0]).sort()).toEqual([
        'costs',
        'deliveryDays',
        'description',
        'discount',
        'documents',
        'generalDiscountAmount',
        'grossTotalPrice',
        'grossUnitPrice',
        'id',
        'itemDiscountAmount',
        'material',
        'outsourcedProcesses',
        'ownProcesses',
        'painting',
        'part',
        'position',
        'quantity',
        'spareParts',
        'totalPrice',
        'type',
        'unitPrice',
      ]);
      expect(Object.keys(body.items[0].part).sort()).toEqual([
        'drawingNumber',
        'id',
        'internalCode',
        'name',
        'otherItemCount',
        'revision',
        'variant',
      ]);
      expect(body).toEqual({
        id: quote.id,
        code: `COT-${quoteRequest.number}-1`,
        sequence: 1,
        status: 'DRAFT',
        request: {
          id: quoteRequest.id,
          code: `COT-${quoteRequest.number}`,
          status: 'PENDING',
          requestDate: '2026-12-01',
          customerReference: null,
          description: quoteRequest.description,
          manager: {
            factoryId: String(factory.id),
            id: String(manager.id),
            firstName: manager.name,
            lastName: manager.lastName,
          },
          factory: {
            id: String(factory.id),
            legalName: factory.name,
            code: factory.code,
            paymentTerms: factory.paymentTerms,
          },
          assignee: { id: api.userId, firstName: employee.firstName, lastName: employee.lastName },
        },
        responsible: { id: api.userId, firstName: employee.firstName, lastName: employee.lastName },
        currency: 'ARS',
        exchangeRate: 1050,
        validityDays: 7,
        notes: 'Entrega en planta',
        createdAt: stored.createdAt.toISOString(),
        quotedAt: null,
        expiresAt: null,
        projectedExpiresAt: '2026-12-01',
        items: [
          {
            id: item.id,
            position: 1,
            type: 'SINGLE_PART',
            part: {
              id: part.id,
              drawingNumber: 'P-450',
              revision: 'B',
              variant: null,
              internalCode: null,
              name: part.name,
              otherItemCount: 0,
            },
            description: 'Ítem de prueba',
            quantity: 5,
            deliveryDays: 10,
            documents: [],
            material: {
              materialId: refs.material.id,
              name: refs.material.name,
              quality: refs.material.quality,
              presentation: 'Barra',
              unit: 'KG',
              supplier: { id: refs.materialSupplier.id, legalName: refs.materialSupplier.legalName },
              quantity: 10,
              unitPrice: 1000,
              cost: 10000,
            },
            ownProcesses: [
              {
                id: 1,
                processTypeId: refs.processType.id,
                processTypeName: refs.processType.name,
                description: 'Torneado',
                hoursPerUnit: 0.5,
                hourlyRate: 2000,
                costPerUnit: 1000,
              },
            ],
            outsourcedProcesses: [],
            painting: null,
            spareParts: [],
            costs: { batchCost: 10000, unitCost: 1000, totalCost: 15000 },
            discount: null,
            generalDiscountAmount: 0,
            itemDiscountAmount: 0,
            grossUnitPrice: 3000,
            grossTotalPrice: 15000,
            unitPrice: 3000,
            totalPrice: 15000,
          },
        ],
        commercialConditions: {
          paymentTerms: 'Cheque a 60 días',
          generalDiscount: null,
          downPaymentPercentage: 30,
        },
        totals: {
          subtotal: 15000,
          generalDiscountAmount: 0,
          itemDiscountsAmount: 0,
          discountTotal: 0,
          finalPrice: 15000,
          downPaymentAmount: 4500,
        },
      });
      expect(await snapshotQuotationState()).toEqual(before);
    });
  });

  describe('identificador de la cotización', () => {
    it('responde 400 INVALID_PATH_PARAMETER si quotationId no es entero y no cambia nada', async () => {
      await createQuotationContext(api.userId);
      const before = await snapshotQuotationState();

      const res = await api.get('/quotations/abc');

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
        { field: 'quotationId', message: 'Debe ser un número entero válido.' },
      ]);
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it('responde 404 QUOTATION_NOT_FOUND si la cotización no existe y no cambia nada', async () => {
      await createQuotationContext(api.userId);
      const before = await snapshotQuotationState();

      const res = await api.get('/quotations/999999');

      expectErrorCode(res, 404, 'Not Found', 'QUOTATION_NOT_FOUND');
      expect(await snapshotQuotationState()).toEqual(before);
    });
  });

  describe('sesión y rol', () => {
    const EC_ITEM_KEYS = [
      'costs',
      'deliveryDays',
      'description',
      'discount',
      'documents',
      'generalDiscountAmount',
      'grossTotalPrice',
      'grossUnitPrice',
      'id',
      'itemDiscountAmount',
      'material',
      'outsourcedProcesses',
      'ownProcesses',
      'painting',
      'part',
      'position',
      'quantity',
      'spareParts',
      'totalPrice',
      'type',
      'unitPrice',
    ];
    // El ERP no recibe material, procesos, pintura, repuestos ni costos (contrato, recurso ítem).
    const ERP_ITEM_KEYS = [
      'deliveryDays',
      'description',
      'discount',
      'documents',
      'generalDiscountAmount',
      'grossTotalPrice',
      'grossUnitPrice',
      'id',
      'itemDiscountAmount',
      'part',
      'position',
      'quantity',
      'totalPrice',
      'type',
      'unitPrice',
    ];

    async function createQuotationWithItem() {
      const { factory, quote } = await createQuotationContext(api.userId);
      const part = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-450' });
      const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs });
      return { quote, item };
    }

    it('responde 401 UNAUTHENTICATED sin sesión y no cambia nada', async () => {
      const { quote } = await createQuotationWithItem();
      const before = await snapshotQuotationState();

      const res = await request(app.getHttpServer()).get(`/quotations/${quote.id}`);

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it.each(['JT', 'ER', 'AT', 'AS'])('con el rol %s responde 403 FORBIDDEN y no cambia nada', async (role) => {
      const denied = await signInAs(app, role);
      const { quote } = await createQuotationWithItem();
      const before = await snapshotQuotationState();

      const res = await denied.get(`/quotations/${quote.id}`);

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it('con el rol ERP responde 200 con los ítems sin el desglose de costos', async () => {
      const { quote, item } = await createQuotationWithItem();
      const erp = await signInAs(app, 'ERP');
      const before = await snapshotQuotationState();

      const res = await erp.get(`/quotations/${quote.id}`);

      const body = expectData(res, 200);
      expectQuotationShape(body);
      expect(body.items).toHaveLength(1);
      expect(body.items[0].id).toBe(item.id);
      expect(Object.keys(body.items[0]).sort()).toEqual(ERP_ITEM_KEYS);
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it('con los roles ERP y EC responde 200 con el desglose de costos, como el EC', async () => {
      const { quote } = await createQuotationWithItem();
      const both = await signInAs(app, 'ERP', 'EC');
      const before = await snapshotQuotationState();

      const res = await both.get(`/quotations/${quote.id}`);

      const body = expectData(res, 200);
      expectQuotationShape(body);
      expect(Object.keys(body.items[0]).sort()).toEqual(EC_ITEM_KEYS);
      expect(await snapshotQuotationState()).toEqual(before);
    });
  });
});
