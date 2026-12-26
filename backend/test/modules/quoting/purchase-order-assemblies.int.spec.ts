import { INestApplication } from '@nestjs/common';

import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { EC_COMPONENT_KEYS, EC_ITEM_KEYS, ERP_COMPONENT_KEYS, ERP_ITEM_KEYS } from '../../shared/contract/quote-item';
import { createAssembly, createSubassembly } from '../../shared/factories/assembly.factory';
import {
  aPurchaseOrderBody,
  agreedLines,
  clearPurchaseOrderTables,
  createQuotationToAward,
  SeededItem,
  snapshotPurchaseOrderState,
} from '../../shared/factories/purchase-order.factory';
import { createItemRefs, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clockOverride, MutableClock } from '../../shared/fakes/mutable-clock.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const TODAY = '2026-12-14';
const NOT_OF_QUOTATION = 'El ítem no es de esta cotización';

type Component = { components: Component[] } & Record<string, unknown>;

describe('POST /quotations/{quotationId}/purchase-order', () => {
  let app: INestApplication;
  let api: Api;
  let ec: Api;
  let refs: ItemRefs;
  const clock = new MutableClock();

  beforeAll(async () => {
    app = await startTestApp([clockOverride(clock)]);
    api = await signInAs(app, 'ERP');
    ec = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearPurchaseOrderTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    clock.setToday(TODAY);
    await clearPurchaseOrderTables();
    refs = await createItemRefs();
  });

  const url = (id: number) => `/quotations/${id}/purchase-order`;

  const seed = (options: Partial<Parameters<typeof createQuotationToAward>[0]> = {}) =>
    createQuotationToAward({ userId: api.userId, refs, ...options });

  describe('conjuntos adjudicados', () => {
    const informal = (items: SeededItem[]) =>
      aPurchaseOrderBody(null, agreedLines(items), { type: 'INFORMAL', number: null });

    const assemblyOptions = (seeded: Awaited<ReturnType<typeof seed>>) => ({
      quoteId: seeded.quote.id,
      factoryId: seeded.factory.id,
      userId: api.userId,
      refs,
    });

    /** El conjunto sembrado como renglón a adjudicar, con el precio cotizado que quedó guardado. */
    async function asAwardable(id: number): Promise<SeededItem> {
      const row = await getPrisma().quoteItem.findUniqueOrThrow({ where: { id } });
      return { id, quantity: row.quantity, unitPrice: Number(row.unitPrice), deliveryDays: row.deliveryDays! };
    }

    async function workOrderStatuses(): Promise<Array<[number, string]>> {
      const orders = await getPrisma().workOrder.findMany({
        include: { status: true },
        orderBy: { quoteItemId: 'asc' },
      });
      return orders.map((order) => [order.quoteItemId, order.status.name]);
    }

    const allComponents = (components: Component[]): Component[] =>
      components.flatMap((component) => [component, ...allComponents(component.components)]);

    it('la orden de trabajo del ítem con material nace pendiente de compra y la del ítem sin material en ningún nivel, pendiente de construcción', async () => {
      const seeded = await seed({ items: [{ quantity: 1, unitPrice: 87300, deliveryDays: 10 }] });
      // Se siembra directo porque la API no permite un ítem sin material en ningún nivel (contrato §3.13).
      const { root } = await createAssembly({
        ...assemblyOptions(seeded),
        componentMaterials: { shaft: false, housing: false },
      });
      const withMaterial = seeded.items[0];

      const res = await api.post(url(seeded.quote.id)).send(informal([withMaterial, await asAwardable(root.id)]));

      const body = expectData(res, 201);
      const byId = (id: number) => body.items.find((row: { id: number }) => row.id === id);
      expect(byId(withMaterial.id).workOrder.status).toBe('PENDING_MATERIAL_PURCHASE');
      expect(byId(root.id).workOrder.status).toBe('PENDING_CONSTRUCTION');
      expect(await workOrderStatuses()).toEqual([
        [withMaterial.id, 'PENDING_MATERIAL_PURCHASE'],
        [root.id, 'PENDING_CONSTRUCTION'],
      ]);
    });

    it.each([
      ['un componente', { shaft: false, housing: true }, false],
      ['un subcomponente', { shaft: false, housing: false }, true],
    ])(
      'la orden de trabajo de un conjunto sin material propio nace pendiente de compra si lo tiene solo %s',
      async (_name, componentMaterials, withSubassembly) => {
        const seeded = await seed({ items: [] });
        const options = assemblyOptions(seeded);
        const { root } = await createAssembly({ ...options, componentMaterials });
        if (withSubassembly) await createSubassembly(options, root.id);

        const res = await api.post(url(seeded.quote.id)).send(informal([await asAwardable(root.id)]));

        const body = expectData(res, 201);
        expect(body.items[0].workOrder.status).toBe('PENDING_MATERIAL_PURCHASE');
        expect(await workOrderStatuses()).toEqual([[root.id, 'PENDING_MATERIAL_PURCHASE']]);
      },
    );

    it('adjudica el conjunto entero con una sola orden de trabajo, y los componentes no llevan adjudicación', async () => {
      const seeded = await seed({ items: [] });
      const options = assemblyOptions(seeded);
      const { root, shaft, housing } = await createAssembly(options);
      const { box, lid } = await createSubassembly(options, root.id);

      const res = await api.post(url(seeded.quote.id)).send(informal([await asAwardable(root.id)]));

      const body = expectData(res, 201);
      expect(body.status).toBe('AWARDED');
      const orders = await getPrisma().workOrder.findMany();
      expect(orders.map((order) => order.quoteItemId)).toEqual([root.id]);
      const read = expectData(await ec.get(`/quotations/${seeded.quote.id}`), 200);
      const views = [
        { items: body.items, itemKeys: ERP_ITEM_KEYS, componentKeys: ERP_COMPONENT_KEYS },
        { items: read.items, itemKeys: EC_ITEM_KEYS, componentKeys: EC_COMPONENT_KEYS },
      ];
      for (const { items, itemKeys, componentKeys } of views) {
        expect(items).toHaveLength(1);
        expect(Object.keys(items[0]).sort()).toEqual(itemKeys);
        expect(items[0]).toMatchObject({
          id: root.id,
          awarded: true,
          agreedUnitPrice: 15000,
          agreedTotalPrice: 45000,
        });
        expect(items[0].workOrder).toMatchObject({ id: orders[0].id, status: 'PENDING_MATERIAL_PURCHASE' });
        const components = allComponents(items[0].components);
        expect(components).toHaveLength(4);
        for (const component of components) {
          expect(Object.keys(component).sort()).toEqual(componentKeys);
        }
      }
      const rows = await getPrisma().quoteItem.findMany({
        where: { quoteId: seeded.quote.id },
        orderBy: { id: 'asc' },
      });
      expect(rows.map((row) => [row.id, row.agreedUnitPrice === null ? null : Number(row.agreedUnitPrice)])).toEqual([
        [root.id, 15000],
        [shaft.id, null],
        [housing.id, null],
        [box.id, null],
        [lid.id, null],
      ]);
    });

    it('rechaza el itemId de un componente con el details del contrato y no escribe nada', async () => {
      const seeded = await seed({ items: [] });
      const { shaft } = await createAssembly(assemblyOptions(seeded));
      const before = await snapshotPurchaseOrderState();

      const res = await api
        .post(url(seeded.quote.id))
        .send(
          aPurchaseOrderBody(null, [{ itemId: shaft.id, agreedUnitPrice: 3000 }], { type: 'INFORMAL', number: null }),
        );

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'items[0].itemId', message: NOT_OF_QUOTATION },
      ]);
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });
  });
});
