import { QuotationReport, ReportSource, ReportSourceComponent, ReportSourceItem } from './quotation-report.vo';
import { ReportComponents, ReportDiscounts, ReportOptions } from './report-options.vo';

const part = (over: Partial<ReportSourceItem['part']> = {}) => ({
  id: 1,
  drawingNumber: 'P-450',
  revision: 'B',
  variant: null,
  internalCode: null,
  name: 'Brida',
  ...over,
});

const costs = (totalCost: number, ownCost = totalCost) => ({
  batchCost: 7_777,
  unitCost: 8_888,
  ownCost,
  componentsCost: totalCost - ownCost,
  totalCost,
});

const component = (
  description: string,
  effectiveQuantity: number,
  totalCost: number,
  components: ReportSourceComponent[] = [],
): ReportSourceComponent => ({ part: part(), description, effectiveQuantity, costs: costs(totalCost), components });

const item = (over: Partial<ReportSourceItem>): ReportSourceItem => ({
  position: 1,
  part: part(),
  description: 'Ítem',
  quantity: 1,
  deliveryDays: 10,
  discount: null,
  pricing: {
    ...costs(100_000),
    generalDiscountAmount: 0,
    itemDiscountAmount: 0,
    grossUnitPrice: 100_000,
    grossTotalPrice: 100_000,
    unitPrice: 100_000,
    totalPrice: 100_000,
  },
  costs: costs(100_000),
  components: [],
  ...over,
});

/** El ejemplo de la HU: dos ítems, 3 % general, 10 % al ítem 1 y 30 % de seña. */
const e1 = (): ReportSource => {
  const first = item({ discount: { percentage: 10, reason: 'Cliente' } });
  first.pricing = {
    ...first.pricing,
    generalDiscountAmount: 3_000,
    itemDiscountAmount: 9_700,
    unitPrice: 87_300,
    totalPrice: 87_300,
  };
  const second = item({ position: 2, quantity: 4 });
  second.pricing = {
    ...costs(50_000),
    generalDiscountAmount: 1_500,
    itemDiscountAmount: 0,
    grossUnitPrice: 12_500,
    grossTotalPrice: 50_000,
    unitPrice: 12_125,
    totalPrice: 48_500,
  };
  return {
    header: {
      id: 1,
      code: 'COT-123-1',
      sequence: 1,
      status: 'QUOTED',
      request: {
        id: 123,
        code: 'SOL-123',
        status: 'IN_QUOTATION',
        requestDate: '2026-12-01',
        customerReference: 'OC-9',
        description: 'Bridas',
        manager: { factoryId: '1', id: '2', firstName: 'Ana', lastName: 'Ruiz' },
        factory: { id: '1', legalName: 'Fábrica SA', code: 'FAB', paymentTerms: null },
        assignee: { id: 3, firstName: 'Eva', lastName: 'Sosa' },
      },
      responsible: { id: 3, firstName: 'Eva', lastName: 'Sosa' },
      currency: 'ARS',
      exchangeRate: 1_000,
      validityDays: 7,
      notes: 'Entrega en planta',
      createdAt: '2026-12-01T12:00:00.000Z',
      quotedAt: '2026-12-02',
      expiresAt: '2026-12-11',
      commercialConditions: {
        paymentTerms: '30 días',
        generalDiscount: { percentage: 3, reason: 'Volumen' },
        downPaymentPercentage: 30,
      },
    },
    items: [first, second],
    totals: {
      subtotal: 150_000,
      generalDiscountAmount: 4_500,
      itemDiscountsAmount: 9_700,
      discountTotal: 14_200,
      finalPrice: 135_800,
      downPaymentAmount: 40_740,
    },
  };
};

const report = (source: ReportSource, components: ReportComponents, discounts: ReportDiscounts) =>
  QuotationReport.create(source, ReportOptions.create({ components, discounts }));

const assembly = (): ReportSource => ({
  ...e1(),
  items: [
    item({
      quantity: 3,
      costs: costs(39_000, 6_000),
      pricing: { ...item({}).pricing, ...costs(39_000, 6_000), unitPrice: 13_000, totalPrice: 39_000 },
      components: [component('Eje', 6, 18_000, [component('Chaveta', 6, 500)]), component('Carcasa', 3, 15_000)],
    }),
  ],
});

describe('QuotationReport.create', () => {
  it('informa los datos generales, las observaciones, el precio final y la seña', () => {
    expect(report(e1(), 'NONE', 'ITEMIZED')).toMatchObject({
      number: 'COT-123-1',
      requestCode: 'SOL-123',
      customerReference: 'OC-9',
      date: '2026-12-02',
      expiresAt: '2026-12-11',
      validityDays: 7,
      currency: 'ARS',
      factory: 'Fábrica SA',
      attention: 'Ana Ruiz',
      paymentTerms: '30 días',
      notes: 'Entrega en planta',
      finalPrice: 135_800,
      downPayment: { percentage: 30, amount: 40_740 },
    });
  });

  it('no informa seña ni observaciones cuando no hay', () => {
    const source = e1();
    source.header.notes = null;
    source.header.commercialConditions.downPaymentPercentage = null;
    source.totals.downPaymentAmount = null;

    expect(report(source, 'NONE', 'ITEMIZED')).toMatchObject({ notes: null, downPayment: null });
  });

  it.each([
    [{ variant: null }, 'P-450 rev. B'],
    [{ variant: 'con chaveta' }, 'P-450 rev. B · variante'],
    [{ drawingNumber: null, revision: null, internalCode: 'OXY-0001' }, 'OXY-0001'],
  ])('identifica la pieza %j como %s y con su nombre', (over, reference) => {
    const source = { ...e1(), items: [item({ part: part(over) })] };

    expect(report(source, 'NONE', 'ITEMIZED').items[0]).toMatchObject({
      partReference: reference,
      partName: 'Brida',
    });
  });

  it('discrimina los descuentos y muestra el subtotal', () => {
    const result = report(e1(), 'NONE', 'ITEMIZED');

    expect(result.items.map((line) => line.breakdown)).toEqual([
      {
        amount: 100_000,
        generalDiscount: { percentage: 3, amount: 3_000 },
        itemDiscount: { percentage: 10, amount: 9_700 },
        total: 87_300,
      },
      { amount: 50_000, generalDiscount: { percentage: 3, amount: 1_500 }, itemDiscount: null, total: 48_500 },
    ]);
    expect(result).toMatchObject({ subtotal: 150_000, discountTotal: 14_200 });
  });

  it('con descuentos incluidos informa solo los precios', () => {
    const result = report(e1(), 'NONE', 'INCLUDED');

    expect(result.items.map((line) => [line.unitPrice, line.totalPrice, line.breakdown])).toEqual([
      [87_300, 87_300, null],
      [12_125, 48_500, null],
    ]);
    expect(result).toMatchObject({ subtotal: null, discountTotal: null });
  });

  it('toma el total del ítem como precio unitario por cantidad, sin línea de ajuste', () => {
    const line = item({ quantity: 3 });
    line.pricing = { ...line.pricing, unitPrice: 33_333.33, totalPrice: 99_999.99 };

    expect(report({ ...e1(), items: [line] }, 'NONE', 'INCLUDED').items[0]).toMatchObject({
      unitPrice: 33_333.33,
      totalPrice: 99_999.99,
    });
  });

  it('informa la moneda de la cotización', () => {
    const source = e1();
    source.header.currency = 'USD';

    expect(report(source, 'NONE', 'ITEMIZED').currency).toBe('USD');
  });

  it('sin mostrar componentes informa solo el ítem de primer nivel', () => {
    expect(report(assembly(), 'NONE', 'ITEMIZED').items[0]).toMatchObject({
      components: [],
      ownWorkAmount: null,
      totalPrice: 39_000,
    });
  });

  it('con descripción informa todos los niveles con su cantidad y sin importes', () => {
    const [line] = report(assembly(), 'DESCRIPTION', 'INCLUDED').items;

    expect(line.totalPrice).toBe(39_000);
    expect(line.ownWorkAmount).toBeNull();
    expect(line.components).toMatchObject([
      { description: 'Eje', quantity: 6, amount: null, components: [{ description: 'Chaveta', amount: null }] },
      { description: 'Carcasa', quantity: 3, amount: null },
    ]);
  });

  it('con precio informa los componentes de primer nivel, los trabajos propios y el total', () => {
    const [line] = report(assembly(), 'WITH_PRICE', 'ITEMIZED').items;

    expect(line.components.map((c) => [c.description, c.amount, c.components])).toEqual([
      ['Eje', 18_000, []],
      ['Carcasa', 15_000, []],
    ]);
    expect(line.ownWorkAmount).toBe(6_000);
    expect(line.breakdown).toEqual({
      amount: 39_000,
      generalDiscount: { percentage: 3, amount: 0 },
      itemDiscount: null,
      total: 39_000,
    });
  });

  it.each([
    ['NONE', 'INCLUDED'],
    ['DESCRIPTION', 'ITEMIZED'],
    ['WITH_PRICE', 'ITEMIZED'],
  ] as const)('con %s y %s no copia costos internos', (components, discounts) => {
    const serialized = JSON.stringify(report(assembly(), components, discounts));

    expect(serialized).not.toMatch(/batchCost|unitCost|componentsCost|totalCost|ownCost|7777|8888/);
  });

  it('informa solo sus campos, aunque los ítems traigan material, horas y proveedores', () => {
    const internal = {
      material: { data: { quantity: 12, unitPrice: 2900 }, supplier: { legalName: 'Hierros Ferreyra' } },
      ownProcesses: [{ description: 'Torneado', hoursPerUnit: 0.5, hourlyRate: 2547 }],
      outsourcedProcesses: [{ name: 'Galvanizado', totalCost: 15_000 }],
      painting: { liters: 3 },
      spareParts: [{ description: 'Rodamiento', unitPrice: 1000 }],
    };
    const source = assembly();
    const [first] = source.items;
    source.items = [{ ...first, ...internal, components: first.components.map((c) => ({ ...c, ...internal })) }];

    const result = report(source, 'WITH_PRICE', 'ITEMIZED');
    const [line] = result.items;

    expect(line).toMatchObject({ number: 1, deliveryDays: 10 });
    expect(Object.keys(result).sort()).toEqual(
      [
        'number',
        'requestCode',
        'customerReference',
        'date',
        'expiresAt',
        'validityDays',
        'currency',
        'factory',
        'attention',
        'paymentTerms',
        'notes',
        'items',
        'subtotal',
        'discountTotal',
        'finalPrice',
        'downPayment',
      ].sort(),
    );
    expect(Object.keys(line).sort()).toEqual(
      [
        'number',
        'partReference',
        'partName',
        'description',
        'quantity',
        'deliveryDays',
        'unitPrice',
        'totalPrice',
        'breakdown',
        'components',
        'ownWorkAmount',
      ].sort(),
    );
    expect(Object.keys(line.components[0]).sort()).toEqual(
      ['partReference', 'partName', 'description', 'quantity', 'amount', 'components'].sort(),
    );
    expect(JSON.stringify(result)).not.toMatch(/Ferreyra|Torneado|Galvanizado|Rodamiento|hourlyRate|2547/);
  });
});
