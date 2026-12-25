import { ModifyQuoteItem } from './modify-quote-item.use-case';
import { QUOTATION_ID, QuotingWorld, REQUEST_ID } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { DocumentNotFound } from '../../../domain/errors/document-not-found.error';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationNotDraft } from '../../../domain/errors/quotation-not-draft.error';
import { QuoteItemNotFound } from '../../../domain/errors/quote-item-not-found.error';
import { MaterialNotFound } from '../../../domain/errors/material-not-found.error';
import { ProcessTypeNotFound } from '../../../domain/errors/process-type-not-found.error';
import { SupplierNotFound } from '../../../domain/errors/supplier-not-found.error';

describe('ModifyQuoteItem', () => {
  let world: QuotingWorld;
  let useCase: ModifyQuoteItem;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new ModifyQuoteItem(world.quotations, world.catalog, world.documents, world.transactions);
  });

  it('modifica lo que llega, guarda y devuelve el id de la cotización', async () => {
    world.quotation({ items: 2 });

    const result = await useCase.execute({ quotationId: QUOTATION_ID, itemId: 2, changes: { quantity: 10 } });

    expect(result).toEqual({ quotationId: QUOTATION_ID });
    expect((await world.quotations.findById(QUOTATION_ID))!.getItem(2).getQuantity()).toBe(10);
  });

  it('asocia los archivos nuevos a la pieza del ítem', async () => {
    world.quotation({ items: 1 });
    const partId = (await world.quotations.findById(QUOTATION_ID))!.getItem(1).getPartId();

    await useCase.execute({ quotationId: QUOTATION_ID, itemId: 1, changes: { documentIds: ['file-1'] } });

    expect(world.documents.attached).toEqual([{ documentIds: ['file-1'], quoteRequestId: REQUEST_ID, partId }]);
  });

  it('rechaza un archivo inexistente y no cambia el ítem', async () => {
    world.quotation({ items: 1 });
    world.documents.missing.add('file-x');

    await expect(
      useCase.execute({ quotationId: QUOTATION_ID, itemId: 1, changes: { quantity: 9, documentIds: ['file-x'] } }),
    ).rejects.toThrow(DocumentNotFound);

    expect((await world.quotations.findById(QUOTATION_ID))!.getItem(1).getQuantity()).not.toBe(9);
    expect(world.documents.attached).toEqual([]);
  });

  it('rechaza una cotización inexistente', async () => {
    await expect(useCase.execute({ quotationId: 9, itemId: 1, changes: { quantity: 2 } })).rejects.toThrow(
      QuotationNotFound,
    );
  });

  it('rechaza un ítem que no es de la cotización', async () => {
    world.quotation({ items: 1 });

    await expect(useCase.execute({ quotationId: QUOTATION_ID, itemId: 9, changes: { quantity: 2 } })).rejects.toThrow(
      QuoteItemNotFound,
    );
  });

  it('informa el 404 de un archivo inexistente antes que el 409 de una cotización que no es un borrador', async () => {
    world.quotation({ status: 'QUOTED', items: 1 });
    world.documents.missing.add('file-x');

    await expect(
      useCase.execute({ quotationId: QUOTATION_ID, itemId: 1, changes: { documentIds: ['file-x'] } }),
    ).rejects.toThrow(DocumentNotFound);
  });

  it('rechaza una cotización que no es un borrador', async () => {
    world.quotation({ status: 'QUOTED', items: 1 });

    await expect(useCase.execute({ quotationId: QUOTATION_ID, itemId: 1, changes: { quantity: 2 } })).rejects.toThrow(
      QuotationNotDraft,
    );
  });

  it.each([
    ['el material', { material: { materialId: 99 } }, MaterialNotFound],
    [
      'el tipo de proceso',
      { ownProcesses: [{ processTypeId: 99, description: 'x', hoursPerUnit: 1, hourlyRate: 1 }] },
      ProcessTypeNotFound,
    ],
    [
      'el proveedor de la pintura',
      { painting: { paintType: 'x', supplierId: 99, liters: 1, pricePerLiter: 1, hoursPerUnit: 1, hourlyRate: 1 } },
      SupplierNotFound,
    ],
  ])('rechaza %s inexistente y deja el ítem como estaba', async (_label, changes, error) => {
    world.quotation({ items: 1 });

    await expect(useCase.execute({ quotationId: QUOTATION_ID, itemId: 1, changes })).rejects.toThrow(error);
    expect((await world.quotations.findById(QUOTATION_ID))!.getItem(1).getMaterial().materialId).toBe(2);
  });
});
