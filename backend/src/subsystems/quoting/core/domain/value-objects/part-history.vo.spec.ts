import type { PartRef } from '../ports/part-directory.port';
import { PartAppearance } from './part-appearance.vo';
import { PartHistory } from './part-history.vo';

describe('PartHistory', () => {
  const aPart = (id: number, revision: string | null, variant: string | null = null): PartRef => ({
    id,
    drawingNumber: 'P-450',
    revision,
    variant,
    internalCode: null,
    name: 'Brida ciega 4"',
  });

  const anAppearance = (partId: number, quotedAt: string) =>
    PartAppearance.of({
      partId,
      quotation: {
        id: 1,
        code: `COT-${quotedAt}`,
        status: 'QUOTED',
        requestNumber: 1,
        sequence: 1,
        quotedAt,
        currency: 'ARS',
        exchangeRate: 1350,
        notes: null,
      },
      lineage: [{ itemId: 1, quantity: 1 }],
      root: { position: 1, unitPrice: 100, agreedUnitPrice: null },
    });

  it('ordena los grupos por revisión y variante, con las vacías primero y los números en orden', () => {
    const parts = [
      aPart(1, '10'),
      aPart(2, 'B', 'con chaveta'),
      aPart(3, '2'),
      aPart(4, 'B'),
      aPart(5, null),
      aPart(6, 'a'),
    ];

    const histories = PartHistory.groupByPart(parts, []);

    expect(histories.map((history) => history.getPart().id)).toEqual([5, 3, 1, 6, 4, 2]);
  });

  it('reparte las apariciones por pieza, de la más reciente a la más antigua, y conserva la pieza sin ninguna', () => {
    const histories = PartHistory.groupByPart(
      [aPart(1, 'A'), aPart(2, 'B')],
      [anAppearance(1, '2026-09-30'), anAppearance(1, '2026-11-12')],
    );

    expect(histories[0].getAppearances().map((each) => each.getQuotation().quotedAt)).toEqual([
      '2026-11-12',
      '2026-09-30',
    ]);
    expect(histories[1].getAppearances()).toEqual([]);
  });
});
