import { ItemChangesInput, ModifyQuoteItem } from './modify-quote-item.use-case';
import { aDraftDetails } from '../../../../infrastructure/persistence/in-memory/quotation-details';
import { DomainError } from '../../../../../../shared/domain/errors/domain.error';
import { Quotation } from '../../../domain/entities/quotation.entity';
import { QuoteItem } from '../../../domain/entities/quote-item.entity';
import { CommercialConditions } from '../../../domain/value-objects/commercial-conditions.vo';
import {
  FACTORY_ID,
  QUOTATION_ID,
  QuotingWorld,
  REQUEST_ID,
  USER_ID,
} from '../../../../infrastructure/persistence/in-memory/quoting-world';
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
    useCase = new ModifyQuoteItem(world.quotations, world.catalog, world.parts, world.documents, world.transactions);
  });

  it('modifica lo que llega, guarda y devuelve el id de la cotización', async () => {
    world.quotation({ items: 2 });

    const result = await useCase.execute({
      userId: USER_ID,
      quotationId: QUOTATION_ID,
      itemId: 2,
      changes: { quantity: 10 },
    });

    expect(result).toEqual({ quotationId: QUOTATION_ID });
    expect((await world.quotations.findById(QUOTATION_ID))!.getItem(2).getQuantity()).toBe(10);
  });

  it('asocia los archivos nuevos a la pieza del ítem', async () => {
    world.quotation({ items: 1 });
    const partId = (await world.quotations.findById(QUOTATION_ID))!.getItem(1).getPartId();

    await useCase.execute({
      userId: USER_ID,
      quotationId: QUOTATION_ID,
      itemId: 1,
      changes: { documentIds: ['file-1'] },
    });

    expect(world.documents.attached).toEqual([
      { documentIds: ['file-1'], quoteRequestId: REQUEST_ID, partId, treePartIds: [partId] },
    ]);
  });

  it('rechaza un archivo inexistente y no cambia el ítem', async () => {
    world.quotation({ items: 1 });
    world.documents.missing.add('file-x');

    await expect(
      useCase.execute({
        userId: USER_ID,
        quotationId: QUOTATION_ID,
        itemId: 1,
        changes: { quantity: 9, documentIds: ['file-x'] },
      }),
    ).rejects.toThrow(DocumentNotFound);

    expect((await world.quotations.findById(QUOTATION_ID))!.getItem(1).getQuantity()).not.toBe(9);
    expect(world.documents.attached).toEqual([]);
  });

  it('rechaza una cotización inexistente', async () => {
    await expect(
      useCase.execute({ userId: USER_ID, quotationId: 9, itemId: 1, changes: { quantity: 2 } }),
    ).rejects.toThrow(QuotationNotFound);
  });

  it('rechaza un ítem que no es de la cotización', async () => {
    world.quotation({ items: 1 });

    await expect(
      useCase.execute({ userId: USER_ID, quotationId: QUOTATION_ID, itemId: 9, changes: { quantity: 2 } }),
    ).rejects.toThrow(QuoteItemNotFound);
  });

  it('informa el 404 de un archivo inexistente antes que el 409 de una cotización que no es un borrador', async () => {
    world.quotation({ status: 'QUOTED', items: 1 });
    world.documents.missing.add('file-x');

    await expect(
      useCase.execute({ userId: USER_ID, quotationId: QUOTATION_ID, itemId: 1, changes: { documentIds: ['file-x'] } }),
    ).rejects.toThrow(DocumentNotFound);
  });

  it('rechaza una cotización que no es un borrador', async () => {
    world.quotation({ status: 'QUOTED', items: 1 });

    await expect(
      useCase.execute({ userId: USER_ID, quotationId: QUOTATION_ID, itemId: 1, changes: { quantity: 2 } }),
    ).rejects.toThrow(QuotationNotDraft);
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

    await expect(useCase.execute({ userId: USER_ID, quotationId: QUOTATION_ID, itemId: 1, changes })).rejects.toThrow(
      error,
    );
    expect((await world.quotations.findById(QUOTATION_ID))!.getItem(1).getMaterial()?.materialId).toBe(2);
  });

  describe('un conjunto', () => {
    const material = {
      materialId: 2,
      presentation: 'Barra',
      unit: 'KG' as const,
      supplierId: 9,
      quantity: 1,
      unitPrice: 10,
    };

    /** Deja guardado el conjunto 61 con el componente 62, que es un conjunto con el 63, y el componente 64. */
    const seedAssembly = () => {
      const [root, box, lid, shaft] = [1, 2, 3, 4].map(() => world.parts.add(FACTORY_ID).id);
      const component = (partId: number) => ({ partId, description: 'x', quantityPerAssembly: 1, material });
      let id = 61;
      const item = QuoteItem.create(
        world.itemProps(root, {
          type: 'ASSEMBLY',
          components: [{ ...component(box), type: 'ASSEMBLY', components: [component(lid)] }, component(shaft)],
        }),
        world.itemCatalog(),
      ).withIds(() => id++);
      world.quotations.seed(
        Quotation.reconstruct({
          id: QUOTATION_ID,
          quoteRequestId: REQUEST_ID,
          factoryId: FACTORY_ID,
          status: 'DRAFT',
          currency: 'ARS',
          generalDiscountPercentage: null,
          downPaymentPercentage: null,
          items: [item],
          details: aDraftDetails(),
        }),
      );
      return { root, box, lid, shaft };
    };

    const modify = (changes: ItemChangesInput) =>
      useCase.execute({ userId: USER_ID, quotationId: QUOTATION_ID, itemId: 61, changes });

    const aNewComponent = (drawingNumber: string, documentIds: string[] = []) => ({
      part: { mode: 'NEW' as const, drawingNumber, name: drawingNumber },
      description: drawingNumber,
      quantityPerAssembly: 1,
      material,
      documentIds,
    });

    it('registra la pieza de un componente nuevo y vincula su archivo con las piezas del árbol resultante', async () => {
      const { root, box, lid, shaft } = seedAssembly();

      await modify({ components: [{ id: 62 }, { id: 64 }, aNewComponent('BUJE', ['file-1'])] });

      const [item] = (await world.quotations.findById(QUOTATION_ID))!.getItems();
      const added = item.getComponents()[2];
      expect(added.getId()).not.toBeNull();
      expect(world.documents.attached).toEqual([
        {
          documentIds: ['file-1'],
          quoteRequestId: REQUEST_ID,
          partId: added.getPartId(),
          treePartIds: [root, box, lid, shaft, added.getPartId()],
        },
      ]);
    });

    it('al quitar un componente deja fuera del árbol su pieza y las de sus subcomponentes, y las elimina', async () => {
      const { root, box, lid, shaft } = seedAssembly();

      await modify({ components: [{ id: 64, documentIds: ['file-1'] }] });

      expect(world.documents.attached[0].treePartIds).toEqual([root, shaft]);
      expect(world.parts.deleted).toEqual([box, lid]);
    });

    it('conserva la pieza del componente quitado si figura en otro ítem', async () => {
      const { shaft, box, lid } = seedAssembly();
      const item = QuoteItem.create(world.itemProps(shaft), world.itemCatalog()).withId(90);
      const other = world.quotation({ id: 2 });
      world.quotations.seed(
        Quotation.reconstruct({
          id: 2,
          quoteRequestId: REQUEST_ID,
          factoryId: FACTORY_ID,
          status: other.getStatus(),
          currency: 'ARS',
          generalDiscountPercentage: null,
          downPaymentPercentage: null,
          items: [item],
          details: aDraftDetails(),
        }),
      );

      await modify({ components: [{ id: 62, components: [{ id: 63 }] }] });

      expect(world.parts.deleted).toEqual([]);
      expect(await world.parts.getMany([shaft, box, lid])).toHaveLength(3);
    });

    it('informa el error de la pieza de un componente nuevo con su posición en la lista', async () => {
      seedAssembly();
      world.parts.rejections.set(
        'BUJE',
        new (class extends DomainError {
          readonly code = 'PART_ALREADY_EXISTS';
          readonly field = 'part.drawingNumber';
        })('ya existe'),
      );

      await expect(modify({ components: [{ id: 62 }, { id: 64 }, aNewComponent('BUJE')] })).rejects.toMatchObject({
        code: 'PART_ALREADY_EXISTS',
        field: 'components[2].part.drawingNumber',
      });
    });

    it('vincula a otra pieza del árbol un archivo de un componente', async () => {
      const { root, box, lid, shaft } = seedAssembly();

      await modify({
        components: [
          { id: 62, documentIds: ['file-1'] },
          { id: 64, documentIds: ['file-1'] },
        ],
      });

      const treePartIds = [root, box, lid, shaft];
      expect(world.documents.attached).toEqual([
        { documentIds: ['file-1'], quoteRequestId: REQUEST_ID, partId: box, treePartIds },
        { documentIds: ['file-1'], quoteRequestId: REQUEST_ID, partId: shaft, treePartIds },
      ]);
    });

    it.each([
      ['un componente', [{ id: 64, material: null }], 'components[0].material'],
      [
        'un subcomponente',
        [{ id: 62, components: [{ id: 63, material: null }] }],
        'components[0].components[0].material',
      ],
    ])('informa el material que se quita a %s antes que el 409 de borrador', async (_label, components, field) => {
      seedAssembly();
      const quotation = (await world.quotations.findById(QUOTATION_ID))!;
      quotation.applyCommercialConditions(CommercialConditions.create({ paymentTerms: 'Contado' }));
      quotation.issue('2026-11-20', new Date('2026-11-20T12:00:00.000Z'), 7);

      await expect(modify({ components })).rejects.toMatchObject({ code: 'VALIDATION_ERROR', field });
    });

    it('informa el archivo de una pieza ajena de un componente nuevo con su posición en la lista', async () => {
      seedAssembly();
      world.documents.rejections.set(
        'file-9',
        new (class extends DomainError {
          readonly code = 'FILE_BELONGS_TO_OTHER_PART';
          readonly field = 'documentIds';
        })('ya es de otra pieza'),
      );

      await expect(
        modify({ components: [{ id: 62 }, { id: 64 }, aNewComponent('BUJE', ['file-9'])] }),
      ).rejects.toMatchObject({ code: 'FILE_BELONGS_TO_OTHER_PART', field: 'components[2].documentIds' });
    });

    it('informa que no es un borrador antes que un componente desconocido', async () => {
      seedAssembly();
      const quotation = (await world.quotations.findById(QUOTATION_ID))!;
      quotation.applyCommercialConditions(CommercialConditions.create({ paymentTerms: 'Contado' }));
      quotation.issue('2026-11-20', new Date('2026-11-20T12:00:00.000Z'), 7);

      await expect(modify({ components: [{ id: 999 }] })).rejects.toThrow(QuotationNotDraft);
    });
  });
});
