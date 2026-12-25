import { RegisterQuoteItem, RegisterQuoteItemInput } from './register-quote-item.use-case';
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
      { documentIds: ['file-1', 'file-2'], quoteRequestId: REQUEST_ID, partId: item.getPartId() },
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
});
