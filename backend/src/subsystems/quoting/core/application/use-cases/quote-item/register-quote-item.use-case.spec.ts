import { NewComponentInput, RegisterQuoteItem, RegisterQuoteItemInput } from './register-quote-item.use-case';
import { DomainError } from '../../../../../../shared/domain/errors/domain.error';
import { QUOTATION_ID, QuotingWorld, REQUEST_ID } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationNotDraft } from '../../../domain/errors/quotation-not-draft.error';
import { DocumentNotFound } from '../../../domain/errors/document-not-found.error';
import { MaterialNotFound } from '../../../domain/errors/material-not-found.error';
import { ProcessTypeNotFound } from '../../../domain/errors/process-type-not-found.error';
import { SupplierNotFound } from '../../../domain/errors/supplier-not-found.error';

describe('RegisterQuoteItem', () => {
  let world: QuotingWorld;
  let useCase: RegisterQuoteItem;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new RegisterQuoteItem(world.quotations, world.catalog, world.parts, world.documents, world.transactions);
  });

  const anInput = (overrides: Partial<RegisterQuoteItemInput> = {}): RegisterQuoteItemInput => ({
    quotationId: QUOTATION_ID,
    userId: 7,
    part: { mode: 'NEW', drawingNumber: 'EDA-PL-1043', revision: null, name: 'Eje de transmisión' },
    description: 'Eje de transmisión Ø 40 × 320 mm',
    quantity: 5,
    deliveryDays: 15,
    material: {
      materialId: 2,
      presentation: 'Barra redonda',
      unit: 'KG',
      supplierId: 9,
      quantity: 12,
      unitPrice: 2900,
    },
    ...overrides,
  });

  const savedItems = async () => (await world.quotations.findById(QUOTATION_ID))!.getItems();

  it('registra la pieza y el ítem en una transacción y devuelve el id de la cotización', async () => {
    world.quotation();

    const result = await useCase.execute(anInput());

    expect(result).toEqual({ quotationId: QUOTATION_ID });
    expect(world.transactions.runs).toBe(1);
    const [item] = await savedItems();
    expect(item.getId()).not.toBeNull();
    expect(item.getQuantity()).toBe(5);
    expect([...world.parts.parts.values()].map((part) => part.drawingNumber)).toEqual(['EDA-PL-1043']);
  });

  it('asocia los archivos a la pieza del ítem, de la solicitud de la cotización', async () => {
    world.quotation();

    await useCase.execute(anInput({ documentIds: ['file-1', 'file-2'] }));

    const [item] = await savedItems();
    expect(world.documents.attached).toEqual([
      {
        documentIds: ['file-1', 'file-2'],
        quoteRequestId: REQUEST_ID,
        partId: item.getPartId(),
        treePartIds: [item.getPartId()],
      },
    ]);
    expect(item.getDocumentIds()).toEqual(['file-1', 'file-2']);
  });

  it('rechaza un archivo inexistente antes de registrar la pieza y no guarda nada', async () => {
    world.quotation();
    world.documents.missing.add('file-x');

    await expect(useCase.execute(anInput({ documentIds: ['file-1', 'file-x'] }))).rejects.toThrow(DocumentNotFound);

    expect(world.parts.parts.size).toBe(0);
    expect(await savedItems()).toEqual([]);
  });

  it.each([[undefined], [[]]])('registra el ítem sin archivos cuando documentIds es %p', async (documentIds) => {
    world.quotation();

    await useCase.execute(anInput({ documentIds }));

    expect(world.documents.attached).toEqual([]);
    expect((await savedItems())[0].getDocumentIds()).toEqual([]);
  });

  it('rechaza una cotización inexistente', async () => {
    await expect(useCase.execute(anInput())).rejects.toThrow(QuotationNotFound);
  });

  it('rechaza una cotización que no es un borrador y no guarda el ítem', async () => {
    world.quotation({ status: 'QUOTED' });

    await expect(useCase.execute(anInput())).rejects.toThrow(QuotationNotDraft);
    expect(await savedItems()).toEqual([]);
  });

  it('informa el 404 del catálogo antes que el 409 de una cotización que no es un borrador', async () => {
    world.quotation({ status: 'QUOTED' });

    await expect(useCase.execute(anInput({ material: { ...anInput().material, materialId: 99 } }))).rejects.toThrow(
      MaterialNotFound,
    );
  });

  it('informa el 409 de un archivo de otra pieza antes que el 400 del contenido', async () => {
    world.quotation();
    const taken = new Error('archivo de otra pieza');
    world.documents.attachError = taken;

    await expect(useCase.execute(anInput({ quantity: 0, documentIds: ['file-1'] }))).rejects.toBe(taken);
  });

  it.each([
    [
      'el material',
      {
        material: { materialId: 99, presentation: 'x', unit: 'KG' as const, supplierId: 9, quantity: 1, unitPrice: 1 },
      },
      MaterialNotFound,
    ],
    [
      'el tipo de proceso',
      { ownProcesses: [{ processTypeId: 99, description: 'x', hoursPerUnit: 1, hourlyRate: 1 }] },
      ProcessTypeNotFound,
    ],
    [
      'el proveedor del material',
      {
        material: { materialId: 2, presentation: 'x', unit: 'KG' as const, supplierId: 99, quantity: 1, unitPrice: 1 },
      },
      SupplierNotFound,
    ],
    [
      'el proveedor del repuesto',
      { spareParts: [{ description: 'x', supplierId: 99, quantityPerUnit: 1, unitPrice: 1 }] },
      SupplierNotFound,
    ],
  ])('rechaza %s inexistente sin registrar nada', async (_label, overrides, error) => {
    world.quotation();

    await expect(useCase.execute(anInput(overrides))).rejects.toThrow(error);
    expect(world.parts.parts.size).toBe(0);
  });

  describe('un conjunto', () => {
    const material = () => anInput().material;
    const lathe = [{ processTypeId: 2, description: 'Torneado', hoursPerUnit: 1, hourlyRate: 100 }];
    const newPart = (drawingNumber: string) => ({ mode: 'NEW' as const, drawingNumber, name: drawingNumber });

    const aComponent = (drawingNumber: string, overrides: Partial<NewComponentInput> = {}): NewComponentInput => ({
      part: newPart(drawingNumber),
      description: drawingNumber,
      quantityPerAssembly: 2,
      material: material(),
      ...overrides,
    });

    const anAssembly = (
      components: NewComponentInput[],
      overrides: Partial<RegisterQuoteItemInput> = {},
    ): RegisterQuoteItemInput =>
      anInput({
        type: 'ASSEMBLY',
        part: newPart('CONJ-1'),
        material: null,
        ownProcesses: lathe,
        components,
        ...overrides,
      });

    const drawings = () => [...world.parts.parts.values()].map((part) => part.drawingNumber);
    const partsOfTree = async () => (await savedItems())[0].tree().map((node) => node.getPartId());

    it('registra la pieza de cada componente y vincula los archivos con las piezas del árbol', async () => {
      world.quotation();

      await useCase.execute(anAssembly([aComponent('EJE', { documentIds: ['file-1'] })], { documentIds: ['file-1'] }));

      const [root, shaft] = await partsOfTree();
      expect(drawings()).toEqual(['CONJ-1', 'EJE']);
      expect(world.documents.attached).toEqual(
        [root, shaft].map((partId) => ({
          documentIds: ['file-1'],
          quoteRequestId: REQUEST_ID,
          partId,
          treePartIds: [root, shaft],
        })),
      );
    });

    it('vincula primero al primer componente el archivo que el principal no usa', async () => {
      world.quotation();

      await useCase.execute(
        anAssembly([aComponent('EJE', { documentIds: ['file-1'] }), aComponent('TAPA', { documentIds: ['file-1'] })]),
      );

      const [, shaft, lid] = await partsOfTree();
      expect(world.documents.attached.map((link) => link.partId)).toEqual([shaft, lid]);
    });

    it('usa una pieza existente que ya figura en otro ítem', async () => {
      world.quotation({ items: 1 });
      const existing = (await savedItems())[0].getPartId();

      await useCase.execute(anAssembly([aComponent('EJE', { part: { mode: 'EXISTING', partId: existing } })]));

      expect((await savedItems())[1].getComponents()[0].getPartId()).toBe(existing);
      expect(drawings()).toEqual(['P-450', 'CONJ-1']);
    });

    it.each([
      ['con plano escrito distinto', newPart('P-210'), newPart('p 210')],
      [
        'sin plano y con el mismo nombre',
        { mode: 'NEW_WITHOUT_DRAWING' as const, name: 'Separador' },
        { mode: 'NEW_WITHOUT_DRAWING' as const, name: ' separador ' },
      ],
    ])('registra una sola vez la misma pieza nueva %s', async (_label, first, second) => {
      world.quotation();

      await useCase.execute(anAssembly([aComponent('a', { part: first }), aComponent('b', { part: second })]));

      const [, a, b] = await partsOfTree();
      expect(a).toBe(b);
      expect(world.parts.parts.size).toBe(2);
    });

    it('registra una sola vez la misma pieza nueva del conjunto y de un componente', async () => {
      world.quotation();

      await useCase.execute(anAssembly([aComponent('CONJ-1')]));

      const [root, component] = await partsOfTree();
      expect(component).toBe(root);
      expect(world.parts.parts.size).toBe(1);
    });

    const foreignPart = () => aComponent('AJENA', { part: { mode: 'EXISTING', partId: 99 } });

    it.each([
      ['el 409 de borrador', 'QUOTED' as const, aComponent('EJE'), 'QUOTATION_NOT_DRAFT'],
      ['el 409 de una pieza nueva', 'DRAFT' as const, aComponent('EJE'), 'PART_ALREADY_EXISTS'],
      [
        'el 404 de una pieza inexistente',
        'DRAFT' as const,
        aComponent('b', { part: { mode: 'EXISTING', partId: 98 } }),
        'PART_NOT_FOUND',
      ],
    ])('informa %s antes que la pieza de otra fábrica de otro componente', async (_label, status, other, code) => {
      world.quotation({ status });
      world.parts.rejections.set('99', new Rejected('VALIDATION_ERROR', 'part.partId'));
      if (code === 'PART_ALREADY_EXISTS') {
        world.parts.rejections.set('EJE', new Rejected(code, 'part.drawingNumber'));
      }
      if (code === 'PART_NOT_FOUND') {
        world.parts.rejections.set('98', new Rejected(code));
      }

      await expect(useCase.execute(anAssembly([foreignPart(), other]))).rejects.toMatchObject({ code });
    });

    it('no guarda nada si un componente es inválido', async () => {
      world.quotation();

      await expect(useCase.execute(anAssembly([aComponent('EJE', { quantityPerAssembly: 0 })]))).rejects.toMatchObject({
        field: 'components[0].quantityPerAssembly',
      });
      expect(await savedItems()).toEqual([]);
    });

    class Rejected extends DomainError {
      constructor(
        readonly code: string,
        readonly field?: string,
      ) {
        super(code);
      }
    }

    it.each([
      ['PART_ALREADY_EXISTS', 'part.drawingNumber'],
      ['PART_DRAWING_EXISTS', 'part.mode'],
      ['VALIDATION_ERROR', 'part.partId'],
    ])('informa %s de la pieza de un componente con su ruta', async (code, field) => {
      world.quotation();
      world.parts.rejections.set('EJE', new Rejected(code, field));

      await expect(useCase.execute(anAssembly([aComponent('EJE')]))).rejects.toMatchObject({
        code,
        field: `components[0].${field}`,
      });
    });

    it('informa la pieza inexistente de un componente antes que el conflicto de otro', async () => {
      world.quotation();
      world.parts.rejections.set('EJE', new Rejected('PART_ALREADY_EXISTS', 'part.drawingNumber'));
      world.parts.rejections.set('99', new Rejected('PART_NOT_FOUND'));

      await expect(
        useCase.execute(anAssembly([aComponent('EJE'), aComponent('b', { part: { mode: 'EXISTING', partId: 99 } })])),
      ).rejects.toMatchObject({ code: 'PART_NOT_FOUND', field: undefined });
    });

    it.each([['FILE_BELONGS_TO_OTHER_PART'], ['VALIDATION_ERROR']])(
      'informa %s de un archivo de un componente con su ruta',
      async (code) => {
        world.quotation();
        world.documents.rejections.set('file-9', new Rejected(code, 'documentIds'));

        await expect(
          useCase.execute(anAssembly([aComponent('EJE', { documentIds: ['file-9'] })])),
        ).rejects.toMatchObject({ code, field: 'components[0].documentIds' });
      },
    );

    it('informa el 409 del archivo de un componente antes que el 400 del archivo de otro', async () => {
      world.quotation();
      world.documents.rejections.set('file-8', new Rejected('VALIDATION_ERROR', 'documentIds'));
      world.documents.rejections.set('file-9', new Rejected('FILE_BELONGS_TO_OTHER_PART', 'documentIds'));

      await expect(
        useCase.execute(
          anAssembly([aComponent('EJE', { documentIds: ['file-8'] }), aComponent('TAPA', { documentIds: ['file-9'] })]),
        ),
      ).rejects.toMatchObject({ code: 'FILE_BELONGS_TO_OTHER_PART', field: 'components[1].documentIds' });
    });

    it.each([
      ['el proveedor', { spareParts: [{ description: 'x', supplierId: 99, quantityPerUnit: 1, unitPrice: 1 }] }],
      [
        'el tipo de proceso',
        { ownProcesses: [{ processTypeId: 99, description: 'x', hoursPerUnit: 1, hourlyRate: 1 }] },
      ],
      ['el archivo', { documentIds: ['file-x'] }],
    ])('rechaza %s inexistente de un componente sin registrar piezas', async (_label, overrides) => {
      world.quotation();
      world.documents.missing.add('file-x');

      await expect(useCase.execute(anAssembly([aComponent('EJE', overrides)]))).rejects.toMatchObject({
        code: expect.stringMatching(/_NOT_FOUND$/),
      });
      expect(world.parts.parts.size).toBe(0);
    });

    const wrongSupplier = { spareParts: [{ description: 'x', supplierId: 10, quantityPerUnit: 1, unitPrice: 1 }] };

    it.each([
      [
        'el 404 del catálogo antes que el 409 de una pieza',
        'DRAFT' as const,
        { material: { ...anInput().material, materialId: 99 } },
        'MATERIAL_NOT_FOUND',
      ],
      ['el 409 de borrador antes que el 400 del proveedor', 'QUOTED' as const, wrongSupplier, 'QUOTATION_NOT_DRAFT'],
      ['el 400 del proveedor antes que la falta de componentes', 'DRAFT' as const, wrongSupplier, 'VALIDATION_ERROR'],
    ])('informa %s', async (_label, status, overrides, code) => {
      world.quotation({ status });
      if (code === 'MATERIAL_NOT_FOUND') {
        world.parts.rejections.set('CONJ-1', new Rejected('PART_ALREADY_EXISTS', 'part.drawingNumber'));
      }

      await expect(useCase.execute(anAssembly([], overrides))).rejects.toMatchObject({ code });
    });
  });
});
