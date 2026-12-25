import { INestApplication } from '@nestjs/common';

import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { expectQuotationShape } from '../../shared/contract/quotation';
import { EC_COMPONENT_KEYS, EC_ITEM_KEYS } from '../../shared/contract/quote-item';
import {
  aComponentBody,
  createAssembly,
  createSubassembly,
  findStoredItems,
} from '../../shared/factories/assembly.factory';
import { createFile, FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { aPartBody } from '../../shared/factories/part.factory';
import { createItemRefs, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

describe('PATCH /quotations/:quotationId/items/:itemId con componentes', () => {
  let app: INestApplication;
  let api: Api;
  let refs: ItemRefs;
  let context: Awaited<ReturnType<typeof createQuotationContext>>;
  let assembly: Awaited<ReturnType<typeof createAssembly>>;
  let path: string;

  beforeAll(async () => {
    app = await startTestApp([FILE_STORAGE_OVERRIDE]);
    api = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
    refs = await createItemRefs();
    context = await createQuotationContext(api.userId);
    assembly = await createAssembly(options());
    path = `/quotations/${context.quote.id}/items/${assembly.root.id}`;
  });

  const options = () => ({
    quoteId: context.quote.id,
    factoryId: context.factory.id,
    userId: api.userId,
    refs,
  });

  async function quoteTotals() {
    const quote = await getPrisma().quote.findUniqueOrThrow({ where: { id: context.quote.id } });
    return [Number(quote.subtotal), Number(quote.finalPrice)];
  }

  describe('cambios en el árbol', () => {
    it('al cambiar la cantidad del conjunto recalcula cantidades efectivas y costos por unidad, no los de lote', async () => {
      const res = await api.patch(path).send({ quantity: 5 });

      const quotation = expectData(res, 200);
      expectQuotationShape(quotation);
      const [item] = quotation.items;
      expect(Object.keys(item).sort()).toEqual(EC_ITEM_KEYS);
      expect(item).toMatchObject({ quantity: 5, unitPrice: 10200, totalPrice: 51000 });
      expect(item.costs).toEqual({
        batchCost: 0,
        unitCost: 2000,
        ownCost: 10000,
        componentsCost: 41000,
        totalCost: 51000,
      });
      const [shaft, housing] = item.components;
      expect(shaft).toMatchObject({ quantityPerAssembly: 2, effectiveQuantity: 10 });
      expect(shaft.costs).toEqual({
        batchCost: 12000,
        unitCost: 1000,
        ownCost: 22000,
        componentsCost: 0,
        totalCost: 22000,
      });
      expect(housing).toMatchObject({ quantityPerAssembly: 1, effectiveQuantity: 5 });
      expect(housing.costs).toEqual({
        batchCost: 9000,
        unitCost: 2000,
        ownCost: 19000,
        componentsCost: 0,
        totalCost: 19000,
      });

      const stored = await findStoredItems(context.quote.id);
      expect(
        stored.map((row) => [row.id, row.quantity, row.batchCost, row.ownCost, row.componentsCost, row.totalCost]),
      ).toEqual([
        [assembly.root.id, 5, 0, 10000, 41000, 51000],
        [assembly.shaft.id, 2, 12000, 22000, 0, 22000],
        [assembly.housing.id, 1, 9000, 19000, 0, 19000],
      ]);
      expect(await quoteTotals()).toEqual([51000, 51000]);
    });

    it('elimina el componente que no figura en la lista, con sus subcomponentes y las piezas que solo usaban', async () => {
      await createSubassembly(options(), assembly.root.id);

      const res = await api.patch(path).send({ components: [{ id: assembly.shaft.id }, { id: assembly.housing.id }] });

      const [item] = expectData(res, 200).items;
      expect(item.components.map((c: { id: number; position: number }) => [c.id, c.position])).toEqual([
        [assembly.shaft.id, 1],
        [assembly.housing.id, 2],
      ]);
      expect(item.costs).toEqual({
        batchCost: 0,
        unitCost: 2000,
        ownCost: 6000,
        componentsCost: 33000,
        totalCost: 39000,
      });
      expect(item.totalPrice).toBe(39000);

      const stored = await findStoredItems(context.quote.id);
      expect(stored.map((row) => row.id)).toEqual([assembly.root.id, assembly.shaft.id, assembly.housing.id]);
      const parts = await getPrisma().part.findMany({ orderBy: { id: 'asc' } });
      expect(parts.map((part) => part.id)).toEqual([
        assembly.root.partId,
        assembly.shaft.partId,
        assembly.housing.partId,
      ]);
      expect(await getPrisma().quotedMaterial.count()).toBe(2);
      expect(await getPrisma().quotedOwnProcess.count()).toBe(3);
      expect(await quoteTotals()).toEqual([39000, 39000]);
    });

    it('agrega el componente que llega sin id y registra su pieza, sin tocar los que ya estaban', async () => {
      const existingMaterials = () =>
        getPrisma().quotedMaterial.findMany({
          where: { quoteItemId: { in: [assembly.shaft.id, assembly.housing.id] } },
          orderBy: { quoteItemId: 'asc' },
        });
      const materialsBefore = await existingMaterials();
      const lid = aComponentBody(refs, {
        part: aPartBody({ drawingNumber: 'P-212', name: 'Tapa' }),
        description: 'Tapa',
        quantityPerAssembly: 4,
        material: {
          materialId: refs.material.id,
          presentation: 'Chapa',
          unit: 'KG',
          supplierId: refs.materialSupplier.id,
          quantity: 6,
          unitPrice: 500,
        },
        ownProcesses: [],
      });

      const res = await api
        .patch(path)
        .send({ components: [{ id: assembly.shaft.id }, { id: assembly.housing.id }, lid] });

      const [item] = expectData(res, 200).items;
      expect(item.components).toHaveLength(3);
      const added = item.components[2];
      expect(Object.keys(added).sort()).toEqual(EC_COMPONENT_KEYS);
      expect(added).toMatchObject({
        position: 3,
        type: 'SINGLE_PART',
        description: 'Tapa',
        quantityPerAssembly: 4,
        effectiveQuantity: 12,
      });
      expect(added.part).toMatchObject({ drawingNumber: 'P-212', name: 'Tapa', otherItemCount: 0 });
      expect(added.costs).toEqual({ batchCost: 3000, unitCost: 0, ownCost: 3000, componentsCost: 0, totalCost: 3000 });
      expect(item.costs).toMatchObject({ componentsCost: 36000, totalCost: 42000 });
      expect(item).toMatchObject({ unitPrice: 14000, totalPrice: 42000 });

      const stored = await findStoredItems(context.quote.id);
      expect(stored).toHaveLength(4);
      expect(stored.find((row) => row.id === added.id)).toMatchObject({
        parentItemId: assembly.root.id,
        quantity: 4,
        deliveryDays: null,
        unitPrice: null,
        totalPrice: null,
        totalCost: 3000,
      });
      const part = await getPrisma().part.findUniqueOrThrow({ where: { id: added.part.id } });
      expect(part).toMatchObject({ factoryId: context.factory.id, drawingNumber: 'P-212' });
      expect(await existingMaterials()).toEqual(materialsBefore);
      expect(await quoteTotals()).toEqual([42000, 42000]);
    });

    it('al eliminar el componente dueño de la pieza de un archivo compartido, el archivo queda sin pieza', async () => {
      const file = await createFile({
        quoteRequestId: context.quoteRequest.id,
        uploadedByUserId: api.userId,
        partId: assembly.shaft.partId,
      });
      await getPrisma().quotedItemFile.createMany({
        data: [
          { quoteItemId: assembly.shaft.id, fileId: file.id },
          { quoteItemId: assembly.housing.id, fileId: file.id },
        ],
      });

      const res = await api.patch(path).send({ components: [{ id: assembly.housing.id }] });

      const [item] = expectData(res, 200).items;
      expect(item.components).toHaveLength(1);
      expect(item.components[0]).toMatchObject({ id: assembly.housing.id, position: 1 });
      expect(item.components[0].documents).toHaveLength(1);
      expect(item.components[0].documents[0]).toMatchObject({ id: file.id, partId: null });
      expect(await getPrisma().part.count({ where: { id: assembly.shaft.partId } })).toBe(0);
      const stored = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
      expect(stored.partId).toBeNull();
      const links = await getPrisma().quotedItemFile.findMany({ where: { fileId: file.id } });
      expect(links.map((link) => link.quoteItemId)).toEqual([assembly.housing.id]);
    });
  });

  describe('rechazos', () => {
    it('responde 404 QUOTATION_ITEM_NOT_FOUND con el id de un componente y no cambia nada', async () => {
      const before = await snapshotQuotingDb();

      const res = await api
        .patch(`/quotations/${context.quote.id}/items/${assembly.shaft.id}`)
        .send({ description: 'Eje rectificado' });

      expectErrorCode(res, 404, 'Not Found', 'QUOTATION_ITEM_NOT_FOUND');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
