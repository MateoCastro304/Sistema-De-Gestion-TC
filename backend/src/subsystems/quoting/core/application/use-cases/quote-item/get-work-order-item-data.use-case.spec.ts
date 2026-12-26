import { QuoteItemNotFound } from '../../../domain/errors/quote-item-not-found.error';
import { UnsupportedItemType } from '../../../domain/errors/unsupported-item-type.error';
import type { WorkOrderItemPlan } from '../../../domain/ports/work-order-item-reader.port';
import { InMemoryWorkOrderItemReader } from '../../../../infrastructure/persistence/in-memory/in-memory-work-order-item.reader';
import {
  FakeCatalogDirectory,
  FakeItemDocuments,
  FakePartDirectory,
  FakeRequesterDirectory,
} from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { GetWorkOrderItemData } from './get-work-order-item-data.use-case';
import { GetWorkOrderItemSummaries } from './get-work-order-item-summaries.use-case';

const FULL_PLAN: WorkOrderItemPlan = {
  material: { materialId: 1, supplierId: 9, presentation: 'Barra redonda', quantity: 12, unit: 'KG' },
  ownProcesses: [{ processTypeId: 3, description: 'Torneado', hoursPerUnit: 0.5 }],
  outsourcedProcesses: [{ name: 'Cromado', description: 'Cromado duro', supplierId: 10 }],
  painting: { paintType: 'Epoxi', supplierId: 11, hoursPerUnit: 1 },
  spareParts: [{ description: 'Rodamiento 6204', supplierId: 12, quantityPerUnit: 2 }],
  documentIds: ['doc-1', 'doc-2'],
};

describe('GetWorkOrderItemData', () => {
  let items: InMemoryWorkOrderItemReader;
  let useCase: GetWorkOrderItemData;

  beforeEach(() => {
    items = new InMemoryWorkOrderItemReader();
    const parts = new FakePartDirectory();
    parts.add(1);
    const catalog = new FakeCatalogDirectory();
    catalog.materialRefs.push({ id: 1, name: 'Acero', quality: '1045', active: true });
    catalog.processTypeRefs.push({ id: 3, name: 'Torno CNC' });
    for (const id of [9, 10, 11, 12]) {
      catalog.supplierRefs.push({ id, legalName: `Proveedor ${id}`, kind: 'MATERIAL', active: true });
    }
    const summaries = new GetWorkOrderItemSummaries(items, parts, new FakeRequesterDirectory());
    useCase = new GetWorkOrderItemData(items, summaries, catalog, new FakeItemDocuments());
  });

  it('arma el plan cotizado en orden, numerado y sin importes', async () => {
    items.add({ itemId: 1 }, FULL_PLAN);

    const data = await useCase.execute(1);

    const step = { componentPath: [], description: null, hoursPerUnit: null, quantity: null, unit: null };
    expect(data.plannedSteps).toEqual([
      {
        ...step,
        position: 1,
        kind: 'MATERIAL',
        name: 'Acero 1045',
        description: 'Barra redonda',
        quantity: 12,
        unit: 'KG',
        supplier: { id: 9, legalName: 'Proveedor 9' },
      },
      {
        ...step,
        position: 2,
        kind: 'OWN_PROCESS',
        name: 'Torno CNC',
        description: 'Torneado',
        hoursPerUnit: 0.5,
        supplier: null,
      },
      {
        ...step,
        position: 3,
        kind: 'OUTSOURCED_PROCESS',
        name: 'Cromado',
        description: 'Cromado duro',
        supplier: { id: 10, legalName: 'Proveedor 10' },
      },
      {
        ...step,
        position: 4,
        kind: 'PAINTING',
        name: 'Epoxi',
        hoursPerUnit: 1,
        supplier: { id: 11, legalName: 'Proveedor 11' },
      },
      {
        ...step,
        position: 5,
        kind: 'SPARE_PART',
        name: 'Rodamiento 6204',
        description: 'Rodamiento 6204',
        quantity: 2,
        supplier: { id: 12, legalName: 'Proveedor 12' },
      },
    ]);
  });

  it('informa los archivos del ítem con la ruta de componentes vacía', async () => {
    items.add({ itemId: 1 }, FULL_PLAN);

    const data = await useCase.execute(1);

    expect(data.documents).toEqual([
      { id: 'doc-1', componentPath: [] },
      { id: 'doc-2', componentPath: [] },
    ]);
    expect(data).toMatchObject({ itemType: 'SINGLE_PART', componentCount: 0, deliveryDays: 10 });
  });

  it('rechaza un ítem que no existe', async () => {
    await expect(useCase.execute(99)).rejects.toThrow(QuoteItemNotFound);
  });

  it.each(['ASSEMBLY', 'REPAIR'] as const)('todavía no informa el plan de un ítem %s', async (itemType) => {
    items.add({ itemId: 1, itemType });

    await expect(useCase.execute(1)).rejects.toThrow(UnsupportedItemType);
  });
});
