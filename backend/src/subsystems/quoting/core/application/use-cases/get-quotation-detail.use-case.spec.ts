import { GetQuotationDetail } from './get-quotation-detail.use-case';
import { Quotation } from '../../domain/entities/quotation.entity';
import { QuoteItem } from '../../domain/entities/quote-item.entity';
import {
  FACTORY_ID,
  QUOTATION_ID,
  QuotingWorld,
  REQUEST_ID,
} from '../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotFound } from '../../domain/errors/quotation-not-found.error';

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

  it('rechaza una cotización inexistente', async () => {
    await expect(useCase.execute(99)).rejects.toThrow(QuotationNotFound);
  });
});
