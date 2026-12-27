import { QuoteItemNotFound } from '../../../domain/errors/quote-item-not-found.error';
import type { WorkOrderItemPlan } from '../../../domain/ports/work-order-item-reader.port';
import {
  aPlan,
  InMemoryWorkOrderItemReader,
} from '../../../../infrastructure/persistence/in-memory/in-memory-work-order-item.reader';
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
  components: [],
};

describe('GetWorkOrderItemData', () => {
  let items: InMemoryWorkOrderItemReader;
  let documents: FakeItemDocuments;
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
    documents = new FakeItemDocuments();
    useCase = new GetWorkOrderItemData(items, summaries, catalog, documents);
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

  describe('con componentes', () => {
    const turning = { processTypeId: 3, description: 'Torneado', hoursPerUnit: 0.5 };
    const box = {
      description: 'Caja',
      plan: aPlan({
        ownProcesses: [{ ...turning, description: 'Armado de la caja' }],
        documentIds: ['doc-1'],
        components: [
          { description: 'Tapa', plan: aPlan({ material: FULL_PLAN.material, documentIds: ['doc-3', 'doc-1'] }) },
        ],
      }),
    };
    const shaft = { description: 'Eje', plan: aPlan({ ownProcesses: [turning] }) };
    const assembly = {
      ownProcesses: [{ ...turning, description: 'Ensamblaje' }],
      documentIds: ['doc-1'],
      components: [box, shaft],
    };

    it.each(['ASSEMBLY', 'REPAIR'] as const)('cuenta los componentes de todos los niveles en %s', async (itemType) => {
      items.add({ itemId: 1, itemType }, assembly);

      await expect(useCase.execute(1)).resolves.toMatchObject({ itemType, componentCount: 3 });
    });

    it('numera los pasos de corrido: los del ítem y después cada componente seguido de los suyos', async () => {
      items.add({ itemId: 1, itemType: 'ASSEMBLY' }, assembly);

      const { plannedSteps } = await useCase.execute(1);

      expect(plannedSteps.map((step) => [step.position, step.componentPath, step.description])).toEqual([
        [1, [], 'Ensamblaje'],
        [2, ['Caja'], 'Armado de la caja'],
        [3, ['Caja', 'Tapa'], 'Barra redonda'],
        [4, ['Eje'], 'Torneado'],
      ]);
    });

    it('informa un archivo una vez por cada nivel que lo vincula y lo pide una sola vez', async () => {
      items.add({ itemId: 1, itemType: 'ASSEMBLY' }, assembly);
      const describeDocuments = jest.spyOn(documents, 'describe');

      const data = await useCase.execute(1);

      expect(data.documents).toEqual([
        { id: 'doc-1', componentPath: [] },
        { id: 'doc-1', componentPath: ['Caja'] },
        { id: 'doc-3', componentPath: ['Caja', 'Tapa'] },
        { id: 'doc-1', componentPath: ['Caja', 'Tapa'] },
      ]);
      expect(describeDocuments).toHaveBeenCalledWith(['doc-1', 'doc-3']);
    });
  });
});
