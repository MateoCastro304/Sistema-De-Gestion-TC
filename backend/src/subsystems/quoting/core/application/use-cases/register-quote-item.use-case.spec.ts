import { RegisterQuoteItem, RegisterQuoteItemInput } from './register-quote-item.use-case';
import { FACTORY_ID, QUOTATION_ID, QuotingWorld, REQUEST_ID } from '../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotFound } from '../../domain/errors/quotation-not-found.error';
import { QuotationNotDraft } from '../../domain/errors/quotation-not-draft.error';
import { MaterialNotFound } from '../../domain/errors/material-not-found.error';
import { ProcessTypeNotFound } from '../../domain/errors/process-type-not-found.error';
import { SupplierNotFound } from '../../domain/errors/supplier-not-found.error';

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
    material: { materialId: 2, presentation: 'Barra redonda', unit: 'KG', supplierId: 9, quantity: 12, unitPrice: 2900 },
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
      { documentIds: ['file-1', 'file-2'], quoteRequestId: REQUEST_ID, partId: item.getPartId() },
    ]);
    expect(item.getDocumentIds()).toEqual(['file-1', 'file-2']);
  });

  it.each([[undefined], [[]]])('registra el ítem sin archivos cuando documentIds es %p', async (documentIds) => {
    world.quotation();

    await useCase.execute(anInput({ documentIds }));

    expect(world.documents.attached).toEqual([]);
    expect((await savedItems())[0].getDocumentIds()).toEqual([]);
  });

  it('permite la misma pieza en dos ítems, cada uno con su cantidad', async () => {
    world.quotation();
    const part = world.parts.add(FACTORY_ID);

    await useCase.execute(anInput({ part: { mode: 'EXISTING', partId: part.id }, quantity: 5 }));
    await useCase.execute(anInput({ part: { mode: 'EXISTING', partId: part.id }, quantity: 8 }));

    expect((await savedItems()).map((item) => [item.getPartId(), item.getQuantity()])).toEqual([
      [part.id, 5],
      [part.id, 8],
    ]);
  });

  it('rechaza una cotización inexistente', async () => {
    await expect(useCase.execute(anInput())).rejects.toThrow(QuotationNotFound);
  });

  it('rechaza una cotización que no es un borrador sin registrar la pieza', async () => {
    world.quotation({ status: 'QUOTED' });

    await expect(useCase.execute(anInput())).rejects.toThrow(QuotationNotDraft);
    expect(world.parts.parts.size).toBe(0);
  });

  it.each([
    ['el material', { material: { materialId: 99, presentation: 'x', unit: 'KG' as const, supplierId: 9, quantity: 1, unitPrice: 1 } }, MaterialNotFound],
    ['el tipo de proceso', { ownProcesses: [{ processTypeId: 99, description: 'x', hoursPerUnit: 1, hourlyRate: 1 }] }, ProcessTypeNotFound],
    ['el proveedor del material', { material: { materialId: 2, presentation: 'x', unit: 'KG' as const, supplierId: 99, quantity: 1, unitPrice: 1 } }, SupplierNotFound],
    ['el proveedor del repuesto', { spareParts: [{ description: 'x', supplierId: 99, quantityPerUnit: 1, unitPrice: 1 }] }, SupplierNotFound],
  ])('rechaza %s inexistente sin registrar nada', async (_label, overrides, error) => {
    world.quotation();

    await expect(useCase.execute(anInput(overrides))).rejects.toThrow(error);
    expect(world.parts.parts.size).toBe(0);
  });

  it('rechaza un proveedor de otro tipo y dice en qué campo', async () => {
    world.quotation();

    await expect(
      useCase.execute(anInput({ spareParts: [{ description: 'Rodamiento', supplierId: 10, quantityPerUnit: 1, unitPrice: 5 }] })),
    ).rejects.toThrow(
      expect.objectContaining({ field: 'spareParts[0].supplierId', message: 'El proveedor no es de tipo Repuesto.' }),
    );
  });
});
