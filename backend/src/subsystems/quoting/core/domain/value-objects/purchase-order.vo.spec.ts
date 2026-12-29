import { PurchaseOrderInvalid } from '../errors/purchase-order-invalid.error';
import { PurchaseOrder, PurchaseOrderInput, PurchaseOrderRules } from './purchase-order.vo';

describe('PurchaseOrder', () => {
  const rules = (overrides: Partial<PurchaseOrderRules> = {}): PurchaseOrderRules => ({
    quotedAt: '2026-12-04',
    today: '2026-12-14',
    priceAdjusted: false,
    ...overrides,
  });
  const formal = (overrides: Partial<PurchaseOrderInput> = {}): PurchaseOrderInput => ({
    type: 'FORMAL',
    number: '4587',
    date: '2026-12-14',
    documentId: '0a0e6b2c-6d3f-4b8e-9c1a-1a2b3c4d5e6f',
    notes: null,
    ...overrides,
  });
  const issuesOf = (input: PurchaseOrderInput, ruleOverrides: Partial<PurchaseOrderRules> = {}) => {
    try {
      PurchaseOrder.create(input, rules(ruleOverrides));
    } catch (error) {
      return (error as PurchaseOrderInvalid).issues;
    }
    return [];
  };

  describe('create()', () => {
    it('crea una orden formal con número, fecha y documento', () => {
      const order = PurchaseOrder.create(formal(), rules());

      expect(order.getType()).toBe('FORMAL');
      expect(order.getNumber()).toBe('4587');
      expect(order.getDate()).toBe('2026-12-14');
      expect(order.getDocumentId()).toBe('0a0e6b2c-6d3f-4b8e-9c1a-1a2b3c4d5e6f');
      expect(order.getNotes()).toBeNull();
    });

    it('crea una orden informal sin número ni documento', () => {
      const order = PurchaseOrder.create(formal({ type: 'INFORMAL', number: null, documentId: null }), rules());

      expect(order.getNumber()).toBeNull();
      expect(order.getDocumentId()).toBeNull();
    });

    it('admite un documento en una orden informal', () => {
      const order = PurchaseOrder.create(formal({ type: 'INFORMAL', number: null }), rules());

      expect(order.getDocumentId()).not.toBeNull();
    });

    it('recorta los espacios del número y de las observaciones', () => {
      const order = PurchaseOrder.create(formal({ number: ' 4587 ', notes: '  negociado  ' }), rules());

      expect(order.getNumber()).toBe('4587');
      expect(order.getNotes()).toBe('negociado');
    });
  });

  describe('datos obligatorios', () => {
    it.each([null, '', '   '])('una orden formal sin número (%p) informa el número', (number) => {
      expect(issuesOf(formal({ number }))).toEqual([
        { field: 'number', message: 'Ingresá el número de la orden de compra' },
      ]);
    });

    it('una orden formal sin documento informa el documento', () => {
      expect(issuesOf(formal({ documentId: null }))).toEqual([
        { field: 'documentId', message: 'Adjuntá el documento de la orden de compra' },
      ]);
    });

    it('una orden sin fecha informa la fecha', () => {
      expect(issuesOf(formal({ date: null }))).toEqual([
        { field: 'date', message: 'Ingresá la fecha de la orden de compra' },
      ]);
    });

    it('una orden formal sin número, fecha ni documento informa los tres, en el orden del formulario', () => {
      const issues = issuesOf(formal({ number: null, date: null, documentId: null }));

      expect(issues.map((issue) => issue.field)).toEqual(['number', 'date', 'documentId']);
    });

    it('una orden informal con número informa el número', () => {
      expect(issuesOf(formal({ type: 'INFORMAL', number: '123', documentId: null }))).toEqual([
        {
          field: 'number',
          message: 'Una orden de compra informal no lleva número: se identifica con su referencia interna',
        },
      ]);
    });
  });

  describe('fecha', () => {
    it.each(['2026-12-04', '2026-12-14'])('acepta %s: la emisión y el día de hoy entran', (date) => {
      expect(issuesOf(formal({ date }))).toEqual([]);
    });

    it.each(['2026-12-03', '2026-12-15'])('rechaza %s: está fuera de la emisión y hoy', (date) => {
      expect(issuesOf(formal({ date }))).toEqual([
        {
          field: 'date',
          message: 'La fecha es inválida: tiene que estar entre el 04/12/2026 (emisión de la cotización) y hoy',
        },
      ]);
    });

    it.each(['2026-11-31', '2026-02-30', '2026-13-01', '2026-12-4'])(
      'rechaza %s: no es una fecha del calendario',
      (date) => {
        expect(issuesOf(formal({ date })).map((issue) => issue.field)).toEqual(['date']);
      },
    );

    it('sin fecha de emisión solo exige que no sea posterior a hoy', () => {
      expect(issuesOf(formal({ date: '2020-01-01' }), { quotedAt: null })).toEqual([]);
      expect(issuesOf(formal({ date: '2026-12-15' }), { quotedAt: null })).toHaveLength(1);
    });
  });

  describe('observaciones', () => {
    it('no las exige si ningún precio se ajustó', () => {
      expect(issuesOf(formal({ notes: null }))).toEqual([]);
    });

    it.each([null, '', '   '])('las exige si se ajustó un precio (%p)', (notes) => {
      expect(issuesOf(formal({ notes }), { priceAdjusted: true })).toEqual([
        {
          field: 'notes',
          message: 'Ajustaste un precio: las observaciones son obligatorias para justificarlo',
        },
      ]);
    });

    it('las acepta si se ajustó un precio y se justificó', () => {
      expect(issuesOf(formal({ notes: 'El cliente negoció' }), { priceAdjusted: true })).toEqual([]);
    });
  });

  describe('reference()', () => {
    it('una orden formal se identifica con su número', () => {
      expect(PurchaseOrder.create(formal(), rules()).reference('COT-123-1')).toBe('4587');
    });

    it('una orden informal se identifica con OCI y el código de la cotización', () => {
      const order = PurchaseOrder.create(formal({ type: 'INFORMAL', number: null, documentId: null }), rules());

      expect(order.reference('COT-123-1')).toBe('OCI-COT-123-1');
    });
  });
});
