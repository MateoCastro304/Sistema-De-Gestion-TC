import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData, expectError } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { QUOTATION_RESOURCE_KEYS } from '../../shared/contract/quotation';
import {
  aPurchaseOrderBody,
  agreedLines,
  clearPurchaseOrderTables,
  createPurchaseOrderDocument,
  createQuotationToAward,
  SeededItem,
  snapshotPurchaseOrderState,
} from '../../shared/factories/purchase-order.factory';
import { userSummary } from '../../shared/factories/quotation-query.factory';
import { createItemRefs, ItemRefs } from '../../shared/factories/quote-item.factory';
import { QuotationStatusName } from '../../shared/factories/quotation.factory';
import { createQuote } from '../../shared/factories/quote-request.factory';
import {
  bindFailingRepositories,
  FailingQuotationRepository,
  FailingQuoteRequestRepository,
  failingRepositoriesOverrides,
} from '../../shared/fakes/failing-quoting-repositories.fake';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { clockOverride, MutableClock } from '../../shared/fakes/mutable-clock.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const TODAY = '2026-12-14';
const ROLES_WITHOUT_ERP = ['EC', 'JT', 'AT', 'ER', 'AS'];
const NOT_OF_QUOTATION = 'El ítem no es de esta cotización';
const DATE_OUT_OF_RANGE = 'La fecha es inválida: tiene que estar entre el 04/12/2026 (emisión de la cotización) y hoy';
const NOTES_REQUIRED = 'Ajustaste un precio: las observaciones son obligatorias para justificarlo';
const PRICE_INVALID = 'Tiene que ser un número mayor a 0 (hasta dos decimales)';
const OT_CODE = /^OT-\d{4,}$/;

const PURCHASE_ORDER_KEYS = [
  'date',
  'document',
  'notes',
  'number',
  'reference',
  'registeredAt',
  'registeredBy',
  'totalAmount',
  'type',
];
const WORK_ORDER_KEYS = ['agreedDeliveryDate', 'code', 'delayed', 'id', 'status'];

const THREE_ITEMS = [
  { quantity: 1, unitPrice: 87300, deliveryDays: 10 },
  { quantity: 4, unitPrice: 12125, deliveryDays: 5 },
  { quantity: 2, unitPrice: 5000, deliveryDays: 3 },
];

type Detail = { field: string; message: string };

const day = (date: Date): string => date.toISOString().slice(0, 10);

describe('POST /quotations/{quotationId}/purchase-order', () => {
  let app: INestApplication;
  let api: Api;
  let others: Record<string, Api>;
  let refs: ItemRefs;
  const clock = new MutableClock();
  const storage = new FakeFileStorage();
  const failingQuotations = new FailingQuotationRepository();
  const failingRequests = new FailingQuoteRequestRepository();

  beforeAll(async () => {
    app = await startTestApp([
      clockOverride(clock),
      { provide: FileStoragePort, useValue: storage },
      ...failingRepositoriesOverrides(failingQuotations, failingRequests),
    ]);
    bindFailingRepositories(app);
    api = await signInAs(app, 'ERP');
    others = await signInEachRole(app, ROLES_WITHOUT_ERP);
  });

  afterAll(async () => {
    await clearPurchaseOrderTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    storage.reset();
    clock.setToday(TODAY);
    failingQuotations.failingIds.clear();
    failingRequests.failingIds.clear();
    await clearPurchaseOrderTables();
    refs = await createItemRefs();
  });

  const url = (id: number | string) => `/quotations/${id}/purchase-order`;

  const seed = (options: Partial<Parameters<typeof createQuotationToAward>[0]> = {}) =>
    createQuotationToAward({ userId: api.userId, refs, ...options });

  async function statusOfQuote(id: number): Promise<string> {
    const quote = await getPrisma().quote.findUniqueOrThrow({ where: { id }, include: { status: true } });
    return quote.status.name;
  }

  async function statusOfRequest(id: number): Promise<string> {
    const row = await getPrisma().quoteRequest.findUniqueOrThrow({ where: { id }, include: { status: true } });
    return row.status.name;
  }

  async function agreedPrices(items: SeededItem[]): Promise<Array<number | null>> {
    const rows = await getPrisma().quoteItem.findMany({
      where: { id: { in: items.map((item) => item.id) } },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => (row.agreedUnitPrice === null ? null : Number(row.agreedUnitPrice)));
  }

  describe('adjudicación', () => {
    it('adjudica todos los ítems: orden de compra, precios pactados, una orden de trabajo por ítem y cotización AWARDED', async () => {
      const { quote, items } = await seed();
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });

      const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items)));

      const body = expectData(res, 201);
      expect(Object.keys(body)).toEqual(expect.arrayContaining([...QUOTATION_RESOURCE_KEYS, 'history', 'purchaseOrder']));
      expect(body).toMatchObject({ id: quote.id, status: 'AWARDED' });
      expect(Object.keys(body.purchaseOrder).sort()).toEqual(PURCHASE_ORDER_KEYS);
      expect(body.purchaseOrder).toEqual({
        type: 'FORMAL',
        number: '4587',
        reference: '4587',
        date: TODAY,
        document: {
          id: doc.id,
          type: 'PURCHASE_ORDER',
          category: 'TWO_D',
          fileName: doc.originalName,
          extension: 'pdf',
          sizeBytes: Number(doc.sizeBytes),
          status: 'READY',
          thumbnailUrl: expect.any(String),
          hasPrintable: false,
          partId: null,
        },
        notes: null,
        totalAmount: 135800,
        registeredAt: expect.any(String),
        registeredBy: await userSummary(api.userId),
      });
      const saved = await getPrisma().purchaseOrder.findUniqueOrThrow({ where: { quoteId: quote.id } });
      expect(body.purchaseOrder.registeredAt).toBe(saved.registeredAt.toISOString());
      expect(saved).toMatchObject({
        type: 'FORMAL',
        number: '4587',
        notes: null,
        documentFileId: doc.id,
        registeredByUserId: api.userId,
      });
      expect(day(saved.date)).toBe(TODAY);

      const orders = await getPrisma().workOrder.findMany({
        include: { status: true, statusChanges: { include: { fromStatus: true, toStatus: true } } },
        orderBy: { quoteItemId: 'asc' },
      });
      expect(orders.map((order) => [order.quoteItemId, order.status.name, day(order.agreedDeliveryDate)])).toEqual([
        [items[0].id, 'PENDING_MATERIAL_PURCHASE', '2026-12-28'],
        [items[1].id, 'PENDING_MATERIAL_PURCHASE', '2026-12-21'],
      ]);
      for (const order of orders) {
        expect(order.statusChanges.map((change) => [change.fromStatus?.name ?? null, change.toStatus.name])).toEqual([
          [null, 'PENDING_MATERIAL_PURCHASE'],
        ]);
      }
      const expected = [
        { item: items[0], total: 87300, delivery: '2026-12-28' },
        { item: items[1], total: 48500, delivery: '2026-12-21' },
      ];
      for (const { item, total, delivery } of expected) {
        const row = body.items.find((candidate: { id: number }) => candidate.id === item.id);
        const order = orders.find((candidate) => candidate.quoteItemId === item.id)!;
        expect(Object.keys(row)).toEqual(
          expect.arrayContaining(['awarded', 'agreedUnitPrice', 'agreedTotalPrice', 'workOrder']),
        );
        expect(Object.keys(row)).not.toContain('costs');
        expect(row).toMatchObject({ awarded: true, agreedUnitPrice: item.unitPrice, agreedTotalPrice: total });
        expect(Object.keys(row.workOrder).sort()).toEqual(WORK_ORDER_KEYS);
        expect(row.workOrder).toEqual({
          id: order.id,
          code: `OT-${String(order.id).padStart(4, '0')}`,
          status: 'PENDING_MATERIAL_PURCHASE',
          delayed: false,
          agreedDeliveryDate: delivery,
        });
        expect(row.workOrder.code).toMatch(OT_CODE);
      }
      expect(await agreedPrices(items)).toEqual([87300, 12125]);
      expect(await statusOfQuote(quote.id)).toBe('AWARDED');
      expect(body.history.at(-1)).toEqual({
        at: expect.any(String),
        from: 'QUOTED',
        to: 'AWARDED',
        actor: 'USER',
        user: await userSummary(api.userId),
        reason: null,
      });
      const changes = await getPrisma().quoteStatusChange.findMany({
        where: { quoteId: quote.id },
        include: { fromStatus: true, toStatus: true },
      });
      expect(changes.map((c) => [c.fromStatus?.name, c.toStatus.name, c.changedByUserId])).toEqual([
        ['QUOTED', 'AWARDED', api.userId],
      ]);
    });

    it('con ítems sin adjudicar deja la cotización PARTIALLY_AWARDED, sin precio ni orden de trabajo en el excluido', async () => {
      const { quote, items } = await seed({ items: THREE_ITEMS });

      const res = await api
        .post(url(quote.id))
        .send(aPurchaseOrderBody(null, agreedLines([items[0], items[2]]), { type: 'INFORMAL', number: null }));

      const body = expectData(res, 201);
      expect(body.status).toBe('PARTIALLY_AWARDED');
      expect(body.purchaseOrder.totalAmount).toBe(97300);
      const byId = (id: number) => body.items.find((row: { id: number }) => row.id === id);
      expect(byId(items[1].id)).toMatchObject({
        awarded: false,
        agreedUnitPrice: null,
        agreedTotalPrice: null,
        workOrder: null,
      });
      expect(byId(items[0].id)).toMatchObject({ awarded: true, agreedTotalPrice: 87300 });
      expect(byId(items[2].id)).toMatchObject({ awarded: true, agreedTotalPrice: 10000 });
      expect(body.history.at(-1)).toMatchObject({ from: 'QUOTED', to: 'PARTIALLY_AWARDED', reason: null });
      expect(await agreedPrices(items)).toEqual([87300, null, 5000]);
      const orders = await getPrisma().workOrder.findMany({ orderBy: { quoteItemId: 'asc' } });
      expect(orders.map((order) => order.quoteItemId)).toEqual([items[0].id, items[2].id]);
      expect(await statusOfQuote(quote.id)).toBe('PARTIALLY_AWARDED');
    });

    it('con un precio ajustado y observaciones recalcula los totales y no agrega el ajuste al historial', async () => {
      const { quote, items } = await seed();
      const notes = 'El cliente negoció 12.000 por unidad por teléfono.';

      const res = await api
        .post(url(quote.id))
        .send(
          aPurchaseOrderBody(null, agreedLines(items, { [items[1].id]: 12000 }), {
            type: 'INFORMAL',
            number: null,
            notes,
          }),
        );

      const body = expectData(res, 201);
      expect(body.purchaseOrder).toMatchObject({ totalAmount: 135300, notes });
      const adjusted = body.items.find((row: { id: number }) => row.id === items[1].id);
      expect(adjusted).toMatchObject({ agreedUnitPrice: 12000, agreedTotalPrice: 48000, unitPrice: 12125 });
      expect(await agreedPrices(items)).toEqual([87300, 12000]);
      expect(body.history).toHaveLength(1);
      expect(body.history[0]).toMatchObject({ from: 'QUOTED', to: 'AWARDED', reason: null });
      expect(await getPrisma().quoteStatusChange.count({ where: { quoteId: quote.id } })).toBe(1);
    });

    it.each([
      ['sin documento y con el número en null', false, null],
      ['con documento y sin el número en el cuerpo', true, undefined],
    ])('registra una orden informal %s con su referencia interna', async (_name, withDocument, number) => {
      const { quote, quoteRequest, items } = await seed();
      const doc = withDocument ? await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId }) : null;

      const res = await api
        .post(url(quote.id))
        .send(aPurchaseOrderBody(doc?.id ?? null, agreedLines(items), { type: 'INFORMAL', number }));

      const body = expectData(res, 201);
      expect(body.purchaseOrder).toMatchObject({
        type: 'INFORMAL',
        number: null,
        reference: `OCI-COT-${quoteRequest.number}-1`,
      });
      if (doc) {
        expect(body.purchaseOrder.document).toMatchObject({ id: doc.id, type: 'PURCHASE_ORDER' });
      } else {
        expect(body.purchaseOrder.document).toBeNull();
      }
      const saved = await getPrisma().purchaseOrder.findUniqueOrThrow({ where: { quoteId: quote.id } });
      expect(saved).toMatchObject({ type: 'INFORMAL', number: null, documentFileId: doc?.id ?? null });
      expect(await statusOfQuote(quote.id)).toBe('AWARDED');
    });

    it('conserva los precios pactados en la lectura posterior aunque cambie el precio cotizado', async () => {
      const { quote, items } = await seed();
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });
      expectData(await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items))), 201);
      await getPrisma().quoteItem.update({
        where: { id: items[1].id },
        data: { unitPrice: 20000, totalPrice: 80000, ownCost: 50000, totalCost: 50000 },
      });

      const res = await api.get(`/quotations/${quote.id}`);

      const body = expectData(res, 200);
      const row = body.items.find((candidate: { id: number }) => candidate.id === items[1].id);
      expect(row).toMatchObject({ agreedUnitPrice: 12125, agreedTotalPrice: 48500, unitPrice: 20000 });
      expect(body.purchaseOrder.totalAmount).toBe(135800);
      expect(await agreedPrices(items)).toEqual([87300, 12125]);
    });
  });

  describe('cierre de la solicitud', () => {
    it('pasa la solicitud a CONCLUDED si la cotización es la única', async () => {
      const { quote, quoteRequest, items } = await seed();
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });

      const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items)));

      expectData(res, 201);
      expect(await statusOfRequest(quoteRequest.id)).toBe('CONCLUDED');
    });

    it.each<[string, QuotationStatusName]>([
      ['otra cotización QUOTED y vigente', 'QUOTED'],
      ['otra cotización en DRAFT', 'DRAFT'],
    ])('deja la solicitud en IN_QUOTATION si tiene %s', async (_name, siblingStatus) => {
      const { quote, quoteRequest, items } = await seed();
      const sibling = await createQuote({
        quoteRequestId: quoteRequest.id,
        sequence: 2,
        userId: api.userId,
        status: siblingStatus,
        quotedAt: '2026-12-04',
        ...(siblingStatus === 'DRAFT' ? {} : { expiresAt: '2026-12-31' }),
      });
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });

      const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items)));

      expectData(res, 201);
      expect(await statusOfRequest(quoteRequest.id)).toBe('IN_QUOTATION');
      expect(await statusOfQuote(sibling.id)).toBe(siblingStatus);
    });
  });

  describe('estado de la cotización y concurrencia', () => {
    it.each<QuotationStatusName>(['DRAFT', 'EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'])(
      'responde 409 QUOTATION_NOT_QUOTED con la cotización en %s y no escribe nada',
      async (status) => {
        const { quote, items } = await seed({ status });
        const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });
        const before = await snapshotPurchaseOrderState();

        const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items)));

        expectErrorCode(res, 409, 'Conflict', 'QUOTATION_NOT_QUOTED');
        expect(res.body.details).toBeUndefined();
        expect(await snapshotPurchaseOrderState()).toEqual(before);
      },
    );

    it('responde 409 QUOTATION_EXPIRED si venció por fecha sin estar marcada, y sigue QUOTED', async () => {
      const { quote, items } = await seed({ expiresAt: '2026-12-11' });
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items)));

      expectErrorCode(res, 409, 'Conflict', 'QUOTATION_EXPIRED');
      expect(res.body.details).toBeUndefined();
      expect(await statusOfQuote(quote.id)).toBe('QUOTED');
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it('registra si el vencimiento es la fecha del día', async () => {
      const { quote, items } = await seed({ expiresAt: TODAY });
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });

      const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items)));

      expect(expectData(res, 201).status).toBe('AWARDED');
      expect(await statusOfQuote(quote.id)).toBe('AWARDED');
    });

    it('no admite una segunda orden sobre una cotización adjudicada parcialmente y conserva los precios', async () => {
      const { quote, items } = await seed({ items: THREE_ITEMS });
      expectData(
        await api
          .post(url(quote.id))
          .send(aPurchaseOrderBody(null, agreedLines([items[0], items[2]]), { type: 'INFORMAL', number: null })),
        201,
      );
      const after = await snapshotPurchaseOrderState();

      const res = await api.post(url(quote.id)).send(
        aPurchaseOrderBody(null, agreedLines([items[1]], { [items[1].id]: 9000 }), {
          type: 'INFORMAL',
          number: null,
          notes: 'Se agrega el ítem 2 con otro precio.',
        }),
      );

      expectErrorCode(res, 409, 'Conflict', 'QUOTATION_NOT_QUOTED');
      expect(await agreedPrices(items)).toEqual([87300, null, 5000]);
      expect(await snapshotPurchaseOrderState()).toEqual(after);
    });

    it('con dos registros simultáneos de la misma cotización uno se registra y el otro responde 409', async () => {
      const { quote, items } = await seed();
      const body = aPurchaseOrderBody(null, agreedLines(items), { type: 'INFORMAL', number: null });

      const results = await Promise.all([api.post(url(quote.id)).send(body), api.post(url(quote.id)).send(body)]);

      expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
      const rejected = results.find((res) => res.status === 409)!;
      expectErrorCode(rejected, 409, 'Conflict', 'QUOTATION_NOT_QUOTED');
      expect(await getPrisma().purchaseOrder.count({ where: { quoteId: quote.id } })).toBe(1);
      expect(await getPrisma().workOrder.count()).toBe(2);
      expect(await getPrisma().quoteStatusChange.count({ where: { quoteId: quote.id } })).toBe(1);
    });
  });

  describe('validación del cuerpo', () => {
    type Ctx = {
      items: SeededItem[];
      foreignItemId: number;
      unconfirmedDocId: string;
      foreignDocId: string;
    };
    type Row = { overrides: Record<string, unknown>; details: Detail[] };

    /** Los dos renglones del ejemplo, con cambios en cada uno. */
    const lines = (c: Ctx, first: Record<string, unknown> = {}, second: Record<string, unknown> = {}) => {
      const [a, b] = agreedLines(c.items);
      return [
        { ...a, ...first },
        { ...b, ...second },
      ];
    };
    const priceRow = (agreedUnitPrice: number): ((c: Ctx) => Row) => (c) => ({
      overrides: { items: lines(c, { agreedUnitPrice }), notes: 'El cliente negoció otro precio.' },
      details: [{ field: 'items[0].agreedUnitPrice', message: PRICE_INVALID }],
    });
    const dateRow = (date: string): ((c: Ctx) => Row) => () => ({
      overrides: { date },
      details: [{ field: 'date', message: DATE_OUT_OF_RANGE }],
    });

    const cases: Array<[string, (c: Ctx) => Row]> = [
      [
        'un ítem de otra cotización',
        (c) => ({
          overrides: { items: lines(c, { itemId: c.foreignItemId }) },
          details: [{ field: 'items[0].itemId', message: NOT_OF_QUOTATION }],
        }),
      ],
      [
        'un ítem inexistente',
        (c) => ({
          overrides: { items: lines(c, { itemId: 999999 }) },
          details: [{ field: 'items[0].itemId', message: NOT_OF_QUOTATION }],
        }),
      ],
      [
        'ningún ítem',
        () => ({
          overrides: { items: [] },
          details: [{ field: 'items', message: 'Tiene que adjudicarse al menos un ítem' }],
        }),
      ],
      [
        'un precio ajustado sin observaciones',
        (c) => ({
          overrides: { items: lines(c, {}, { agreedUnitPrice: 12000 }), notes: null },
          details: [{ field: 'notes', message: NOTES_REQUIRED }],
        }),
      ],
      [
        'un precio ajustado con observaciones de solo espacios',
        (c) => ({
          overrides: { items: lines(c, {}, { agreedUnitPrice: 12000 }), notes: '   ' },
          details: [{ field: 'notes', message: NOTES_REQUIRED }],
        }),
      ],
      ['un precio en 0', priceRow(0)],
      ['un precio negativo', priceRow(-1)],
      ['un precio con tres decimales', priceRow(12.001)],
      [
        'una orden informal con número',
        () => ({
          overrides: { type: 'INFORMAL', number: '123', documentId: null },
          details: [
            {
              field: 'number',
              message: 'Una orden de compra informal no lleva número: se identifica con su referencia interna',
            },
          ],
        }),
      ],
      [
        'una orden formal sin número',
        () => ({
          overrides: { number: null },
          details: [{ field: 'number', message: 'Ingresá el número de la orden de compra' }],
        }),
      ],
      [
        'una orden formal sin documento',
        () => ({
          overrides: { documentId: null },
          details: [{ field: 'documentId', message: 'Adjuntá el documento de la orden de compra' }],
        }),
      ],
      [
        'un pedido sin fecha',
        () => ({
          overrides: { date: undefined },
          details: [{ field: 'date', message: 'Ingresá la fecha de la orden de compra' }],
        }),
      ],
      ['una fecha anterior a la emisión', dateRow('2026-12-03')],
      ['una fecha posterior al día', dateRow('2026-12-15')],
      ...[
        ['un documento inexistente', () => randomUUID()],
        ['un documento sin confirmar', (c: Ctx) => c.unconfirmedDocId],
        ['un documento de otra cotización', (c: Ctx) => c.foreignDocId],
      ].map(
        ([name, pick]): [string, (c: Ctx) => Row] => [
          name as string,
          (c) => ({
            overrides: { documentId: (pick as (c: Ctx) => string)(c) },
            details: [
              {
                field: 'documentId',
                message: 'El documento no se subió o no es de esta cotización: adjuntalo de nuevo',
              },
            ],
          }),
        ],
      ),
    ];

    it.each(cases)('rechaza %s con el details del contrato y no escribe nada', async (_name, build) => {
      const { quote, items } = await seed();
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });
      const unconfirmed = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId, confirmed: false });
      const foreign = await seed();
      const foreignDoc = await createPurchaseOrderDocument({ quoteId: foreign.quote.id, userId: api.userId });
      const { overrides, details } = build({
        items,
        foreignItemId: foreign.items[0].id,
        unconfirmedDocId: unconfirmed.id,
        foreignDocId: foreignDoc.id,
      });
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items), overrides));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', details);
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it('informa los tres datos faltantes de una orden formal sin número, fecha ni documento', async () => {
      const { quote, items } = await seed();
      const before = await snapshotPurchaseOrderState();

      const res = await api
        .post(url(quote.id))
        .send(aPurchaseOrderBody(null, agreedLines(items), { number: undefined, date: undefined }));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR');
      expect(res.body.details.map((detail: Detail) => detail.field).sort()).toEqual(['date', 'documentId', 'number']);
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it.each<[string, string, (items: SeededItem[]) => Record<string, unknown>]>([
      ['sin ítems en el cuerpo', 'items', () => ({ items: undefined })],
      ['sin precio pactado', 'items[0].agreedUnitPrice', (items) => ({ items: [{ itemId: items[0].id }] })],
      [
        'con un precio que no es número',
        'items[0].agreedUnitPrice',
        (items) => ({ items: [{ itemId: items[0].id, agreedUnitPrice: 'abc' }] }),
      ],
      ['con un número de más de 60 caracteres', 'number', () => ({ number: 'N'.repeat(61) })],
      ['con observaciones de más de 1000 caracteres', 'notes', () => ({ notes: 'x'.repeat(1001) })],
      ['sin tipo', 'type', () => ({ type: undefined })],
      ['con un tipo que no existe', 'type', () => ({ type: 'OTHER' })],
    ])('rechaza un pedido %s', async (_name, field, build) => {
      const { quote, items } = await seed();
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items), build(items)));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR');
      expect(res.body.details.map((detail: Detail) => detail.field)).toContain(field);
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it.each([
      ['la fecha de emisión', '2026-12-04'],
      ['la fecha del día', TODAY],
    ])('admite una fecha igual a %s', async (_name, date) => {
      const { quote, items } = await seed();
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });

      const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items), { date }));

      expect(expectData(res, 201).purchaseOrder.date).toBe(date);
      const saved = await getPrisma().purchaseOrder.findUniqueOrThrow({ where: { quoteId: quote.id } });
      expect(day(saved.date)).toBe(date);
    });

    it.each<[string, number | null, QuotationStatusName, string | null, number, string]>([
      ['el 400 de cuerpo gana sobre el 409 de vencida', null, 'QUOTED', '2026-12-11', 400, 'VALIDATION_ERROR'],
      ['el 400 de cuerpo gana sobre el 409 de estado', null, 'AWARDED', null, 400, 'VALIDATION_ERROR'],
      ['el 404 gana sobre el 400 de cuerpo', 999999, 'QUOTED', null, 404, 'QUOTATION_NOT_FOUND'],
    ])('orden de chequeos: %s', async (_name, quotationId, status, expiresAt, expectedStatus, code) => {
      const { quote } = await seed({ status, ...(expiresAt ? { expiresAt } : {}) });
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(url(quotationId ?? quote.id)).send(aPurchaseOrderBody(null, [], { type: 'INFORMAL' }));

      expect(res.status).toBe(expectedStatus);
      expect(res.body.code).toBe(code);
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });
  });

  describe('permisos, ruta y fallas', () => {
    it.each(ROLES_WITHOUT_ERP)('responde 403 con la sesión de %s y no escribe nada', async (role) => {
      const { quote, items } = await seed();
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });
      const before = await snapshotPurchaseOrderState();

      const res = await others[role].post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items)));

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it.each([
      ['sin token', undefined],
      ['con un token inválido', 'Bearer not-a-token'],
    ])('responde 401 %s y no escribe nada', async (_name, authorization) => {
      const { quote, items } = await seed();
      const before = await snapshotPurchaseOrderState();
      const call = request(app.getHttpServer()).post(url(quote.id));
      if (authorization) call.set('Authorization', authorization);

      const res = await call.send(aPurchaseOrderBody(null, agreedLines(items), { type: 'INFORMAL', number: null }));

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it('responde 404 QUOTATION_NOT_FOUND si la cotización no existe', async () => {
      const before = await snapshotPurchaseOrderState();

      const res = await api
        .post(url(999999))
        .send(aPurchaseOrderBody(null, [{ itemId: 1, agreedUnitPrice: 100 }], { type: 'INFORMAL', number: null }));

      expectErrorCode(res, 404, 'Not Found', 'QUOTATION_NOT_FOUND');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it.each(['abc', '1.5'])('responde 400 INVALID_PATH_PARAMETER con el quotationId %s', async (id) => {
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(url(id)).send(aPurchaseOrderBody(null, [], { type: 'INFORMAL' }));

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it('si falla el registro responde 500 y deshace todo: sin orden de compra ni de trabajo, cotización QUOTED', async () => {
      const { quote, quoteRequest, items } = await seed();
      const doc = await createPurchaseOrderDocument({ quoteId: quote.id, userId: api.userId });
      failingQuotations.failingIds.add(quote.id);
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(url(quote.id)).send(aPurchaseOrderBody(doc.id, agreedLines(items)));

      expectError(res, 500, 'Internal Server Error');
      expect(await statusOfQuote(quote.id)).toBe('QUOTED');
      expect(await statusOfRequest(quoteRequest.id)).toBe('IN_QUOTATION');
      expect(await agreedPrices(items)).toEqual([null, null]);
      expect(await getPrisma().purchaseOrder.count()).toBe(0);
      expect(await getPrisma().workOrder.count()).toBe(0);
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });
  });
});

/*
 * Escenarios que quedan pendientes hasta nuevo aviso (el backend no soporta conjuntos ni componentes, HU-14.2):
 * - 4: una OT nace en PENDING_MATERIAL_PURCHASE si un componente tiene material.
 * - 6a: un conjunto con componentes genera una sola OT.
 * - 6b: itemId de un componente -> 400 en items[0].itemId.
 * - 6d: itemId repetido -> 400 en la segunda aparición (items[n].itemId).
 * - 3 (parte "ítem sin material"): la OT del ítem sin material nace en PENDING_CONSTRUCTION. Todos los ítems de
 *   estas pruebas tienen material, así que solo se verifica PENDING_MATERIAL_PURCHASE; por lo mismo, de los
 *   escenarios 1 y 31 se verifica la entrega (28/12 y 21/12) pero no el estado inicial del ítem 2.
 * Sin test por decisión del plan: 20 y 21 (solo del cliente) y 21b (deuda técnica, D-109).
 */
