import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createFactory } from '../../shared/factories/factory.factory';
import { createManager } from '../../shared/factories/manager.factory';
import { createItemRefs, ItemRefs } from '../../shared/factories/quote-item.factory';
import { QuotationStatusName } from '../../shared/factories/quotation.factory';
import { addItemWithPart, createQuotationRecord, userSummary } from '../../shared/factories/quotation-query.factory';
import { clearQuotingTables, snapshotQuotingDb } from '../../shared/factories/quoting-db';

const QUOTATION_KEYS = [
  'code',
  'commercialConditions',
  'createdAt',
  'currency',
  'exchangeRate',
  'expiresAt',
  'history',
  'id',
  'items',
  'notes',
  'projectedExpiresAt',
  'purchaseOrder',
  'quotedAt',
  'request',
  'responsible',
  'sequence',
  'status',
  'totals',
  'validityDays',
];

const ERP_ITEM_KEYS = [
  'agreedTotalPrice',
  'agreedUnitPrice',
  'awarded',
  'components',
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
  'workOrder',
].sort();

const EC_ITEM_KEYS = [
  ...ERP_ITEM_KEYS,
  'costs',
  'material',
  'outsourcedProcesses',
  'ownProcesses',
  'painting',
  'spareParts',
].sort();

const DATE = /^\d{4}-\d{2}-\d{2}$/;

describe('GET /quotations/:quotationId', () => {
  let app: INestApplication;
  let ec: Api;
  let refs: ItemRefs;

  beforeAll(async () => {
    app = await startTestApp();
    ec = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
    refs = await createItemRefs();
  });

  /** Fábrica, encargado y una cotización de `ec` con un ítem, en el estado dado. */
  async function seed(status: QuotationStatusName = 'DRAFT', responsibleUserId?: number) {
    const factory = await createFactory({ paymentTerms: 'Cheque a 60 días' });
    const manager = await createManager({ factoryId: factory.id });
    const created = await createQuotationRecord({
      manager: { factoryId: factory.id, id: manager.id },
      assignedUserId: ec.userId,
      responsibleUserId,
      status,
      requestDate: '2026-11-10',
      description: 'Bridas ciegas de 4"',
    });
    const { part } = await addItemWithPart({
      quoteId: created.quote.id,
      refs,
      factoryId: factory.id,
      createdByUserId: ec.userId,
      part: { drawingNumber: 'P-450', revision: 'B', name: 'Brida ciega' },
      description: 'Brida ciega 4" galvanizada',
    });
    return { factory, manager, part, ...created };
  }

  describe('consulta', () => {
    it('para un EC devuelve el detalle completo del borrador, con lo registrado y el vencimiento proyectado, y de la cotizada con sus fechas', async () => {
      const draft = await seed('DRAFT');
      await getPrisma().quote.update({
        where: { id: draft.quote.id },
        data: {
          paymentTerms: 'Cheque a 60 días',
          downPaymentPercentage: 30,
          downPaymentAmount: 4500,
          notes: 'Entrega en planta',
        },
      });
      const quoted = await seed('QUOTED');
      const otherEc = await signInAs(app, 'EC');

      const draftBody = expectData(await otherEc.get(`/quotations/${draft.quote.id}`), 200);
      const quotedBody = expectData(await ec.get(`/quotations/${quoted.quote.id}`), 200);

      expect(Object.keys(draftBody).sort()).toEqual(QUOTATION_KEYS);
      expect(draftBody).toMatchObject({
        id: draft.quote.id,
        code: `COT-${draft.quoteRequest.number}-1`,
        sequence: 1,
        status: 'DRAFT',
        currency: 'ARS',
        exchangeRate: 1380,
        validityDays: 30,
        notes: 'Entrega en planta',
        quotedAt: null,
        expiresAt: null,
        responsible: await userSummary(ec.userId),
        commercialConditions: { paymentTerms: 'Cheque a 60 días', generalDiscount: null, downPaymentPercentage: 30 },
        totals: {
          subtotal: 15000,
          generalDiscountAmount: 0,
          itemDiscountsAmount: 0,
          discountTotal: 0,
          finalPrice: 15000,
          downPaymentAmount: 4500,
        },
      });
      expect(draftBody.projectedExpiresAt).toMatch(DATE);
      expect(draftBody.request).toEqual({
        id: draft.quoteRequest.id,
        code: `COT-${draft.quoteRequest.number}`,
        status: 'PENDING',
        requestDate: '2026-11-10',
        customerReference: 'OC-2026-125',
        description: 'Bridas ciegas de 4"',
        manager: {
          factoryId: String(draft.manager.factoryId),
          id: String(draft.manager.id),
          firstName: draft.manager.name,
          lastName: draft.manager.lastName,
        },
        factory: {
          id: String(draft.factory.id),
          legalName: draft.factory.name,
          code: draft.factory.code,
          paymentTerms: 'Cheque a 60 días',
        },
        assignee: await userSummary(ec.userId),
      });
      expect(draftBody.items).toHaveLength(1);
      const [item] = draftBody.items;
      expect(Object.keys(item).sort()).toEqual(EC_ITEM_KEYS);
      expect(item).toMatchObject({
        position: 1,
        type: 'SINGLE_PART',
        description: 'Brida ciega 4" galvanizada',
        quantity: 5,
        deliveryDays: 10,
        discount: null,
        documents: [],
        components: [],
        costs: { batchCost: 10000, unitCost: 1000, totalCost: 15000 },
        painting: null,
        spareParts: [],
        outsourcedProcesses: [],
        unitPrice: 3000,
        totalPrice: 15000,
      });
      expect(item.part).toMatchObject({
        id: draft.part.id,
        drawingNumber: 'P-450',
        revision: 'B',
        name: 'Brida ciega',
      });
      expect(item.material).toMatchObject({
        materialId: refs.material.id,
        unit: 'KG',
        quantity: 10,
        unitPrice: 1000,
        cost: 10000,
      });
      expect(item.ownProcesses).toHaveLength(1);

      expect(quotedBody.status).toBe('QUOTED');
      expect(quotedBody.quotedAt).toBe('2026-12-01');
      expect(quotedBody.expiresAt).toBe('2026-12-31');
      expect(quotedBody.projectedExpiresAt).toBeNull();
    });

    it.each<QuotationStatusName>(['EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'])(
      'devuelve el estado %s sin ningún indicador adicional de retomar',
      async (status) => {
        const created = await seed(status);

        const body = expectData(await ec.get(`/quotations/${created.quote.id}`), 200);

        expect(body.status).toBe(status);
        expect(Object.keys(body).sort()).toEqual(QUOTATION_KEYS);
        expect(body.projectedExpiresAt).toBeNull();
      },
    );

    it('para un ERP omite el desglose de costos de cada ítem, también en borrador, y con ERP y EC devuelve la versión del EC', async () => {
      const draft = await seed('DRAFT');
      const quoted = await seed('QUOTED');
      const erp = await signInAs(app, 'ERP');
      const both = await signInAs(app, 'ERP', 'EC');

      const erpDraft = expectData(await erp.get(`/quotations/${draft.quote.id}`), 200);
      const erpQuoted = expectData(await erp.get(`/quotations/${quoted.quote.id}`), 200);
      const ecDraft = expectData(await ec.get(`/quotations/${draft.quote.id}`), 200);
      const bothDraft = expectData(await both.get(`/quotations/${draft.quote.id}`), 200);

      expect(Object.keys(erpDraft).sort()).toEqual(QUOTATION_KEYS);
      expect(Object.keys(erpQuoted).sort()).toEqual(QUOTATION_KEYS);
      for (const body of [erpDraft, erpQuoted]) {
        expect(body.items).toHaveLength(1);
        expect(Object.keys(body.items[0]).sort()).toEqual(ERP_ITEM_KEYS);
      }
      expect(erpDraft.status).toBe('DRAFT');
      expect({ ...erpDraft, items: undefined }).toEqual({ ...ecDraft, items: undefined });
      expect(erpDraft.items[0]).toEqual(
        Object.fromEntries(Object.entries(ecDraft.items[0]).filter(([key]) => ERP_ITEM_KEYS.includes(key))),
      );
      expect(bothDraft).toEqual(ecDraft);
      expect(Object.keys(bothDraft.items[0]).sort()).toEqual(EC_ITEM_KEYS);
    });

    it('responde 404 QUOTATION_NOT_FOUND si no existe y 400 INVALID_PATH_PARAMETER si el id no es un entero, sin cambiar la base', async () => {
      await seed('DRAFT');
      const before = await snapshotQuotingDb();

      const missing = await ec.get('/quotations/999999');
      const invalid = await ec.get('/quotations/abc');

      expectErrorCode(missing, 404, 'Not Found', 'QUOTATION_NOT_FOUND');
      expectErrorCode(invalid, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('permisos', () => {
    const cases: Array<[string, string[] | null, number, string, string]> = [
      ['sin sesión', null, 401, 'Unauthorized', 'UNAUTHENTICATED'],
      ['JT', ['JT'], 403, 'Forbidden', 'FORBIDDEN'],
      ['ER', ['ER'], 403, 'Forbidden', 'FORBIDDEN'],
      ['AT', ['AT'], 403, 'Forbidden', 'FORBIDDEN'],
      ['AS', ['AS'], 403, 'Forbidden', 'FORBIDDEN'],
    ];

    it.each(cases)('según la sesión (%s) responde %s', async (_label, roles, status, errorName, code) => {
      const created = await seed('QUOTED');
      const before = await snapshotQuotingDb();

      const res = roles
        ? await (await signInAs(app, ...roles)).get(`/quotations/${created.quote.id}`)
        : await request(app.getHttpServer()).get(`/quotations/${created.quote.id}`);

      expectErrorCode(res, status, errorName, code);
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
