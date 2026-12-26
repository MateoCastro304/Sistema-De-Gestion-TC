import { aDraftDetails } from '../../../../infrastructure/persistence/in-memory/quotation-details';
import { GetQuotationDetail } from './get-quotation-detail.use-case';
import { Quotation } from '../../../domain/entities/quotation.entity';
import { QuoteItem } from '../../../domain/entities/quote-item.entity';
import {
  FACTORY_ID,
  QUOTATION_ID,
  QuotingWorld,
  REQUEST_ID,
} from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { purchaseOrderDocument } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { PurchaseOrder } from '../../../domain/value-objects/purchase-order.vo';

describe('GetQuotationDetail', () => {
  let world: QuotingWorld;
  let useCase: GetQuotationDetail;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new GetQuotationDetail(
      world.quotations,
      world.headers,
      world.parts,
      world.catalog,
      world.documents,
      world.requesters,
      world.staff,
      world.clock,
      world.purchaseOrders,
      world.purchaseOrderDocuments,
      world.itemWorkOrders,
      world.quotationHistory,
    );
  });

  it('une los ítems con la pieza, el catálogo y los archivos, con los costos de cada componente', async () => {
    const part = world.parts.add(FACTORY_ID);
    const item = QuoteItem.create(
      world.itemProps(part.id, {
        documentIds: ['file-1'],
        ownProcesses: [{ processTypeId: 2, description: 'Torneado', hoursPerUnit: 0.5, hourlyRate: 2547 }],
        outsourcedProcesses: [{ name: 'Galvanizado', description: 'En caliente', supplierId: 10, totalCost: 15000 }],
        spareParts: [{ description: 'Rodamiento', supplierId: 8, quantityPerUnit: 2, unitPrice: 1000 }],
      }),
      world.itemCatalog(),
    ).withId(1);
    world.quotations.seed(
      Quotation.reconstruct({
        id: QUOTATION_ID,
        quoteRequestId: REQUEST_ID,
        factoryId: FACTORY_ID,
        status: 'DRAFT',
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: 30,
        items: [item],
        details: aDraftDetails(),
      }),
    );

    const detail = await useCase.execute(QUOTATION_ID);

    expect(detail.header.id).toBe(QUOTATION_ID);
    expect(detail.items).toHaveLength(1);
    expect(detail.items[0]).toMatchObject({
      id: 1,
      position: 1,
      part: { id: part.id },
      documents: [{ id: 'file-1' }],
      material: { ref: { name: 'Acero' }, supplier: { legalName: 'Hierros Ferreyra' }, cost: 34800 },
      ownProcesses: [{ id: 1, processType: { name: 'Mecanizado Torno CNC' }, costPerUnit: 1273.5 }],
      outsourcedProcesses: [{ id: 1, supplier: { legalName: 'Cromados San Vicente' } }],
      spareParts: [{ id: 1, supplier: { legalName: 'Rodamientos SA' }, costPerUnit: 2000 }],
      painting: null,
    });
    expect(detail.items[0].pricing.totalPrice).toBe(detail.totals.finalPrice);
    expect(detail.totals.downPaymentAmount).toBe(Math.round(detail.totals.finalPrice * 30) / 100);
  });

  it('informa cuántos otros ítems, de esta u otra cotización, usan la pieza de cada ítem (D-97)', async () => {
    const shared = world.parts.add(FACTORY_ID);
    const alone = world.parts.add(FACTORY_ID);
    const seedWith = (id: number, partIds: number[]) =>
      world.quotations.seed(
        Quotation.reconstruct({
          id,
          quoteRequestId: REQUEST_ID,
          factoryId: FACTORY_ID,
          status: 'DRAFT',
          currency: 'ARS',
          generalDiscountPercentage: null,
          downPaymentPercentage: null,
          items: partIds.map((partId, index) =>
            QuoteItem.create(world.itemProps(partId), world.itemCatalog()).withId(id * 10 + index),
          ),
          details: aDraftDetails({ sequence: id }),
        }),
      );
    seedWith(QUOTATION_ID, [shared.id, alone.id]);
    seedWith(2, [shared.id]);

    const detail = await useCase.execute(QUOTATION_ID);

    expect(detail.items.map((item) => [item.part.id, item.part.otherItemCount])).toEqual([
      [shared.id, 1],
      [alone.id, 0],
    ]);
  });

  it('arma el árbol con la cantidad efectiva y los costos de cada componente', async () => {
    const [root, box, lid] = [1, 2, 3].map(() => world.parts.add(FACTORY_ID).id);
    const material = {
      materialId: 2,
      presentation: 'Barra',
      unit: 'KG' as const,
      supplierId: 9,
      quantity: 1,
      unitPrice: 10,
    };
    const quotation = world.quotation();
    quotation.registerItem(
      world.itemProps(root, {
        type: 'ASSEMBLY',
        quantity: 3,
        material: null,
        components: [
          {
            partId: box,
            type: 'ASSEMBLY',
            description: 'Caja',
            quantityPerAssembly: 2,
            components: [{ partId: lid, description: 'Tapa', quantityPerAssembly: 4, material }],
          },
        ],
      }),
      world.itemCatalog(),
    );
    let id = 61;
    world.quotations.seed(
      Quotation.reconstruct({
        id: QUOTATION_ID,
        quoteRequestId: REQUEST_ID,
        factoryId: FACTORY_ID,
        status: 'DRAFT',
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: null,
        items: quotation.getItems().map((item) => item.withIds(() => id++)),
        details: aDraftDetails(),
      }),
    );

    const [item] = (await useCase.execute(QUOTATION_ID)).items;

    const [boxDetail] = item.components;
    expect(item.material).toBeNull();
    expect(boxDetail).toMatchObject({ position: 1, quantityPerAssembly: 2, effectiveQuantity: 6 });
    expect(boxDetail.components[0]).toMatchObject({
      part: { id: lid, otherItemCount: 0 },
      effectiveQuantity: 24,
      material: { ref: { name: 'Acero' } },
      costs: { totalCost: 10 },
    });
  });

  it('completa el encabezado con el encargado, la fábrica y los usuarios de los otros subsistemas', async () => {
    world.quotation();

    const { header } = await useCase.execute(QUOTATION_ID);

    expect(header.request.manager).toEqual({ factoryId: '2', id: '1', firstName: 'Martín', lastName: 'Pérez' });
    expect(header.request.factory).toEqual({ id: '2', legalName: 'OxyCAM', code: 'OXY', paymentTerms: null });
    expect(header.request.assignee).toEqual({ id: 3, firstName: 'Federico', lastName: 'Paz' });
    expect(header.responsible).toEqual({ id: 7, firstName: 'Daniel', lastName: 'Castro' });
    expect(header.request).not.toHaveProperty('managerFactoryId');
  });

  it('devuelve una cotización sin ítems con los totales en cero', async () => {
    world.quotation();

    const detail = await useCase.execute(QUOTATION_ID);

    expect(detail.items).toEqual([]);
    expect(detail.totals.finalPrice).toBe(0);
  });

  it('proyecta el vencimiento en días hábiles solo mientras es borrador', async () => {
    world.quotation();
    expect((await useCase.execute(QUOTATION_ID)).projectedExpiresAt).toBe('2026-12-18');

    world.quotation({ status: 'QUOTED' });
    expect((await useCase.execute(QUOTATION_ID)).projectedExpiresAt).toBeNull();
  });

  describe('orden de compra', () => {
    const DOCUMENT_ID = '0a0e6b2c-6d3f-4b8e-9c1a-1a2b3c4d5e6f';

    /** Una cotización adjudicada: el ítem 1 con su precio pactado y el 2 sin adjudicar. */
    const awardedQuotation = async () => {
      const quotation = world.quotation({ status: 'PARTIALLY_AWARDED', items: 2 });
      const [awarded] = quotation.getItems();
      awarded.award(1500.5);
      await world.purchaseOrders.add({
        quotationId: QUOTATION_ID,
        order: PurchaseOrder.reconstruct({
          type: 'FORMAL',
          number: '4587',
          date: '2026-12-14',
          documentId: DOCUMENT_ID,
          notes: 'Ajuste pactado por teléfono',
        }),
        registeredByUserId: 3,
        registeredAt: new Date('2026-12-14T13:20:00.000Z'),
      });
      return awarded;
    };

    it('sin orden de compra, la cotización y sus ítems no traen nada de la adjudicación', async () => {
      world.quotation({ status: 'QUOTED', items: 1 });

      const detail = await useCase.execute(QUOTATION_ID);

      expect(detail.purchaseOrder).toBeNull();
      expect(detail.items[0]).toMatchObject({
        awarded: null,
        agreedUnitPrice: null,
        agreedTotalPrice: null,
        workOrder: null,
      });
    });

    it('con orden de compra, la describe con su referencia, su documento, quien la registró y el total pactado', async () => {
      const awarded = await awardedQuotation();
      world.purchaseOrderDocuments.confirmed = [purchaseOrderDocument({ quotationId: QUOTATION_ID, id: DOCUMENT_ID })];

      const { purchaseOrder } = await useCase.execute(QUOTATION_ID);

      expect(purchaseOrder).toEqual({
        type: 'FORMAL',
        number: '4587',
        reference: '4587',
        date: '2026-12-14',
        document: expect.objectContaining({ id: DOCUMENT_ID, type: 'PURCHASE_ORDER' }),
        notes: 'Ajuste pactado por teléfono',
        totalAmount: awarded.getAgreedTotalPrice(),
        registeredAt: new Date('2026-12-14T13:20:00.000Z'),
        registeredBy: { id: 3, firstName: 'Federico', lastName: 'Paz' },
      });
    });

    it('una orden informal sin documento se identifica con su referencia interna', async () => {
      world.quotation({ status: 'AWARDED', items: 1 }).getItems()[0].award(100);
      await world.purchaseOrders.add({
        quotationId: QUOTATION_ID,
        order: PurchaseOrder.reconstruct({
          type: 'INFORMAL',
          number: null,
          date: '2026-12-14',
          documentId: null,
          notes: null,
        }),
        registeredByUserId: 3,
        registeredAt: new Date('2026-12-14T13:20:00.000Z'),
      });

      const { purchaseOrder } = await useCase.execute(QUOTATION_ID);

      expect(purchaseOrder).toMatchObject({ number: null, reference: 'OCI-COT-1-1', document: null });
    });

    it('marca cada ítem como adjudicado o no, con su precio pactado y su orden de trabajo', async () => {
      const awarded = await awardedQuotation();
      world.itemWorkOrders.workOrders = [
        {
          quoteItemId: awarded.getId() as number,
          id: 51,
          code: 'OT-0051',
          status: 'PENDING_MATERIAL_PURCHASE',
          delayed: false,
          agreedDeliveryDate: '2026-12-28',
        },
      ];

      const { items } = await useCase.execute(QUOTATION_ID);

      expect(items[0]).toMatchObject({
        awarded: true,
        agreedUnitPrice: 1500.5,
        agreedTotalPrice: awarded.getAgreedTotalPrice(),
        workOrder: {
          id: 51,
          code: 'OT-0051',
          status: 'PENDING_MATERIAL_PURCHASE',
          delayed: false,
          agreedDeliveryDate: '2026-12-28',
        },
      });
      expect(items[0].workOrder).not.toHaveProperty('quoteItemId');
      expect(items[1]).toMatchObject({
        awarded: false,
        agreedUnitPrice: null,
        agreedTotalPrice: null,
        workOrder: null,
      });
    });
  });

  describe('historial', () => {
    it('devuelve los cambios de estado, con el usuario o el sistema que los hizo', async () => {
      world.quotation({ status: 'EXPIRED' });
      world.quotationHistory.records.set(QUOTATION_ID, [
        { at: new Date('2026-12-03T12:00:00.000Z'), from: null, to: 'DRAFT', changedByUserId: 3, reason: null },
        { at: new Date('2026-12-04T15:00:00.000Z'), from: 'DRAFT', to: 'QUOTED', changedByUserId: 3, reason: null },
        {
          at: new Date('2026-12-12T03:05:00.000Z'),
          from: 'QUOTED',
          to: 'EXPIRED',
          changedByUserId: null,
          reason: null,
        },
      ]);

      const { history } = await useCase.execute(QUOTATION_ID);

      expect(history).toEqual([
        {
          at: new Date('2026-12-03T12:00:00.000Z'),
          from: null,
          to: 'DRAFT',
          actor: 'USER',
          user: { id: 3, firstName: 'Federico', lastName: 'Paz' },
          reason: null,
        },
        expect.objectContaining({ from: 'DRAFT', to: 'QUOTED', actor: 'USER' }),
        {
          at: new Date('2026-12-12T03:05:00.000Z'),
          from: 'QUOTED',
          to: 'EXPIRED',
          actor: 'SYSTEM',
          user: null,
          reason: null,
        },
      ]);
    });

    it('sin cambios registrados devuelve una lista vacía', async () => {
      world.quotation();

      expect((await useCase.execute(QUOTATION_ID)).history).toEqual([]);
    });
  });

  it('rechaza una cotización inexistente', async () => {
    await expect(useCase.execute(99)).rejects.toThrow(QuotationNotFound);
  });
});
