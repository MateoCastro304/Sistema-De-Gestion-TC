import { ItemCatalog } from '../ports/catalog-directory.port';
import { QuoteItem, NewItemProps, NewComponentProps } from './quote-item.entity';
import { QuotingValidationError } from '../errors/quoting-validation.error';

describe('QuoteItem', () => {
  const catalog: ItemCatalog = {
    materials: [
      { id: 1, name: 'Acero', quality: '1045', active: true },
      { id: 2, name: 'Acero', quality: '1045', active: true },
    ],
    processTypes: [
      { id: 2, name: 'Torno CNC' },
      { id: 3, name: 'Fresado' },
      { id: 4, name: 'Rectificado' },
    ],
    suppliers: [
      { id: 1, legalName: 'Material 1', kind: 'MATERIAL', active: true },
      { id: 9, legalName: 'Material 9', kind: 'MATERIAL', active: true },
      { id: 10, legalName: 'Proceso 10', kind: 'PROCESS', active: true },
      { id: 6, legalName: 'Pintura 6', kind: 'PAINT', active: true },
      { id: 8, legalName: 'Repuesto 8', kind: 'REPLACEMENT', active: true },
    ],
  };
  const material = {
    materialId: 2,
    presentation: 'Barra redonda Ø 2"',
    unit: 'KG' as const,
    supplierId: 9,
    quantity: 12,
    unitPrice: 2900,
  };

  const aProps = (overrides: Partial<NewItemProps> = {}): NewItemProps => ({
    partId: 1,
    description: 'Eje de transmisión',
    quantity: 5,
    deliveryDays: 15,
    material,
    ...overrides,
  });

  /** El ítem del escenario 24 del contrato: 5 unidades, material y galvanizado de lote, torneado por unidad. */
  const aTurnedItem = () =>
    QuoteItem.create(
      aProps({
        material: { ...material, quantity: 1, unitPrice: 10000 },
        ownProcesses: [{ processTypeId: 2, description: 'Torneado', hoursPerUnit: 0.5, hourlyRate: 20000 }],
        outsourcedProcesses: [{ name: 'Galvanizado', description: 'En caliente', supplierId: 10, totalCost: 5000 }],
      }),
      catalog,
    );

  describe('create()', () => {
    it('registra un ítem solo con material, sin partidas opcionales', () => {
      const item = QuoteItem.create(aProps(), catalog);

      expect(item.getId()).toBeNull();
      expect(item.getOwnProcesses()).toEqual([]);
      expect(item.getOutsourcedProcesses()).toEqual([]);
      expect(item.getPainting()).toBeNull();
      expect(item.getSpareParts()).toEqual([]);
      expect(item.getDocumentIds()).toEqual([]);
      expect(item.price(null)).toMatchObject({ batchCost: 34800, unitCost: 0, totalCost: 34800 });
    });

    it('numera las partidas desde 1 dentro del ítem', () => {
      const item = QuoteItem.create(
        aProps({
          ownProcesses: [
            { processTypeId: 2, description: 'Torneado', hoursPerUnit: 1, hourlyRate: 100 },
            { processTypeId: 3, description: 'Fresado', hoursPerUnit: 1, hourlyRate: 100 },
          ],
          spareParts: [{ description: 'Rodamiento', supplierId: 8, quantityPerUnit: 1, unitPrice: 10 }],
        }),
        catalog,
      );

      expect(item.getOwnProcesses().map((process) => process.id)).toEqual([1, 2]);
      expect(item.getSpareParts().map((part) => part.id)).toEqual([1]);
      expect(item.getLastOwnProcessId()).toBe(2);
    });

    it('exige el material', () => {
      expect(() => QuoteItem.create(aProps({ material: undefined }), catalog)).toThrow(
        expect.objectContaining({ field: 'material' }),
      );
    });

    it.each([
      ['quantity', { quantity: 0 }],
      ['quantity', { quantity: 1.5 }],
      ['quantity', { quantity: 1_000_001 }],
      ['quantity', { quantity: undefined }],
      ['deliveryDays', { deliveryDays: 366 }],
      ['deliveryDays', { deliveryDays: undefined }],
      ['description', { description: '  ' }],
      ['material.unit', { material: { ...material, unit: undefined } }],
      ['material.quantity', { material: { ...material, quantity: 0 } }],
      ['material.unitPrice', { material: { ...material, unitPrice: 10.123 } }],
    ])('rechaza %s inválido', (field, overrides) => {
      expect(() => QuoteItem.create(aProps(overrides as Partial<NewItemProps>), catalog)).toThrow(
        expect.objectContaining({ field }),
      );
    });

    it('indica la ruta de la partida con el dato faltante', () => {
      expect(() =>
        QuoteItem.create(aProps({ ownProcesses: [{ processTypeId: 2, description: 'x', hoursPerUnit: 1 }] }), catalog),
      ).toThrow(expect.objectContaining({ field: 'ownProcesses[0].hourlyRate' }));
    });
  });

  describe('price()', () => {
    it('suma el lote una vez y los costos por unidad por la cantidad', () => {
      expect(aTurnedItem().price(null)).toMatchObject({
        batchCost: 15000,
        unitCost: 10000,
        totalCost: 65000,
        unitPrice: 13000,
        totalPrice: 65000,
      });
    });

    it('calcula pintura y repuestos', () => {
      const item = QuoteItem.create(
        aProps({
          material: { ...material, quantity: 1, unitPrice: 1 },
          painting: {
            paintType: 'Epoxi',
            supplierId: 6,
            liters: 2,
            pricePerLiter: 8000,
            hoursPerUnit: 0.5,
            hourlyRate: 1000,
          },
          spareParts: [{ description: 'Rodamiento', supplierId: 8, quantityPerUnit: 2, unitPrice: 1000 }],
        }),
        catalog,
      );

      expect(item.price(null)).toMatchObject({ batchCost: 16001, unitCost: 2500, totalCost: 28501 });
    });

    it('calcula el ejemplo completo del contrato', () => {
      const item = QuoteItem.create(
        aProps({
          ownProcesses: [{ processTypeId: 2, description: 'Torneado', hoursPerUnit: 0.5, hourlyRate: 2547 }],
          outsourcedProcesses: [
            { name: 'Tratamiento térmico', description: 'Templado', supplierId: 10, totalCost: 15000 },
          ],
          painting: {
            paintType: 'Epoxi',
            supplierId: 6,
            liters: 2,
            pricePerLiter: 8000,
            hoursPerUnit: 0.5,
            hourlyRate: 1000,
          },
          spareParts: [{ description: 'Rodamiento', supplierId: 8, quantityPerUnit: 2, unitPrice: 1000 }],
        }),
        catalog,
      );

      expect(item.price(null)).toMatchObject({
        batchCost: 65800,
        unitCost: 3773.5,
        totalCost: 84667.5,
        unitPrice: 16933.5,
      });
    });

    it('redondea el precio unitario y absorbe los centavos en el total', () => {
      const item = QuoteItem.create(
        aProps({ quantity: 3, material: { ...material, quantity: 1, unitPrice: 100000 } }),
        catalog,
      );

      expect(item.price(null)).toMatchObject({ totalCost: 100000, unitPrice: 33333.33, totalPrice: 99999.99 });
    });

    it('aplica el descuento general y informa lo que resta', () => {
      const item = QuoteItem.create(
        aProps({ quantity: 1, material: { ...material, quantity: 1, unitPrice: 100000 } }),
        catalog,
      );

      expect(item.price(3)).toMatchObject({
        grossTotalPrice: 100000,
        generalDiscountAmount: 3000,
        itemDiscountAmount: 0,
        totalPrice: 97000,
      });
    });
  });

  describe('modify()', () => {
    it('recalcula por unidad con la cantidad nueva y deja el lote como está', () => {
      const item = aTurnedItem();

      item.modify({ quantity: 10 }, catalog);

      expect(item.price(null)).toMatchObject({ batchCost: 15000, unitCost: 10000, totalCost: 115000 });
    });

    it('modifica, elimina y agrega partidas sin reutilizar números', () => {
      const item = QuoteItem.create(
        aProps({
          ownProcesses: [
            { processTypeId: 2, description: 'Torneado', hoursPerUnit: 1, hourlyRate: 100 },
            { processTypeId: 3, description: 'Fresado', hoursPerUnit: 1, hourlyRate: 100 },
          ],
        }),
        catalog,
      );

      item.modify(
        {
          ownProcesses: [
            { id: 1, processTypeId: 2, description: 'Torneado fino', hoursPerUnit: 2, hourlyRate: 100 },
            { processTypeId: 4, description: 'Rectificado', hoursPerUnit: 1, hourlyRate: 100 },
          ],
        },
        catalog,
      );

      expect(item.getOwnProcesses().map((process) => [process.id, process.description])).toEqual([
        [1, 'Torneado fino'],
        [3, 'Rectificado'],
      ]);
      expect(item.getLastOwnProcessId()).toBe(3);
    });

    it('no cambia las partidas cuando la lista no llega', () => {
      const item = aTurnedItem();

      item.modify({ description: 'Otra descripción' }, catalog);

      expect(item.getOwnProcesses()).toHaveLength(1);
      expect(item.getOutsourcedProcesses()).toHaveLength(1);
    });

    it.each([
      [
        'ownProcesses',
        'un proceso propio',
        { ownProcesses: [{ id: 9, processTypeId: 2, description: 'x', hoursPerUnit: 1, hourlyRate: 1 }] },
      ],
      [
        'outsourcedProcesses',
        'un proceso tercerizado',
        { outsourcedProcesses: [{ id: 9, name: 'x', description: 'x', supplierId: 1, totalCost: 1 }] },
      ],
      [
        'spareParts',
        'un repuesto',
        { spareParts: [{ id: 9, description: 'x', supplierId: 1, quantityPerUnit: 1, unitPrice: 1 }] },
      ],
    ])('rechaza un número de %s que no es del ítem', (path, noun, changes) => {
      expect(() => aTurnedItem().modify(changes, catalog)).toThrow(
        expect.objectContaining({ field: `${path}[0].id`, message: `El ítem no tiene ${noun} con ese número.` }),
      );
    });

    it('modifica solo los campos del material que llegan', () => {
      const item = aTurnedItem();

      item.modify({ material: { unitPrice: 20000 } }, catalog);

      expect(item.getMaterial()).toEqual({ ...item.getMaterial(), materialId: 2, quantity: 1, unitPrice: 20000 });
    });

    it('quita la pintura con null y la reemplaza completa con un objeto', () => {
      const item = QuoteItem.create(
        aProps({
          painting: {
            paintType: 'Epoxi',
            supplierId: 6,
            liters: 2,
            pricePerLiter: 8000,
            hoursPerUnit: 0.5,
            hourlyRate: 1000,
          },
        }),
        catalog,
      );

      item.modify({ painting: null }, catalog);
      expect(item.getPainting()).toBeNull();

      item.modify(
        {
          painting: {
            paintType: 'Poliuretano',
            supplierId: 6,
            liters: 1,
            pricePerLiter: 9000,
            hoursPerUnit: 1,
            hourlyRate: 1000,
          },
        },
        catalog,
      );
      expect(item.getPainting()?.paintType).toBe('Poliuretano');
    });

    const paint = {
      paintType: 'Epoxi',
      supplierId: 6,
      liters: 2,
      pricePerLiter: 8000,
      hoursPerUnit: 0.5,
      hourlyRate: 1000,
    };

    it('cambia solo los campos de la pintura que llegan', () => {
      const item = QuoteItem.create(aProps({ painting: paint }), catalog);

      item.modify({ painting: { paintType: 'Poliuretano' } }, catalog);

      expect(item.getPainting()).toEqual({ ...paint, paintType: 'Poliuretano' });
    });

    it('rechaza una pintura incompleta si no había pintura, con todos los campos que faltan', () => {
      const item = QuoteItem.create(aProps(), catalog);

      expect(() => item.modify({ quantity: 9, painting: { paintType: 'Poliuretano' } }, catalog)).toThrow(
        expect.objectContaining({
          field: 'painting.supplierId',
          details: ['supplierId', 'liters', 'pricePerLiter', 'hoursPerUnit', 'hourlyRate'].map((name) =>
            expect.objectContaining({ field: `painting.${name}` }),
          ),
        }),
      );
      expect(item.getPainting()).toBeNull();
      expect(item.getQuantity()).toBe(5);
    });

    it('reemplaza la lista completa de archivos', () => {
      const item = QuoteItem.create(aProps({ documentIds: ['a', 'b'] }), catalog);

      item.modify({ documentIds: ['b', 'c'] }, catalog);

      expect(item.getDocumentIds()).toEqual(['b', 'c']);
    });

    it('no aplica nada si un cambio es inválido', () => {
      const item = aTurnedItem();

      expect(() => item.modify({ description: 'Nueva', quantity: 0 }, catalog)).toThrow(QuotingValidationError);
      expect(item.getDescription()).toBe('Eje de transmisión');
      expect(item.getQuantity()).toBe(5);
    });
  });

  describe('conjuntos y reparaciones', () => {
    const shaftMaterial = { ...material, quantity: 12, unitPrice: 1000 };
    const housingMaterial = { ...material, quantity: 30, unitPrice: 300 };
    const lathe = { processTypeId: 2, description: 'Torneado', hoursPerUnit: 0.5, hourlyRate: 2000 };
    const milling = { processTypeId: 3, description: 'Fresado', hoursPerUnit: 1, hourlyRate: 2000 };
    const assembling = { processTypeId: 4, description: 'Armado', hoursPerUnit: 1, hourlyRate: 2000 };

    const aComponent = (overrides: Partial<NewComponentProps> = {}): NewComponentProps => ({
      partId: 2,
      description: 'Eje',
      quantityPerAssembly: 2,
      material: shaftMaterial,
      ...overrides,
    });
    const aSubassembly = (components: NewComponentProps[]): NewComponentProps =>
      aComponent({ type: 'ASSEMBLY', description: 'Caja', quantityPerAssembly: 1, material: null, components });

    /** El reductor del escenario 5: 3 unidades, armado propio, Eje y Carcasa. */
    const aReducerProps = (overrides: Partial<NewItemProps> = {}): NewItemProps =>
      aProps({
        type: 'ASSEMBLY',
        quantity: 3,
        deliveryDays: 20,
        material: null,
        ownProcesses: [assembling],
        components: [
          aComponent({ ownProcesses: [lathe] }),
          aComponent({
            partId: 3,
            description: 'Carcasa',
            quantityPerAssembly: 1,
            material: housingMaterial,
            ownProcesses: [milling],
          }),
        ],
        ...overrides,
      });

    /** El reductor ya guardado: conjunto 61, Eje 62 y Carcasa 63. */
    const aSavedReducer = (overrides: Partial<NewItemProps> = {}) => {
      let id = 61;
      return QuoteItem.create(aReducerProps(overrides), catalog).withIds(() => id++);
    };

    it('calcula el costo de cada componente con su cantidad efectiva y lo suma al conjunto', () => {
      const item = QuoteItem.create(aReducerProps(), catalog);
      const [shaft, housing] = item.getComponents();

      expect(shaft.effectiveQuantity(3)).toBe(6);
      expect(shaft.costs(6)).toMatchObject({ batchCost: 12000, unitCost: 1000, ownCost: 18000, totalCost: 18000 });
      expect(housing.costs(3)).toMatchObject({ batchCost: 9000, unitCost: 2000, ownCost: 15000, totalCost: 15000 });
      expect(item.price(null)).toMatchObject({
        batchCost: 0,
        unitCost: 2000,
        ownCost: 6000,
        componentsCost: 33000,
        totalCost: 39000,
        unitPrice: 13000,
        totalPrice: 39000,
      });
    });

    it('multiplica la cantidad efectiva en cada nivel', () => {
      const item = QuoteItem.create(
        aReducerProps({
          ownProcesses: [],
          components: [aSubassembly([aComponent({ quantityPerAssembly: 4, ownProcesses: [lathe] })])],
        }),
        catalog,
      );
      const [box] = item.getComponents();
      const [lid] = box.getComponents();

      expect(box.effectiveQuantity(3)).toBe(3);
      expect(lid.effectiveQuantity(3)).toBe(12);
      expect(item.price(null).totalCost).toBe(24000);
    });

    it('suma los costos de cuatro niveles', () => {
      const leaf = aComponent({ quantityPerAssembly: 1 });
      const item = QuoteItem.create(
        aReducerProps({ ownProcesses: [], components: [aSubassembly([aSubassembly([aSubassembly([leaf])])])] }),
        catalog,
      );

      expect(item.tree()).toHaveLength(5);
      expect(item.price(null).totalCost).toBe(12000);
    });

    it('acepta una reparación sin material', () => {
      const item = QuoteItem.create(aReducerProps({ type: 'REPAIR' }), catalog);

      expect(item.getMaterial()).toBeNull();
      expect(item.getType()).toBe('REPAIR');
    });

    describe('hasMaterial()', () => {
      /** Un componente sin material: un conjunto con costo propio. */
      const withoutMaterial = (components: QuoteItem[] = []) =>
        aSavedNode({ type: 'ASSEMBLY', material: null, components });
      const aSavedNode = (overrides: Partial<Parameters<typeof QuoteItem.reconstruct>[0]> = {}) =>
        QuoteItem.reconstruct({
          id: 1,
          partId: 1,
          description: 'Pieza',
          quantity: 1,
          deliveryDays: null,
          documentIds: [],
          material: shaftMaterial,
          ownProcesses: [],
          outsourcedProcesses: [],
          painting: null,
          spareParts: [],
          discount: null,
          lastOwnProcessId: 0,
          lastOutsourcedProcessId: 0,
          lastSparePartId: 0,
          ...overrides,
        });

      it.each([
        ['el material propio', aSavedNode(), true],
        ['el material de un componente', withoutMaterial([withoutMaterial(), aSavedNode()]), true],
        ['el material de un subcomponente', withoutMaterial([withoutMaterial([aSavedNode()])]), true],
        ['ningún material en el árbol', withoutMaterial([withoutMaterial()]), false],
      ])('con %s', (_, item, expected) => {
        expect(item.hasMaterial()).toBe(expected);
      });
    });

    it('admite partidas propias en el conjunto, numeradas desde 1', () => {
      const item = QuoteItem.create(
        aReducerProps({
          material,
          spareParts: [{ description: 'Bulón', supplierId: 8, quantityPerUnit: 4, unitPrice: 10 }],
        }),
        catalog,
      );

      expect(item.getOwnProcesses().map((process) => process.id)).toEqual([1]);
      expect(item.getSpareParts().map((part) => part.id)).toEqual([1]);
      expect(
        item
          .getComponents()[0]
          .getOwnProcesses()
          .map((process) => process.id),
      ).toEqual([1]);
    });

    it('acepta un conjunto sin partidas propias: los componentes cuentan como costo', () => {
      const item = QuoteItem.create(aReducerProps({ ownProcesses: [] }), catalog);

      expect(item.price(null)).toMatchObject({ ownCost: 0, totalCost: 33000 });
    });

    it.each([
      ['un conjunto sin componentes', { components: [] }],
      ['un conjunto sin el campo components', { components: undefined }],
      ['una reparación sin componentes', { type: 'REPAIR' as const, components: [] }],
      ['un subconjunto vacío', { components: [aSubassembly([])] }],
    ])('rechaza %s', (_label, overrides) => {
      expect(() => QuoteItem.create(aReducerProps(overrides), catalog)).toThrow(
        expect.objectContaining({ code: 'ASSEMBLY_WITHOUT_COMPONENTS' }),
      );
    });

    it('rechaza components en una pieza individual', () => {
      expect(() => QuoteItem.create(aProps({ components: [aComponent()] }), catalog)).toThrow(
        expect.objectContaining({ field: 'components' }),
      );
    });

    it('rechaza un componente sin costo, aunque el conjunto tenga', () => {
      const free = aComponent({ material: { ...material, quantity: 0.01, unitPrice: 0.01 } });

      expect(() => QuoteItem.create(aReducerProps({ components: [free] }), catalog)).toThrow(
        expect.objectContaining({ code: 'ITEM_WITHOUT_COST' }),
      );
    });

    it('rechaza una pieza individual sin costo', () => {
      expect(() =>
        QuoteItem.create(aProps({ material: { ...material, quantity: 0.01, unitPrice: 0.01 } }), catalog),
      ).toThrow(expect.objectContaining({ code: 'ITEM_WITHOUT_COST' }));
    });

    it('informa primero que falta un componente y después que falta un costo', () => {
      const free = aComponent({ material: { ...material, quantity: 0.01, unitPrice: 0.01 } });

      expect(() => QuoteItem.create(aReducerProps({ components: [free, aSubassembly([])] }), catalog)).toThrow(
        expect.objectContaining({ code: 'ASSEMBLY_WITHOUT_COMPONENTS' }),
      );
    });

    it('indica la ruta completa del dato inválido de un subcomponente', () => {
      const invalid = aComponent({ material: { ...material, unitPrice: 0 } });

      expect(() =>
        QuoteItem.create(aReducerProps({ components: [aComponent(), aSubassembly([invalid])] }), catalog),
      ).toThrow(expect.objectContaining({ field: 'components[1].components[0].material.unitPrice' }));
    });

    it('indica la ruta del proveedor de otro tipo de un componente', () => {
      const invalid = aComponent({
        spareParts: [{ description: 'Buje', supplierId: 10, quantityPerUnit: 1, unitPrice: 1 }],
      });

      expect(() => QuoteItem.create(aReducerProps({ components: [invalid] }), catalog)).toThrow(
        expect.objectContaining({ field: 'components[0].spareParts[0].supplierId' }),
      );
    });

    it('junta los registros del catálogo que usa todo el árbol', () => {
      const references = QuoteItem.referencesOf(aReducerProps());

      expect(references).toEqual({ materialIds: [2], processTypeIds: [4, 2, 3], supplierIds: [9] });
    });

    it('al cambiar la cantidad recalcula todo el árbol sin tocar los costos de lote', () => {
      const item = aSavedReducer();

      item.modify({ quantity: 5 }, catalog);
      const [shaft, housing] = item.getComponents();

      expect(shaft.costs(shaft.effectiveQuantity(5))).toMatchObject({ batchCost: 12000, totalCost: 22000 });
      expect(housing.costs(housing.effectiveQuantity(5))).toMatchObject({ batchCost: 9000, totalCost: 19000 });
      expect(item.price(null)).toMatchObject({ ownCost: 10000, totalCost: 51000 });
    });

    it('al cambiar la cantidad por conjunto recalcula ese componente y deja el resto como estaba', () => {
      const item = aSavedReducer();
      const [shaftBefore, housingBefore] = item.getComponents();

      item.modify({ components: [{ id: 62, quantityPerAssembly: 3 }, { id: 63 }] }, catalog);
      const [shaft, housing] = item.getComponents();

      expect(shaft.effectiveQuantity(3)).toBe(9);
      expect(shaft.costs(9)).toMatchObject({ batchCost: 12000, totalCost: 21000 });
      expect(shaft.getOwnProcesses()).toEqual(shaftBefore.getOwnProcesses());
      expect(housing.getQuantity()).toBe(housingBefore.getQuantity());
      expect(item.price(null).totalCost).toBe(42000);
    });

    it('al cambiar la cantidad por conjunto recalcula también sus subcomponentes', () => {
      const item = aSavedReducer({ components: [aSubassembly([aComponent()])] });

      item.modify({ components: [{ id: 62, quantityPerAssembly: 3 }] }, catalog);
      const [box] = item.getComponents();
      const [lid] = box.getComponents();

      expect(box.effectiveQuantity(3)).toBe(9);
      expect(lid.effectiveQuantity(9)).toBe(18);
      expect(box.costs(9).componentsCost).toBe(lid.costs(18).totalCost);
    });

    it('elimina el componente que no figura en la lista, con sus subcomponentes', () => {
      const item = aSavedReducer({ components: [aComponent(), aSubassembly([aComponent()])] });

      item.modify({ components: [{ id: 62 }] }, catalog);

      expect(item.tree().map((node) => node.getId())).toEqual([61, 62]);
    });

    it('agrega un componente sin id, con la forma del alta', () => {
      const item = aSavedReducer();

      item.modify({ components: [{ id: 62 }, { id: 63 }, aComponent({ partId: 4, quantityPerAssembly: 4 })] }, catalog);
      const added = item.getComponents()[2];

      expect(added.getId()).toBeNull();
      expect(added.effectiveQuantity(3)).toBe(12);
    });

    it('en un componente existente, las partidas que llegan son la lista completa', () => {
      const item = aSavedReducer();

      item.modify({ components: [{ id: 62, ownProcesses: [milling] }, { id: 63 }] }, catalog);
      const [shaft] = item.getComponents();

      expect(shaft.getOwnProcesses()).toEqual([expect.objectContaining({ id: 2, processTypeId: 3 })]);
      expect(shaft.getMaterial()).toMatchObject({ quantity: 12 });
    });

    it.each([
      ['un id que no es de un componente', { components: [{ id: 999 }] }, 'components[0].id'],
      ['un id de otro nivel', { components: [{ id: 62 }, { id: 63 }] }, 'components[1].id'],
      ['un id repetido', { components: [{ id: 62 }, { id: 62 }] }, 'components[1].id'],
    ])('rechaza %s', (_label, changes, field) => {
      // 61 conjunto, 62 caja, 63 su subcomponente.
      const item = aSavedReducer({ components: [aSubassembly([aComponent()])] });

      expect(() => item.modify(changes, catalog)).toThrow(expect.objectContaining({ field }));
    });

    it('rechaza components al modificar una pieza individual', () => {
      const item = QuoteItem.create(aProps(), catalog).withId(1);

      expect(() => item.modify({ components: [] }, catalog)).toThrow(expect.objectContaining({ field: 'components' }));
    });

    it.each([
      ['vaciar la lista de componentes', { components: [] }],
      ['dejar un subconjunto sin componentes', { components: [{ id: 62, components: [] }] }],
    ])('rechaza %s', (_label, changes) => {
      const item = aSavedReducer({ components: [aSubassembly([aComponent()])] });

      expect(() => item.modify(changes, catalog)).toThrow(
        expect.objectContaining({ code: 'ASSEMBLY_WITHOUT_COMPONENTS' }),
      );
      expect(item.tree()).toHaveLength(3);
    });

    it('al modificar no deja un componente sin costo', () => {
      const item = aSavedReducer();

      expect(() =>
        item.modify(
          { components: [{ id: 62, material: { quantity: 0.01, unitPrice: 0.01 }, ownProcesses: [] }, { id: 63 }] },
          catalog,
        ),
      ).toThrow(expect.objectContaining({ code: 'ITEM_WITHOUT_COST' }));
    });

    it('no aplica nada si un componente es inválido', () => {
      const item = aSavedReducer();

      expect(() =>
        item.modify(
          {
            quantity: 9,
            components: [
              { id: 62, quantityPerAssembly: 5 },
              { id: 63, quantityPerAssembly: 0 },
            ],
          },
          catalog,
        ),
      ).toThrow(expect.objectContaining({ field: 'components[1].quantityPerAssembly' }));
      expect(item.getQuantity()).toBe(3);
      expect(item.getComponents()[0].getQuantity()).toBe(2);
    });

    it('quita el material de un conjunto y de un componente conjunto con null', () => {
      const item = aSavedReducer({
        material,
        components: [{ ...aSubassembly([aComponent()]), material }],
      });

      item.modify({ material: null, components: [{ id: 62, material: null }] }, catalog);

      expect(item.getMaterial()).toBeNull();
      expect(item.getComponents()[0].getMaterial()).toBeNull();
    });

    it('no quita el material de un componente que es una pieza individual', () => {
      const item = aSavedReducer();

      expect(() => item.modify({ components: [{ id: 62, material: null }, { id: 63 }] }, catalog)).toThrow(
        expect.objectContaining({ field: 'components[0].material' }),
      );
    });

    it('pide la pintura completa en un componente que no tenía', () => {
      const item = aSavedReducer();

      expect(() => item.modify({ components: [{ id: 62, painting: { liters: 1 } }, { id: 63 }] }, catalog)).toThrow(
        expect.objectContaining({ field: 'components[0].painting.paintType' }),
      );
    });
  });

  describe('proveedores', () => {
    it.each([
      ['material.supplierId', { material: { ...material, supplierId: 10 } }, 'Material'],
      [
        'outsourcedProcesses[0].supplierId',
        { outsourcedProcesses: [{ name: 'x', description: 'x', supplierId: 9, totalCost: 1 }] },
        'Proceso',
      ],
      [
        'painting.supplierId',
        { painting: { paintType: 'x', supplierId: 9, liters: 1, pricePerLiter: 1, hoursPerUnit: 1, hourlyRate: 1 } },
        'Pintura',
      ],
      [
        'spareParts[0].supplierId',
        { spareParts: [{ description: 'x', supplierId: 10, quantityPerUnit: 1, unitPrice: 1 }] },
        'Repuesto',
      ],
    ])('rechaza en %s un proveedor de otro tipo', (field, overrides, label) => {
      expect(() => QuoteItem.create(aProps(overrides as Partial<NewItemProps>), catalog)).toThrow(
        expect.objectContaining({ field, message: `El proveedor no es de tipo ${label}.` }),
      );
    });

    it('rechaza un proveedor dado de baja', () => {
      const inactive: ItemCatalog = {
        ...catalog,
        suppliers: catalog.suppliers.map((supplier) => (supplier.id === 9 ? { ...supplier, active: false } : supplier)),
      };

      expect(() => QuoteItem.create(aProps(), inactive)).toThrow(
        expect.objectContaining({ field: 'material.supplierId' }),
      );
    });

    it('rechaza un material dado de baja, sobre materialId', () => {
      const inactive: ItemCatalog = {
        ...catalog,
        materials: catalog.materials.map((ref) => (ref.id === 2 ? { ...ref, active: false } : ref)),
      };

      expect(() => QuoteItem.create(aProps(), inactive)).toThrow(
        expect.objectContaining({ field: 'material.materialId' }),
      );
    });

    it('distingue el proveedor dado de baja del de tipo incorrecto, sin fijar el texto del mensaje', () => {
      const inactive: ItemCatalog = {
        ...catalog,
        suppliers: catalog.suppliers.map((supplier) => (supplier.id === 8 ? { ...supplier, active: false } : supplier)),
      };
      const spareParts = [{ description: 'Rulemán', supplierId: 8, quantityPerUnit: 1, unitPrice: 10 }];

      expect(() => QuoteItem.create(aProps({ spareParts }), inactive)).toThrow(
        expect.objectContaining({
          field: 'spareParts[0].supplierId',
          message: expect.not.stringContaining('no es de tipo'),
        }),
      );
    });

    describe('al modificar el material con el material dado de baja', () => {
      const inactiveMaterials: ItemCatalog = {
        ...catalog,
        materials: catalog.materials.map((ref) => ({ ...ref, active: false })),
      };

      it('rechaza cambiar a otro materialId dado de baja', () => {
        const item = QuoteItem.create(aProps(), catalog);

        expect(() => item.modify({ material: { materialId: 1 } }, inactiveMaterials)).toThrow(
          expect.objectContaining({ field: 'material.materialId' }),
        );
      });

      it('permite conservar el mismo materialId dado de baja y aplica el cambio del otro campo', () => {
        const item = QuoteItem.create(aProps(), catalog);

        item.modify({ material: { materialId: 2, unitPrice: 1 } }, inactiveMaterials);

        expect(item.getMaterial()).toMatchObject({ materialId: 2, unitPrice: 1 });
      });

      it('no agrega validación del material si el cambio no lo incluye', () => {
        const item = QuoteItem.create(aProps(), catalog);

        expect(() => item.modify({ description: 'Otra descripción' }, inactiveMaterials)).not.toThrow();
        expect(() => item.modify({ material: { unitPrice: 1 } }, inactiveMaterials)).not.toThrow();
      });
    });

    it('al modificar solo revisa los proveedores que llegan', () => {
      const item = QuoteItem.create(aProps(), catalog);
      const withoutSuppliers: ItemCatalog = { ...catalog, suppliers: [] };

      expect(() => item.modify({ material: { unitPrice: 1 } }, withoutSuppliers)).not.toThrow();
      expect(() => item.modify({ material: { supplierId: 10 } }, catalog)).toThrow(
        expect.objectContaining({ field: 'material.supplierId' }),
      );
    });

    it('informa los registros del catálogo que usan las partidas', () => {
      expect(
        QuoteItem.referencesOf({
          material,
          ownProcesses: [{ processTypeId: 2 }, { processTypeId: 2 }],
          spareParts: [{ supplierId: 8 }],
        }),
      ).toEqual({ materialIds: [2], processTypeIds: [2], supplierIds: [9, 8] });
    });
  });
});
