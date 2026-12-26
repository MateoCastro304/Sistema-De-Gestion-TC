import { INestApplication } from '@nestjs/common';

import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import {
  expectNoMoneyKeys,
  PLANNED_STEP_KEYS,
  WORK_ORDER_DETAIL_KEYS,
  WORK_ORDER_DOCUMENT_KEYS,
  WORK_ORDER_FACTORY_KEYS,
  WORK_ORDER_HISTORY_KEYS,
  WORK_ORDER_MANAGER_KEYS,
  WORK_ORDER_PART_KEYS,
  WORK_ORDER_QUOTATION_KEYS,
} from '../../shared/contract/work-order';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import { createFile, FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createQuoteComponent } from '../../shared/factories/quote-component.factory';
import { userSummary } from '../../shared/factories/quotation-query.factory';
import {
  clearWorkOrderTables,
  createExtraQuotation,
  createOrder,
  createWorkOrderContext,
  quotationCode,
  snapshotWorkOrderDb,
  WorkOrderContext,
} from '../../shared/factories/work-order-db';
import { createWorkOrderStatusChange } from '../../shared/factories/work-order.factory';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const BASE_ID = 1_610_000_000;
const OPEN_ID = BASE_ID + 1;
const FINISHED_ID = BASE_ID + 2;
const ASSEMBLY_ID = BASE_ID + 3;
const REPAIR_ID = BASE_ID + 4;

/** Hoy es 2026-11-20 (reloj fijo). */
const OPEN_AGREED = '2026-11-18';
const OPEN_MARKED_AT = '2026-11-19T06:05:00.000Z';
const OPEN_CREATED_AT = '2026-11-01T12:00:00.000Z';
const DESCRIPTION = 'Eje de transmisión Ø 40 × 320 mm';

/**
 * Entrega pactada el 15, marca el 16 y finalizada el 18 a las 01:30 UTC: en Córdoba (UTC-3) todavía es
 * el 17. Los días congelados son 2 (del 15 al 17), no los 5 que van hasta hoy ni los 3 que da el día UTC.
 */
const FINISHED_AGREED = '2026-11-15';
const FINISHED_MARKED_AT = '2026-11-16T06:00:00.000Z';
const FINISHED_CUT_AT = '2026-11-18T01:30:00.000Z';

describe('GET /work-orders/:workOrderId', () => {
  let app: INestApplication;
  let jt: Api;
  let ctx: WorkOrderContext;
  let openQuotation: Awaited<ReturnType<typeof createExtraQuotation>>;
  let openItemId: number;
  let file: Awaited<ReturnType<typeof createFile>>;

  beforeAll(async () => {
    app = await startTestApp([CLOCK_OVERRIDE, FILE_STORAGE_OVERRIDE]);
    jt = await signInAs(app, 'JT');
    await clearWorkOrderTables();
    ctx = await createWorkOrderContext(jt.userId);
    openQuotation = await createExtraQuotation(ctx);
    file = await createFile({
      quoteRequestId: openQuotation.quoteRequest.id,
      uploadedByUserId: jt.userId,
      partId: ctx.part.id,
    });

    const open = await createOrder(ctx, {
      id: OPEN_ID,
      status: 'IN_CONSTRUCTION',
      createdAt: new Date(OPEN_CREATED_AT),
      agreedDeliveryDate: OPEN_AGREED,
      delayedAt: new Date(OPEN_MARKED_AT),
      description: DESCRIPTION,
      quoteId: openQuotation.quote.id,
      fileIds: [file.id],
    });
    openItemId = open.item.id;
    await getPrisma().quotedOutsourcedProcess.create({
      data: {
        quoteItemId: open.item.id,
        id: 1,
        supplierId: ctx.refs.processSupplier.id,
        name: 'Tratamiento térmico',
        description: 'Templado y revenido',
        totalCost: 15000,
      },
    });
    await getPrisma().quoteItem.update({ where: { id: open.item.id }, data: { lastOutsourcedProcessId: 1 } });

    // Los ids van al revés del orden temporal y se insertan fuera de orden: solo `at` puede ordenarlos.
    const history = [
      {
        id: BASE_ID + 102,
        from: 'MATERIAL_ORDERED',
        to: 'PENDING_CONSTRUCTION',
        at: 3,
        user: true,
        reason: 'Llegó el material',
      },
      { id: BASE_ID + 104, from: null, to: 'PENDING_MATERIAL_PURCHASE', at: 1, user: true },
      { id: BASE_ID + 101, from: 'PENDING_CONSTRUCTION', to: 'IN_CONSTRUCTION', at: 4, user: true },
      { id: BASE_ID + 103, from: 'PENDING_MATERIAL_PURCHASE', to: 'MATERIAL_ORDERED', at: 2, user: false },
    ] as const;
    for (const change of history) {
      await createWorkOrderStatusChange({
        id: change.id,
        workOrderId: OPEN_ID,
        from: change.from,
        to: change.to,
        changedAt: new Date(`2026-11-0${change.at}T12:00:00.000Z`),
        userId: change.user ? jt.userId : null,
        reason: 'reason' in change ? change.reason : null,
      });
    }

    await createOrder(ctx, {
      id: FINISHED_ID,
      status: 'FINISHED',
      createdAt: new Date('2026-11-02T12:00:00.000Z'),
      agreedDeliveryDate: FINISHED_AGREED,
      delayedAt: new Date(FINISHED_MARKED_AT),
      description: 'Soporte de apoyo',
    });
    await createWorkOrderStatusChange({
      id: BASE_ID + 201,
      workOrderId: FINISHED_ID,
      from: 'IN_CONSTRUCTION',
      to: 'FINISHED',
      changedAt: new Date(FINISHED_CUT_AT),
      userId: jt.userId,
    });
  });

  afterAll(async () => {
    await clearWorkOrderTables();
    await stopTestApp();
  });

  describe('con una orden existente', () => {
    it('devuelve el detalle de una pieza individual con la forma exacta del recurso', async () => {
      const res = await jt.get(`/work-orders/${OPEN_ID}`);

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(WORK_ORDER_DETAIL_KEYS);
      expect(Object.keys(body.quotation).sort()).toEqual(WORK_ORDER_QUOTATION_KEYS);
      expect(Object.keys(body.factory).sort()).toEqual(WORK_ORDER_FACTORY_KEYS);
      expect(Object.keys(body.manager).sort()).toEqual(WORK_ORDER_MANAGER_KEYS);
      expect(Object.keys(body.part).sort()).toEqual(WORK_ORDER_PART_KEYS);
      for (const step of body.plannedSteps) expect(Object.keys(step).sort()).toEqual(PLANNED_STEP_KEYS);
      for (const document of body.documents) expect(Object.keys(document).sort()).toEqual(WORK_ORDER_DOCUMENT_KEYS);
      for (const change of body.history) expect(Object.keys(change).sort()).toEqual(WORK_ORDER_HISTORY_KEYS);
      expect(body).toMatchObject({
        id: OPEN_ID,
        code: `OT-${OPEN_ID}`,
        description: DESCRIPTION,
        quantity: 5,
        agreedDeliveryDate: OPEN_AGREED,
        createdAt: OPEN_CREATED_AT,
        itemType: 'SINGLE_PART',
        componentCount: 0,
        deliveryDays: 10,
        cancellationReason: null,
        quotation: {
          id: openQuotation.quote.id,
          code: quotationCode(openQuotation),
          itemId: openItemId,
          itemPosition: 1,
        },
        factory: { id: String(ctx.factory.id), legalName: ctx.factory.name, code: ctx.factory.code },
        manager: {
          factoryId: String(ctx.manager.factoryId),
          id: String(ctx.manager.id),
          firstName: ctx.manager.name,
          lastName: ctx.manager.lastName,
        },
        part: {
          id: ctx.part.id,
          drawingNumber: 'ZZOT-PL-1',
          revision: 'A',
          variant: null,
          internalCode: null,
          name: 'Eje de transmisión',
        },
      });
    });

    it('trae el plan cotizado en orden, los archivos del ítem y el historial ascendente sin la marca', async () => {
      const res = await jt.get(`/work-orders/${OPEN_ID}`);

      const body = expectData(res, 200);
      const { refs } = ctx;
      expect(body.plannedSteps).toEqual([
        {
          position: 1,
          kind: 'MATERIAL',
          componentPath: [],
          name: `${refs.material.name} ${refs.material.quality}`,
          description: 'Barra',
          hoursPerUnit: null,
          quantity: 10,
          unit: 'KG',
          supplier: { id: refs.materialSupplier.id, legalName: refs.materialSupplier.legalName },
        },
        {
          position: 2,
          kind: 'OWN_PROCESS',
          componentPath: [],
          name: refs.processType.name,
          description: 'Torneado',
          hoursPerUnit: 0.5,
          quantity: null,
          unit: null,
          supplier: null,
        },
        {
          position: 3,
          kind: 'OUTSOURCED_PROCESS',
          componentPath: [],
          name: 'Tratamiento térmico',
          description: 'Templado y revenido',
          hoursPerUnit: null,
          quantity: null,
          unit: null,
          supplier: { id: refs.processSupplier.id, legalName: refs.processSupplier.legalName },
        },
      ]);
      expect(body.documents).toEqual([
        {
          id: file.id,
          type: 'DRAWING',
          category: 'TWO_D',
          fileName: file.originalName,
          extension: 'pdf',
          sizeBytes: 972800,
          status: 'READY',
          thumbnailUrl: expect.stringContaining(file.thumbnailKey as string),
          hasPrintable: false,
          partId: ctx.part.id,
          componentPath: [],
        },
      ]);
      const actor = await userSummary(jt.userId);
      expect(body.history).toEqual([
        {
          at: '2026-11-01T12:00:00.000Z',
          from: null,
          to: 'PENDING_MATERIAL_PURCHASE',
          actor: 'USER',
          user: actor,
          reason: null,
        },
        {
          at: '2026-11-02T12:00:00.000Z',
          from: 'PENDING_MATERIAL_PURCHASE',
          to: 'MATERIAL_ORDERED',
          actor: 'SYSTEM',
          user: null,
          reason: null,
        },
        {
          at: '2026-11-03T12:00:00.000Z',
          from: 'MATERIAL_ORDERED',
          to: 'PENDING_CONSTRUCTION',
          actor: 'USER',
          user: actor,
          reason: 'Llegó el material',
        },
        {
          at: '2026-11-04T12:00:00.000Z',
          from: 'PENDING_CONSTRUCTION',
          to: 'IN_CONSTRUCTION',
          actor: 'USER',
          user: actor,
          reason: null,
        },
      ]);
    });

    it('una orden demorada en construcción conserva su estado y cuenta los días de atraso hasta hoy', async () => {
      const res = await jt.get(`/work-orders/${OPEN_ID}`);

      expect(expectData(res, 200)).toMatchObject({
        status: 'IN_CONSTRUCTION',
        delayed: true,
        delayedAt: OPEN_MARKED_AT,
        delayDays: 2,
      });
    });

    it('una finalizada con la marca congela los días en el día del corte, según la zona del negocio', async () => {
      const res = await jt.get(`/work-orders/${FINISHED_ID}`);

      expect(expectData(res, 200)).toMatchObject({
        status: 'FINISHED',
        delayed: true,
        delayedAt: FINISHED_MARKED_AT,
        delayDays: 2,
      });
    });

    it('no trae importes de ningún tipo', async () => {
      const res = await jt.get(`/work-orders/${OPEN_ID}`);

      expectNoMoneyKeys(expectData(res, 200));
    });
  });

  describe('con un conjunto o una reparación', () => {
    let sharedFile: Awaited<ReturnType<typeof createFile>>;
    let ownFile: Awaited<ReturnType<typeof createFile>>;

    beforeAll(async () => {
      const fileSeed = { quoteRequestId: ctx.quoteRequest.id, uploadedByUserId: jt.userId, partId: ctx.part.id };
      sharedFile = await createFile(fileSeed);
      ownFile = await createFile(fileSeed);
      const orderSeed = {
        status: 'PENDING_MATERIAL_PURCHASE',
        createdAt: new Date('2026-11-03T12:00:00.000Z'),
        agreedDeliveryDate: '2026-11-30',
      } as const;
      const component = { partId: ctx.part.id, refs: ctx.refs, quantityPerAssembly: 1 };

      const assembly = await createOrder(ctx, { ...orderSeed, id: ASSEMBLY_ID, fileIds: [sharedFile.id] });
      const root = assembly.item;
      const box = await createQuoteComponent({ ...component, root, description: 'Caja', withoutMaterial: true });
      await createQuoteComponent({ ...component, root, description: 'Eje', fileIds: [sharedFile.id] });
      // La tapa se da de alta después del eje: el recorrido en profundidad la pone antes.
      await createQuoteComponent({ ...component, root, parent: box, description: 'Tapa', fileIds: [ownFile.id] });

      const repair = await createOrder(ctx, { ...orderSeed, id: REPAIR_ID });
      await getPrisma().quotedSparePart.create({
        data: {
          quoteItemId: repair.item.id,
          id: 1,
          supplierId: ctx.refs.replacementSupplier.id,
          description: 'Rodamiento 6205 2RS',
          quantityPerUnit: 2,
          unitPrice: 1000,
          costPerUnit: 2000,
        },
      });
      await getPrisma().quoteItem.update({ where: { id: repair.item.id }, data: { lastSparePartId: 1 } });
      await createQuoteComponent({
        ...component,
        root: repair.item,
        containerType: 'REPAIR',
        description: 'Buje',
      });
    });

    function materialStep(position: number, componentPath: string[]) {
      const { material, materialSupplier } = ctx.refs;
      return {
        position,
        kind: 'MATERIAL',
        componentPath,
        name: `${material.name} ${material.quality}`,
        description: 'Barra',
        hoursPerUnit: null,
        quantity: 10,
        unit: 'KG',
        supplier: { id: materialSupplier.id, legalName: materialSupplier.legalName },
      };
    }

    function processStep(position: number, componentPath: string[]) {
      return {
        position,
        kind: 'OWN_PROCESS',
        componentPath,
        name: ctx.refs.processType.name,
        description: 'Torneado',
        hoursPerUnit: 0.5,
        quantity: null,
        unit: null,
        supplier: null,
      };
    }

    it('recorre los componentes de un conjunto en profundidad, en el plan y en los archivos', async () => {
      const res = await jt.get(`/work-orders/${ASSEMBLY_ID}`);

      const body = expectData(res, 200);
      expect(body).toMatchObject({ itemType: 'ASSEMBLY', componentCount: 3 });
      expect(body.plannedSteps).toEqual([
        materialStep(1, []),
        processStep(2, []),
        processStep(3, ['Caja']),
        materialStep(4, ['Caja', 'Tapa']),
        processStep(5, ['Caja', 'Tapa']),
        materialStep(6, ['Eje']),
        processStep(7, ['Eje']),
      ]);
      for (const document of body.documents) expect(Object.keys(document).sort()).toEqual(WORK_ORDER_DOCUMENT_KEYS);
      expect(
        body.documents.map((document: { id: string; componentPath: string[] }) => [
          document.id,
          document.componentPath,
        ]),
      ).toEqual([
        [sharedFile.id, []],
        [ownFile.id, ['Caja', 'Tapa']],
        [sharedFile.id, ['Eje']],
      ]);
      expectNoMoneyKeys(body);
    });

    it('en una reparación pone los repuestos del ítem antes de los pasos de sus componentes', async () => {
      const res = await jt.get(`/work-orders/${REPAIR_ID}`);

      const body = expectData(res, 200);
      const { replacementSupplier } = ctx.refs;
      expect(body).toMatchObject({ itemType: 'REPAIR', componentCount: 1 });
      expect(body.plannedSteps).toEqual([
        materialStep(1, []),
        processStep(2, []),
        {
          position: 3,
          kind: 'SPARE_PART',
          componentPath: [],
          name: 'Rodamiento 6205 2RS',
          description: 'Rodamiento 6205 2RS',
          hoursPerUnit: null,
          quantity: 2,
          unit: null,
          supplier: { id: replacementSupplier.id, legalName: replacementSupplier.legalName },
        },
        materialStep(4, ['Buje']),
        processStep(5, ['Buje']),
      ]);
    });
  });

  describe('con un identificador que no corresponde', () => {
    it.each(['999999999', '0', '-1', '2147483648'])(
      '404 WORK_ORDER_NOT_FOUND con %s, un entero sin orden, y no cambia la base',
      async (workOrderId) => {
        const before = await snapshotWorkOrderDb();

        const res = await jt.get(`/work-orders/${workOrderId}`);

        expectErrorCode(res, 404, 'Not Found', 'WORK_ORDER_NOT_FOUND');
        expect(res.body.details).toBeUndefined();
        expect(await snapshotWorkOrderDb()).toEqual(before);
      },
    );

    it.each(['abc', '1.5', '12abc'])(
      '400 INVALID_PATH_PARAMETER con %s, que no es un entero, y no cambia la base',
      async (workOrderId) => {
        const before = await snapshotWorkOrderDb();

        const res = await jt.get(`/work-orders/${workOrderId}`);

        expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
          { field: 'workOrderId', message: expect.any(String) },
        ]);
        expect(await snapshotWorkOrderDb()).toEqual(before);
      },
    );
  });
});
