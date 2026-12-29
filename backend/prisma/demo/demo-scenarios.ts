import type { DemoItem, DemoPart } from './demo-items';
import type { DemoQuoting, DemoRequest, DemoRequestSpec } from './demo-quoting';

type Story = DemoRequestSpec & { follow?: (request: DemoRequest) => Promise<unknown> };

const item = (part: DemoPart, quantity: number, deliveryDays = 10): DemoItem => ({ part, quantity, deliveryDays });

/** El recorrido de cada solicitud, de la más antigua a la más nueva: el orden importa para registrar las piezas. */
const STORIES: Story[] = [
  {
    reference: 'DEMO-01',
    factory: 'OXY',
    daysAgo: 200,
    description: 'Ejes de transmisión para la línea de corte',
    follow: async (r) => (await (await r.quote({ daysAgo: 198, items: [item('shaftA', 4)] })).issue()).award({ daysAgo: 192 }),
  },
  {
    reference: 'DEMO-02',
    factory: 'AMD',
    daysAgo: 190,
    description: 'Bridas de acople para prensa',
    follow: async (r) => (await (await r.quote({ daysAgo: 188, items: [item('flange', 20, 12)] })).issue()).award({ daysAgo: 180 }),
  },
  {
    reference: 'DEMO-03',
    factory: 'AGL',
    daysAgo: 175,
    description: 'Piñones de cosechadora, recotizados porque venció la primera oferta',
    follow: async (r) => {
      await (await (await r.quote({ daysAgo: 173, validityDays: 8, items: [item('pinion', 6)] })).issue()).expire();
      await (await (await r.quote({ daysAgo: 150, items: [item('pinion', 8)] })).issue()).award({ daysAgo: 144 });
    },
  },
  {
    reference: 'DEMO-04',
    factory: 'FAB',
    daysAgo: 160,
    description: 'Conectores roscados con tratamiento térmico',
    follow: async (r) =>
      (await (await r.quote({ daysAgo: 158, currency: 'USD', items: [item('connector', 30, 15)] })).issue()).award({
        daysAgo: 150,
      }),
  },
  {
    reference: 'DEMO-05',
    factory: 'MET',
    daysAgo: 140,
    description: 'Rodillos inoxidables para envasadora (sin respuesta del cliente)',
    follow: async (r) => {
      await (await (await r.quote({ daysAgo: 138, items: [item('roller', 6, 15)] })).issue()).expire();
      await (await (await r.quote({ daysAgo: 100, items: [item('roller', 4, 15)] })).issue()).expire();
    },
  },
  {
    reference: 'DEMO-06',
    factory: 'OXY',
    daysAgo: 132,
    description: 'Reposición de ejes: el cliente no avanzó',
    follow: async (r) => {
      await (await (await r.quote({ daysAgo: 130, validityDays: 10, items: [item('shaftA', 2)] })).issue()).expire();
      await r.dismiss(100, 'El cliente decidió comprar el eje importado');
    },
  },
  {
    reference: 'DEMO-07',
    factory: 'PLA',
    daysAgo: 125,
    description: 'Bujes guía de bronce para matriz',
    follow: async (r) => {
      await (await (await r.quote({ daysAgo: 124, validityDays: 5, items: [item('bushing', 8, 7)] })).issue()).expire();
      await (await (await r.quote({ daysAgo: 112, items: [item('bushing', 12, 7)] })).issue()).award({ daysAgo: 106 });
    },
  },
  {
    reference: 'DEMO-08',
    factory: 'TEX',
    daysAgo: 115,
    description: 'Conjunto reductor completo según plano',
    follow: async (r) =>
      (await (await r.quote({ daysAgo: 112, items: [item('reducer', 2, 25)] })).issue({ downPayment: 40 })).award({
        daysAgo: 104,
      }),
  },
  {
    reference: 'DEMO-09',
    factory: 'ALI',
    daysAgo: 105,
    description: 'Reparación de tornillo sinfín y separadores nuevos',
    follow: async (r) =>
      (await (await r.quote({ daysAgo: 103, items: [item('worm', 1, 10), item('spacer', 40, 10)] })).issue()).award({
        daysAgo: 96,
        only: [0],
      }),
  },
  {
    reference: 'DEMO-10',
    factory: 'AMD',
    daysAgo: 95,
    description: 'Bridas de acople, con y sin chavetero',
    follow: async (r) =>
      (
        await (await r.quote({ daysAgo: 93, items: [item('flange', 15), item('flangeKeyed', 15)] })).issue({
          generalDiscount: 5,
        })
      ).award({ daysAgo: 88, only: [1] }),
  },
  {
    reference: 'DEMO-11',
    factory: 'AGL',
    daysAgo: 90,
    description: 'Piñones y poleas para la cosecha',
    follow: async (r) =>
      (await (await r.quote({ daysAgo: 89, items: [item('pinion', 10), item('pulley', 4)] })).issue()).award({
        daysAgo: 82,
      }),
  },
  {
    reference: 'DEMO-12',
    factory: 'FAB',
    daysAgo: 80,
    description: 'Conectores para pozo: dos ofertas vencidas sin definición',
    otherQuoter: true,
    follow: async (r) => {
      await (await (await r.quote({ daysAgo: 78, validityDays: 7, items: [item('connector', 50, 15)] })).issue()).expire();
      await (
        await (await r.quote({ daysAgo: 60, validityDays: 7, currency: 'USD', items: [item('connector', 40, 15)] })).issue()
      ).expire();
    },
  },
  {
    reference: 'DEMO-13',
    factory: 'MET',
    daysAgo: 65,
    description: 'Rodillos de repuesto para línea de envasado',
    follow: async (r) => (await (await r.quote({ daysAgo: 63, items: [item('roller', 4, 20)] })).issue()).award({ daysAgo: 55 }),
  },
  {
    reference: 'DEMO-14',
    factory: 'OXY',
    daysAgo: 60,
    description: 'Ejes de transmisión, segundo pedido del año',
    follow: async (r) =>
      (await (await r.quote({ daysAgo: 58, items: [item('shaftA', 6, 20)] })).issue()).award({
        daysAgo: 50,
        discount: 0.04,
      }),
  },
  {
    reference: 'DEMO-15',
    factory: 'OXY',
    daysAgo: 45,
    description: 'Ejes reforzados (revisión B), con una alternativa en preparación',
    follow: async (r) => {
      const offer = await (await r.quote({ daysAgo: 44, currency: 'USD', items: [item('shaftB', 3, 25)] })).issue();
      await r.quote({ daysAgo: 42, items: [item('shaftB', 6, 30)], notes: 'Alternativa por el doble de unidades' });
      await offer.award({ daysAgo: 36 });
    },
  },
  {
    reference: 'DEMO-16',
    factory: 'TEX',
    daysAgo: 40,
    description: 'Engranajes Z32 de repuesto para el reductor',
    otherQuoter: true,
    follow: async (r) => (await (await r.quote({ daysAgo: 39, items: [item('gear', 4, 30)] })).issue()).award({ daysAgo: 32 }),
  },
  {
    reference: 'DEMO-17',
    factory: 'PLA',
    daysAgo: 36,
    description: 'Más bujes guía: venció la oferta y hay otra en borrador',
    follow: async (r) => {
      await (await (await r.quote({ daysAgo: 35, validityDays: 10, items: [item('bushing', 20, 7)] })).issue()).expire();
      await r.quote({ daysAgo: 10, items: [item('bushing', 24, 7)] });
    },
  },
  {
    reference: 'DEMO-18',
    factory: 'AGL',
    daysAgo: 50,
    description: 'Poleas especiales (el cliente canceló antes de cotizar)',
    follow: (r) => r.dismiss(44, 'El cliente anuló el pedido antes de que se cotizara'),
  },
  {
    reference: 'DEMO-19',
    factory: 'AMD',
    daysAgo: 30,
    description: 'Bridas especiales, desestimada con la cotización todavía en borrador',
    follow: async (r) => {
      await r.quote({ daysAgo: 28, items: [item('flange', 8)] });
      await r.dismiss(22, 'No se consiguió el material en el plazo que pedía el cliente');
    },
  },
  {
    reference: 'DEMO-20',
    factory: 'AMD',
    daysAgo: 25,
    description: 'Bridas de acople, oferta vigente',
    follow: async (r) => (await r.quote({ daysAgo: 23, validityDays: 40, items: [item('flange', 25, 15)] })).issue(),
  },
  {
    reference: 'DEMO-21',
    factory: 'TEX',
    daysAgo: 20,
    description: 'Segundo conjunto reductor: oferta vigente y alternativa en dólares',
    follow: async (r) => {
      await (await r.quote({ daysAgo: 18, validityDays: 40, items: [item('reducer', 1, 30)] })).issue({ downPayment: 30 });
      await r.quote({ daysAgo: 17, currency: 'USD', items: [item('reducer', 3, 45)] });
    },
  },
  {
    reference: 'DEMO-22',
    factory: 'MET',
    daysAgo: 18,
    description: 'Rodillos: el borrador se descartó y quedó pendiente',
    follow: async (r) => (await r.quote({ daysAgo: 16, items: [item('roller', 2, 15)] })).discard(14),
  },
  {
    reference: 'DEMO-30',
    factory: 'AGL',
    daysAgo: 15,
    description: 'Piñón y polea urgentes, recién adjudicados',
    follow: async (r) =>
      (await (await r.quote({ daysAgo: 14, items: [item('pinion', 2, 20), item('pulley', 2, 20)] })).issue()).award({
        daysAgo: 8,
      }),
  },
  {
    reference: 'DEMO-23',
    factory: 'AGL',
    daysAgo: 12,
    description: 'Piñones: oferta lista para registrar la orden de compra',
    follow: async (r) => (await r.quote({ daysAgo: 11, validityDays: 30, items: [item('pinion', 12), item('pulley', 6)] })).issue(),
  },
  {
    reference: 'DEMO-24',
    factory: 'OXY',
    daysAgo: 8,
    description: 'Ejes de las dos revisiones para parada de planta',
    follow: async (r) =>
      (await r.quote({ daysAgo: 7, validityDays: 30, items: [item('shaftA', 2, 20), item('shaftB', 2, 25)] })).issue(),
  },
  {
    reference: 'DEMO-25',
    factory: 'FAB',
    daysAgo: 6,
    description: 'Conectores roscados, cotización en borrador',
    follow: (r) => r.quote({ daysAgo: 5, items: [item('connector', 25, 15)] }),
  },
  {
    reference: 'DEMO-26',
    factory: 'MET',
    daysAgo: 4,
    description: 'Rodillos a medida, cotización recién abierta sin ítems',
    otherQuoter: true,
    follow: (r) => r.quote({ daysAgo: 3 }),
  },
  { reference: 'DEMO-27', factory: 'ALI', daysAgo: 3, description: 'Cuchillas y separadores para picadora' },
  { reference: 'DEMO-28', factory: 'PLA', daysAgo: 2, description: 'Columnas guía para matriz', otherQuoter: true },
  { reference: 'DEMO-29', factory: 'FAB', daysAgo: 0, description: 'Niples de acero para cabezal de pozo' },
];

/** Carga las solicitudes de la demo que todavía no estén. */
export class DemoScenarios {
  constructor(private readonly quoting: DemoQuoting) {}

  /** Devuelve cuántas solicitudes cargó. */
  async load(): Promise<number> {
    let loaded = 0;
    for (const { follow, ...spec } of STORIES) {
      const request = await this.quoting.request(spec);
      if (!request) continue;
      await follow?.(request);
      loaded++;
    }
    return loaded;
  }
}
