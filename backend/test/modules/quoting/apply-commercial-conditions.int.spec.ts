import { INestApplication } from '@nestjs/common';
import request, { type Response } from 'supertest';

import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createPart } from '../../shared/factories/part.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { QuotationStatusName } from '../../shared/factories/quotation.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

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

const EC_ITEM_KEYS = [
  'agreedTotalPrice',
  'agreedUnitPrice',
  'awarded',
  'components',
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
  'workOrder',
];

const MISSING_ID = 999999;
const ROLES_WITHOUT_PERMISSION = ['ERP', 'JT', 'ER', 'AT', 'AS'] as const;

const PAYMENT_TERMS_REQUIRED = { field: 'paymentTerms', message: 'La condición de pago es obligatoria' };
const PERCENTAGE_OUT_OF_RANGE = 'El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)';
const REASON_REQUIRED = 'El motivo del descuento es obligatorio';
const FOREIGN_ITEM = 'El ítem no es de esta cotización.';
const REPEATED_ITEM = 'Cada ítem admite un solo descuento.';

type Body = Record<string, unknown>;
type Detail = { field: string; message: string };

const url = (quotationId: number | string) => `/quotations/${quotationId}/commercial-conditions`;

const aValidBody = (): Body => ({ paymentTerms: '30 días fecha factura' });
const anInvalidBody = (): Body => ({ paymentTerms: '' });
const aDiscount = (itemId: number) => ({ itemId, percentage: 10, reason: 'Volumen' });

const byField = (a: Detail, b: Detail) => a.field.localeCompare(b.field);

/** Errores que el contrato responde sin `details`. */
function expectRejection(res: Response, status: number, errorName: string, code: string): void {
  expectErrorCode(res, status, errorName, code);
  expect(res.body.details).toBeUndefined();
}

describe('PUT /quotations/:quotationId/commercial-conditions', () => {
  let app: INestApplication;
  let ec: Api;
  let otherEc: Api;
  let withoutPermission: Record<string, Api>;
  let refs: ItemRefs;
  let partSequence = 0;

  beforeAll(async () => {
    app = await startTestApp();
    ec = await signInAs(app, 'EC');
    otherEc = await signInAs(app, 'EC');
    withoutPermission = await signInEachRole(app, ROLES_WITHOUT_PERMISSION);
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
    refs = await createItemRefs();
  });

  /** Ítem con el costo total dado, todo en el material (costo de lote), sin descuentos. */
  async function addItem(quoteId: number, factoryId: number, totalCost: number, quantity = 1) {
    const prisma = getPrisma();
    partSequence += 1;
    const part = await createPart({ factoryId, createdByUserId: ec.userId, drawingNumber: `CC-${partSequence}` });
    const item = await createQuoteItem({ quoteId, partId: part.id, refs, quantity });
    const unitPrice = totalCost / quantity;

    await prisma.quotedOwnProcess.deleteMany({ where: { quoteItemId: item.id } });
    await prisma.quotedMaterial.update({
      where: { quoteItemId: item.id },
      data: { quantity: 1, unitPrice: totalCost, cost: totalCost },
    });
    await prisma.quoteItem.update({
      where: { id: item.id },
      data: {
        batchCost: totalCost,
        unitCost: 0,
        ownCost: totalCost,
        totalCost,
        grossUnitPrice: unitPrice,
        grossTotalPrice: totalCost,
        unitPrice,
        totalPrice: totalCost,
      },
    });
    const sum = await prisma.quoteItem.aggregate({ where: { quoteId }, _sum: { totalPrice: true } });
    await prisma.quote.update({
      where: { id: quoteId },
      data: { subtotal: sum._sum.totalPrice ?? 0, finalPrice: sum._sum.totalPrice ?? 0 },
    });
    return item;
  }

  /** Cotización (por defecto en borrador) con un ítem de costo total 100.000 y cantidad 1. */
  async function seedWithItem(status: QuotationStatusName = 'DRAFT', userId: number = ec.userId) {
    const context = await createQuotationContext(userId, { status });
    const item = await addItem(context.quote.id, context.factory.id, 100000);
    return { ...context, item };
  }

  /** Un ítem de otra cotización de la misma fábrica. */
  async function seedForeignItem(context: Awaited<ReturnType<typeof seedWithItem>>) {
    const other = await createQuotationContext(ec.userId, {
      existing: { factoryId: context.factory.id, managerId: context.manager.id },
    });
    return addItem(other.quote.id, context.factory.id, 100000);
  }

  describe('registro', () => {
    it('registra las condiciones, recalcula los precios y devuelve la cotización completa', async () => {
      const { factory, quote, item: first } = await seedWithItem();
      const second = await addItem(quote.id, factory.id, 50000, 4);

      const res = await ec.put(url(quote.id)).send({
        paymentTerms: '30 días fecha factura',
        generalDiscount: { percentage: 3, reason: 'Cliente frecuente' },
        itemDiscounts: [aDiscount(first.id)],
        downPaymentPercentage: 30,
      });

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(QUOTATION_KEYS);
      expect(body.id).toBe(quote.id);
      expect(body.status).toBe('DRAFT');
      expect(body.commercialConditions).toEqual({
        paymentTerms: '30 días fecha factura',
        generalDiscount: { percentage: 3, reason: 'Cliente frecuente' },
        downPaymentPercentage: 30,
      });
      expect(body.totals).toEqual({
        subtotal: 150000,
        generalDiscountAmount: 4500,
        itemDiscountsAmount: 9700,
        discountTotal: 14200,
        finalPrice: 135800,
        downPaymentAmount: 40740,
      });
      expect(body.items.map((i: object) => Object.keys(i).sort())).toEqual([EC_ITEM_KEYS, EC_ITEM_KEYS]);
      expect(body.items[0]).toMatchObject({
        id: first.id,
        discount: { percentage: 10, reason: 'Volumen' },
        generalDiscountAmount: 3000,
        itemDiscountAmount: 9700,
        grossUnitPrice: 100000,
        grossTotalPrice: 100000,
        unitPrice: 87300,
        totalPrice: 87300,
      });
      expect(body.items[1]).toMatchObject({
        id: second.id,
        discount: null,
        generalDiscountAmount: 1500,
        itemDiscountAmount: 0,
        grossUnitPrice: 12500,
        grossTotalPrice: 50000,
        unitPrice: 12125,
        totalPrice: 48500,
      });

      const stored = await getPrisma().quote.findUniqueOrThrow({
        where: { id: quote.id },
        include: { items: { orderBy: { id: 'asc' } } },
      });
      expect(stored.statusId).toBe(quote.statusId);
      expect(stored.paymentTerms).toBe('30 días fecha factura');
      expect(stored.generalDiscountReason).toBe('Cliente frecuente');
      expect(Number(stored.generalDiscountPercentage)).toBe(3);
      expect(Number(stored.downPaymentPercentage)).toBe(30);
      expect(Number(stored.subtotal)).toBe(150000);
      expect(Number(stored.generalDiscountAmount)).toBe(4500);
      expect(Number(stored.itemDiscountsAmount)).toBe(9700);
      expect(Number(stored.finalPrice)).toBe(135800);
      expect(Number(stored.downPaymentAmount)).toBe(40740);
      expect(
        stored.items.map((i) => ({
          discountPercentage: i.discountPercentage === null ? null : Number(i.discountPercentage),
          discountReason: i.discountReason,
          generalDiscountAmount: Number(i.generalDiscountAmount),
          itemDiscountAmount: Number(i.itemDiscountAmount),
          unitPrice: Number(i.unitPrice),
          totalPrice: Number(i.totalPrice),
        })),
      ).toEqual([
        {
          discountPercentage: 10,
          discountReason: 'Volumen',
          generalDiscountAmount: 3000,
          itemDiscountAmount: 9700,
          unitPrice: 87300,
          totalPrice: 87300,
        },
        {
          discountPercentage: null,
          discountReason: null,
          generalDiscountAmount: 1500,
          itemDiscountAmount: 0,
          unitPrice: 12125,
          totalPrice: 48500,
        },
      ]);
    });

    it('devuelve en la consulta posterior las mismas condiciones y precios registrados', async () => {
      const { quote, item } = await seedWithItem();
      const registered = expectData(
        await ec.put(url(quote.id)).send({
          paymentTerms: 'Cheque a 60 días',
          generalDiscount: { percentage: 3, reason: 'Cliente frecuente' },
          itemDiscounts: [aDiscount(item.id)],
          downPaymentPercentage: 30,
        }),
        200,
      );

      const res = await ec.get(`/quotations/${quote.id}`);

      const body = expectData(res, 200);
      expect(body.commercialConditions).toEqual(registered.commercialConditions);
      expect(body.totals).toEqual(registered.totals);
      expect(body.items).toEqual(registered.items);
    });

    it('devuelve commercialConditions en null mientras no se registraron', async () => {
      const { quote } = await seedWithItem();

      const res = await ec.get(`/quotations/${quote.id}`);

      const body = expectData(res, 200);
      expect(body.commercialConditions).toBeNull();
      const stored = await getPrisma().quote.findUniqueOrThrow({ where: { id: quote.id } });
      expect(stored.paymentTerms).toBeNull();
    });

    it('guarda la condición de pago sin los espacios de los extremos', async () => {
      const { quote } = await seedWithItem();

      const res = await ec.put(url(quote.id)).send({ paymentTerms: '  30 días fecha factura  ' });

      const body = expectData(res, 200);
      expect(body.commercialConditions).toEqual({
        paymentTerms: '30 días fecha factura',
        generalDiscount: null,
        downPaymentPercentage: null,
      });
      const stored = await getPrisma().quote.findUniqueOrThrow({ where: { id: quote.id } });
      expect(stored.paymentTerms).toBe('30 días fecha factura');
    });

    it('permite registrar a un EC que no es el responsable ni el asignado', async () => {
      const { quote } = await seedWithItem('DRAFT', otherEc.userId);

      const res = await ec.put(url(quote.id)).send(aValidBody());

      const body = expectData(res, 200);
      expect(body.commercialConditions.paymentTerms).toBe('30 días fecha factura');
      const stored = await getPrisma().quote.findUniqueOrThrow({ where: { id: quote.id } });
      expect(stored.paymentTerms).toBe('30 días fecha factura');
      expect(stored.responsibleUserId).toBe(otherEc.userId);
    });
  });

  describe('datos inválidos', () => {
    const invalidBodies: Array<[string, (itemId: number) => Body, Detail]> = [
      ['condición de pago vacía', () => anInvalidBody(), PAYMENT_TERMS_REQUIRED],
      [
        'descuento general sin motivo',
        () => ({ ...aValidBody(), generalDiscount: { percentage: 3 } }),
        { field: 'generalDiscount.reason', message: REASON_REQUIRED },
      ],
      [
        'descuento de ítem sin motivo',
        (itemId) => ({ ...aValidBody(), itemDiscounts: [{ itemId, percentage: 10 }] }),
        { field: 'itemDiscounts[0].reason', message: REASON_REQUIRED },
      ],
      [
        'porcentaje fuera de rango',
        () => ({ ...aValidBody(), generalDiscount: { percentage: 150, reason: 'Cliente frecuente' } }),
        { field: 'generalDiscount.percentage', message: PERCENTAGE_OUT_OF_RANGE },
      ],
    ];

    it.each(invalidBodies)('responde 400 ante %s y no registra nada', async (_case, bodyFor, detail) => {
      const { quote, item } = await seedWithItem();
      const before = await snapshotQuotingDb();

      const res = await ec.put(url(quote.id)).send(bodyFor(item.id));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('rechaza un campo que el endpoint no declara y no registra nada', async () => {
      const { quote } = await seedWithItem();
      const before = await snapshotQuotingDb();

      const res = await ec.put(url(quote.id)).send({ ...aValidBody(), profitMargin: 10 });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('conserva las condiciones anteriores cuando el reemplazo se rechaza', async () => {
      const { quote, item } = await seedWithItem();
      const previous = expectData(
        await ec.put(url(quote.id)).send({
          paymentTerms: 'Cheque a 60 días',
          itemDiscounts: [aDiscount(item.id)],
          downPaymentPercentage: 30,
        }),
        200,
      );
      const before = await snapshotQuotingDb();

      const res = await ec.put(url(quote.id)).send({
        paymentTerms: 'Contado',
        generalDiscount: { percentage: 100, reason: 'Cliente frecuente' },
      });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'generalDiscount.percentage', message: PERCENTAGE_OUT_OF_RANGE },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
      const after = expectData(await ec.get(`/quotations/${quote.id}`), 200);
      expect(after.commercialConditions).toEqual(previous.commercialConditions);
      expect(after.totals).toEqual(previous.totals);
      expect(after.items).toEqual(previous.items);
    });

    it('responde 400 INVALID_PATH_PARAMETER si el id de la cotización no es un entero', async () => {
      await seedWithItem();
      const before = await snapshotQuotingDb();

      const res = await ec.put(url('abc')).send(aValidBody());

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
        { field: 'quotationId', message: 'Debe ser un número entero válido.' },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('estado y pertenencia', () => {
    it('responde 422 QUOTATION_WITHOUT_ITEMS en un borrador sin ítems y no registra nada', async () => {
      const { quote } = await createQuotationContext(ec.userId);
      const before = await snapshotQuotingDb();

      const res = await ec.put(url(quote.id)).send(aValidBody());

      expectRejection(res, 422, 'Unprocessable Content', 'QUOTATION_WITHOUT_ITEMS');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 409 QUOTATION_NOT_DRAFT en una cotización emitida y no la modifica', async () => {
      const { quote } = await seedWithItem('QUOTED');
      const before = await snapshotQuotingDb();

      const res = await ec.put(url(quote.id)).send({ paymentTerms: 'Contado', downPaymentPercentage: 30 });

      expectRejection(res, 409, 'Conflict', 'QUOTATION_NOT_DRAFT');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 404 QUOTATION_NOT_FOUND si la cotización no existe', async () => {
      await seedWithItem();
      const before = await snapshotQuotingDb();

      const res = await ec.put(url(MISSING_ID)).send(aValidBody());

      expectRejection(res, 404, 'Not Found', 'QUOTATION_NOT_FOUND');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each([
      ['de otra cotización', 'foreign', { field: 'itemDiscounts[0].itemId', message: FOREIGN_ITEM }],
      ['repetido', 'repeated', { field: 'itemDiscounts[1].itemId', message: REPEATED_ITEM }],
    ] as const)(
      'responde 400 por un ítem %s antes que por el estado de la cotización emitida',
      async (_case, kind, detail) => {
        const context = await seedWithItem('QUOTED');
        const itemDiscounts =
          kind === 'foreign'
            ? [aDiscount((await seedForeignItem(context)).id)]
            : [aDiscount(context.item.id), aDiscount(context.item.id)];
        const before = await snapshotQuotingDb();

        const res = await ec.put(url(context.quote.id)).send({ ...aValidBody(), itemDiscounts });

        expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail]);
        expect(await snapshotQuotingDb()).toEqual(before);
      },
    );
  });

  describe('orden de las validaciones: sesión, permiso y cuerpo', () => {
    it.each([
      ['sin token y con un cuerpo válido', undefined, aValidBody()],
      ['sin token y con un cuerpo inválido', undefined, anInvalidBody()],
      ['con un token inválido', 'Bearer no-es-un-token', aValidBody()],
    ])('responde 401 UNAUTHENTICATED %s', async (_case, authorization, body) => {
      const { quote } = await seedWithItem();
      const before = await snapshotQuotingDb();

      const pending = request(app.getHttpServer()).put(url(quote.id));
      if (authorization) pending.set('Authorization', authorization);
      const res = await pending.send(body);

      expectRejection(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each(ROLES_WITHOUT_PERMISSION)('responde 403 FORBIDDEN al rol %s y no registra nada', async (role) => {
      const { quote } = await seedWithItem();
      const before = await snapshotQuotingDb();

      const res = await withoutPermission[role].put(url(quote.id)).send(aValidBody());

      expectRejection(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each([
      ['un cuerpo inválido', false, anInvalidBody()],
      ['una cotización inexistente', true, aValidBody()],
    ])('responde la falta de permiso antes que %s', async (_case, missing, body) => {
      const { quote } = await seedWithItem();
      const before = await snapshotQuotingDb();

      const res = await withoutPermission.ERP.put(url(missing ? MISSING_ID : quote.id)).send(body);

      expectRejection(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('informa juntos todos los errores del cuerpo y no registra nada', async () => {
      const { quote, item } = await seedWithItem();
      const before = await snapshotQuotingDb();

      const res = await ec.put(url(quote.id)).send({
        paymentTerms: '',
        generalDiscount: { percentage: 3 },
        itemDiscounts: [{ itemId: item.id, reason: 'Volumen' }],
        downPaymentPercentage: 150,
      });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR');
      expect([...res.body.details].sort(byField)).toEqual(
        [
          PAYMENT_TERMS_REQUIRED,
          { field: 'generalDiscount.reason', message: REASON_REQUIRED },
          { field: 'itemDiscounts[0].percentage', message: 'Ingresá el porcentaje del descuento' },
          { field: 'downPaymentPercentage', message: PERCENTAGE_OUT_OF_RANGE },
        ].sort(byField),
      );
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    const bodyFirstCases: Array<[string, () => Promise<{ quotationId: number; body: Body }>]> = [
      ['una cotización inexistente', async () => ({ quotationId: MISSING_ID, body: anInvalidBody() })],
      [
        'una cotización emitida',
        async () => ({ quotationId: (await seedWithItem('QUOTED')).quote.id, body: anInvalidBody() }),
      ],
      [
        'un borrador sin ítems',
        async () => ({ quotationId: (await createQuotationContext(ec.userId)).quote.id, body: anInvalidBody() }),
      ],
      [
        'un ítem de otra cotización',
        async () => {
          const context = await seedWithItem();
          const foreign = await seedForeignItem(context);
          return {
            quotationId: context.quote.id,
            body: { ...anInvalidBody(), itemDiscounts: [aDiscount(foreign.id)] },
          };
        },
      ],
      [
        'un ítem repetido',
        async () => {
          const { quote, item } = await seedWithItem();
          return {
            quotationId: quote.id,
            body: { ...anInvalidBody(), itemDiscounts: [aDiscount(item.id), aDiscount(item.id)] },
          };
        },
      ],
    ];

    it.each(bodyFirstCases)('responde el error del cuerpo antes que %s', async (_case, prepare) => {
      const { quotationId, body } = await prepare();
      const before = await snapshotQuotingDb();

      const res = await ec.put(url(quotationId)).send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [PAYMENT_TERMS_REQUIRED]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
