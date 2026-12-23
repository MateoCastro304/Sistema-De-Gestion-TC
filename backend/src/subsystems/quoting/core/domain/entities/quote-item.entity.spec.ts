import { ItemCatalog } from '../ports/catalog-directory.port';
import { QuoteItem, NewItemProps } from './quote-item.entity';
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
    it('registra un ítem solo con material, sin componentes opcionales', () => {
      const item = QuoteItem.create(aProps(), catalog);

      expect(item.getId()).toBeNull();
      expect(item.getOwnProcesses()).toEqual([]);
      expect(item.getOutsourcedProcesses()).toEqual([]);
      expect(item.getPainting()).toBeNull();
      expect(item.getSpareParts()).toEqual([]);
      expect(item.getDocumentIds()).toEqual([]);
      expect(item.price(null)).toMatchObject({ batchCost: 34800, unitCost: 0, totalCost: 34800 });
    });

    it('numera los componentes desde 1 dentro del ítem', () => {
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

    it('indica la ruta del componente con el dato faltante', () => {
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

    it('modifica, elimina y agrega componentes sin reutilizar números', () => {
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

    it('no cambia los componentes cuando la lista no llega', () => {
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

    it.each([
      ['sin pintura previa', false],
      ['con pintura previa', true],
    ])('rechaza una pintura incompleta %s y deja el ítem como estaba', (_label, hasPainting) => {
      const previous = {
        paintType: 'Epoxi',
        supplierId: 6,
        liters: 2,
        pricePerLiter: 8000,
        hoursPerUnit: 0.5,
        hourlyRate: 1000,
      };
      const item = QuoteItem.create(aProps({ painting: hasPainting ? previous : null }), catalog);

      expect(() => item.modify({ quantity: 9, painting: { paintType: 'Poliuretano' } }, catalog)).toThrow(
        expect.objectContaining({ field: 'painting.supplierId' }),
      );
      expect(item.getPainting()).toEqual(hasPainting ? previous : null);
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

    it('informa los registros del catálogo que usan los componentes', () => {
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
