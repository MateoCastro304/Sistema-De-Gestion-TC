import type { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';
import type {
  NewComponentInput,
  RegisterQuoteItemInput,
} from '../../src/subsystems/quoting/core/application/use-cases/quote-item/register-quote-item.use-case';
import type { QuotationCurrency } from '../../src/subsystems/quoting/core/domain/entities/quotation.entity';
import type { PartSelection } from '../../src/subsystems/quoting/core/domain/ports/part-directory.port';
import type { ItemType } from '../../src/subsystems/quoting/core/domain/value-objects/item-components.vo';
import type { DemoCatalog, DemoMaterial, DemoProcess } from './demo-catalog';

type NewPart = Exclude<PartSelection, { mode: 'EXISTING' }>;

/** Las piezas de la demo. El nombre no se repite en una fábrica: con él se sabe si ya está registrada. */
const PARTS = {
  shaftA: { mode: 'NEW', drawingNumber: 'EJE-1001', revision: 'A', name: 'Eje de transmisión línea de corte' },
  shaftB: { mode: 'NEW_REVISION', drawingNumber: 'EJE-1001', revision: 'B', name: 'Eje de transmisión reforzado' },
  flange: { mode: 'NEW', drawingNumber: 'BR-220', revision: '1', name: 'Brida de acople' },
  flangeKeyed: {
    mode: 'NEW_VARIANT',
    drawingNumber: 'BR-220',
    revision: '1',
    variant: 'Con chavetero de 8 mm',
    name: 'Brida de acople con chavetero',
  },
  pinion: { mode: 'NEW', drawingNumber: 'PIN-Z18', revision: null, name: 'Piñón Z18 de cosechadora' },
  pulley: { mode: 'NEW', drawingNumber: 'POL-180', revision: null, name: 'Polea doble canal' },
  connector: { mode: 'NEW', drawingNumber: 'CON-2-NPT', revision: '0', name: 'Conector roscado 2" NPT' },
  roller: { mode: 'NEW', drawingNumber: 'ROD-304', revision: 'C', name: 'Rodillo de envasadora' },
  bushing: { mode: 'NEW_WITHOUT_DRAWING', name: 'Buje de bronce guía de matriz' },
  reducer: { mode: 'NEW', drawingNumber: 'CAJ-500', revision: null, name: 'Conjunto reductor de transmisión' },
  gear: { mode: 'NEW', drawingNumber: 'ENG-Z32', revision: null, name: 'Engranaje recto Z32' },
  countershaft: { mode: 'NEW', drawingNumber: 'EJE-SEC-50', revision: null, name: 'Eje secundario del reductor' },
  worm: { mode: 'NEW_WITHOUT_DRAWING', name: 'Tornillo sinfín de picadora' },
  journal: { mode: 'NEW_WITHOUT_DRAWING', name: 'Muñón de apoyo del sinfín' },
  spacer: { mode: 'NEW_WITHOUT_DRAWING', name: 'Separador inoxidable de picadora' },
} satisfies Record<string, NewPart>;

export type DemoPart = keyof typeof PARTS;

/** Precios en dólares de hoy; las cantidades de material son por unidad. */
type Recipe = {
  type?: ItemType;
  description: string;
  material?: { key: DemoMaterial; presentation: string; unit: 'KG' | 'M'; perUnit: number; price: number };
  processes?: { key: DemoProcess; description: string; hours: number }[];
  outsourced?: { name: string; description: string; lotPrice: number }[];
  painting?: { paintType: string; liters: number; pricePerLiter: number; hours: number };
  spares?: { description: string; perUnit: number; price: number }[];
  components?: { part: DemoPart; perAssembly: number }[];
};

const RECIPES: Record<DemoPart, Recipe> = {
  shaftA: {
    description: 'Eje de transmisión mecanizado y rectificado',
    material: { key: 'steel4140', presentation: 'Barra redonda Ø60', unit: 'KG', perUnit: 14, price: 3.2 },
    processes: [
      { key: 'turning', description: 'Torneado de asientos y roscas', hours: 2.5 },
      { key: 'grinding', description: 'Rectificado de asientos de rodamiento', hours: 1 },
    ],
  },
  shaftB: {
    description: 'Eje de transmisión con asiento reforzado',
    material: { key: 'steel4140', presentation: 'Barra redonda Ø70', unit: 'KG', perUnit: 18, price: 3.2 },
    processes: [
      { key: 'turning', description: 'Torneado de asientos y roscas', hours: 3 },
      { key: 'grinding', description: 'Rectificado de asientos de rodamiento', hours: 1.5 },
    ],
    outsourced: [{ name: 'Templado y revenido', description: 'Dureza 28-32 HRc', lotPrice: 180 }],
  },
  flange: {
    description: 'Brida de acople torneada y agujereada',
    material: { key: 'steel1045', presentation: 'Disco Ø220', unit: 'KG', perUnit: 9, price: 2.4 },
    processes: [{ key: 'turning', description: 'Frenteado, centrado y agujereado', hours: 1.5 }],
    painting: { paintType: 'Antióxido epoxi', liters: 2, pricePerLiter: 18, hours: 0.25 },
  },
  flangeKeyed: {
    description: 'Brida de acople con chavetero',
    material: { key: 'steel1045', presentation: 'Disco Ø220', unit: 'KG', perUnit: 9, price: 2.4 },
    processes: [
      { key: 'turning', description: 'Frenteado, centrado y agujereado', hours: 1.5 },
      { key: 'milling', description: 'Chavetero de 8 mm', hours: 0.5 },
    ],
  },
  pinion: {
    description: 'Piñón tallado y templado',
    material: { key: 'steel1045', presentation: 'Barra redonda Ø90', unit: 'KG', perUnit: 5, price: 2.4 },
    processes: [
      { key: 'turning', description: 'Torneado de la maza', hours: 1 },
      { key: 'milling', description: 'Tallado de 18 dientes', hours: 2 },
    ],
    outsourced: [{ name: 'Templado por inducción', description: 'Temple de dientes', lotPrice: 95 }],
  },
  pulley: {
    description: 'Polea de fundición de dos canales',
    material: { key: 'castIron25', presentation: 'Fundición Ø190', unit: 'KG', perUnit: 7, price: 2 },
    processes: [{ key: 'turning', description: 'Torneado de canales y alojamiento', hours: 1.75 }],
  },
  connector: {
    description: 'Conector roscado NPT con tratamiento térmico',
    material: { key: 'steel4140', presentation: 'Barra hexagonal 75 mm', unit: 'KG', perUnit: 3.5, price: 3.2 },
    processes: [{ key: 'turning', description: 'Torneado y roscado NPT', hours: 1.25 }],
    outsourced: [{ name: 'Normalizado', description: 'Normalizado según especificación', lotPrice: 120 }],
  },
  roller: {
    description: 'Rodillo de acero inoxidable con muñones',
    material: { key: 'stainless304', presentation: 'Tubo Ø101 x 3 mm', unit: 'M', perUnit: 0.8, price: 42 },
    processes: [
      { key: 'turning', description: 'Muñones y tapas', hours: 2 },
      { key: 'welding', description: 'Soldadura de tapas', hours: 1 },
    ],
    spares: [{ description: 'Rodamiento inoxidable 6205', perUnit: 2, price: 14 }],
  },
  bushing: {
    description: 'Buje guía de bronce',
    material: { key: 'bronze64', presentation: 'Barra perforada Ø50', unit: 'KG', perUnit: 1.8, price: 11 },
    processes: [{ key: 'turning', description: 'Torneado interior y exterior', hours: 0.75 }],
  },
  reducer: {
    type: 'ASSEMBLY',
    description: 'Conjunto reductor armado y probado',
    processes: [{ key: 'fitting', description: 'Armado, ajuste y prueba', hours: 4 }],
    painting: { paintType: 'Esmalte sintético azul', liters: 3, pricePerLiter: 15, hours: 0.5 },
    spares: [
      { description: 'Rodamiento 6308', perUnit: 4, price: 22 },
      { description: 'Retén 50x72x10', perUnit: 2, price: 6 },
    ],
    components: [
      { part: 'gear', perAssembly: 2 },
      { part: 'countershaft', perAssembly: 1 },
    ],
  },
  gear: {
    description: 'Engranaje recto Z32 módulo 4',
    material: { key: 'steel4140', presentation: 'Disco Ø140', unit: 'KG', perUnit: 6, price: 3.2 },
    processes: [{ key: 'milling', description: 'Tallado de 32 dientes', hours: 2.5 }],
  },
  countershaft: {
    description: 'Eje secundario con chaveteros',
    material: { key: 'steel4140', presentation: 'Barra redonda Ø55', unit: 'KG', perUnit: 7, price: 3.2 },
    processes: [{ key: 'turning', description: 'Torneado y chaveteros', hours: 1.75 }],
  },
  worm: {
    type: 'REPAIR',
    description: 'Reparación de tornillo sinfín: recargue y rectificado',
    processes: [
      { key: 'welding', description: 'Recargue de filetes gastados', hours: 3 },
      { key: 'grinding', description: 'Rectificado final', hours: 1.5 },
    ],
    components: [{ part: 'journal', perAssembly: 2 }],
  },
  journal: {
    description: 'Muñón de apoyo nuevo',
    material: { key: 'stainless304', presentation: 'Barra redonda Ø45', unit: 'KG', perUnit: 2, price: 7 },
    processes: [{ key: 'turning', description: 'Torneado a medida', hours: 1 }],
  },
  spacer: {
    description: 'Separador inoxidable',
    material: { key: 'stainless304', presentation: 'Barra perforada Ø60', unit: 'KG', perUnit: 0.6, price: 7 },
    processes: [{ key: 'turning', description: 'Torneado a largo', hours: 0.4 }],
  },
};

export type DemoItem = { part: DemoPart; quantity: number; deliveryDays: number };

/** El momento y la moneda con los que se cotiza, que mueven los precios del ítem. */
export type DemoPricing = { daysAgo: number; currency: QuotationCurrency; exchangeRate: number };

/** Arma el pedido de alta de un ítem a partir de la receta de su pieza. */
export class DemoItems {
  constructor(
    private readonly database: PrismaService,
    private readonly catalog: DemoCatalog,
  ) {}

  async build(
    item: DemoItem,
    factoryId: number,
    pricing: DemoPricing,
  ): Promise<Omit<RegisterQuoteItemInput, 'quotationId' | 'userId'>> {
    return {
      ...(await this.node(item.part, item.quantity, factoryId, pricing)),
      quantity: item.quantity,
      deliveryDays: item.deliveryDays,
    };
  }

  /** Lo que comparten un ítem y un componente. `units` es la cantidad efectiva: la del material es por lote. */
  private async node(
    key: DemoPart,
    units: number,
    factoryId: number,
    pricing: DemoPricing,
  ): Promise<Omit<NewComponentInput, 'quantityPerAssembly'>> {
    const recipe = RECIPES[key];
    // Cuanto más atrás en el tiempo, más barato: así el historial de una pieza muestra cómo cambió su precio.
    const money = (usd: number): number => {
      const amount = usd * (1 - pricing.daysAgo * 0.0009);
      return DemoItems.round(pricing.currency === 'ARS' ? amount * pricing.exchangeRate : amount);
    };
    const components: NewComponentInput[] = [];
    for (const { part, perAssembly } of recipe.components ?? []) {
      components.push({
        ...(await this.node(part, units * perAssembly, factoryId, pricing)),
        quantityPerAssembly: perAssembly,
      });
    }

    return {
      part: await this.part(key, factoryId),
      type: recipe.type ?? 'SINGLE_PART',
      description: recipe.description,
      material: recipe.material && {
        materialId: this.catalog.materialId(recipe.material.key),
        supplierId: this.catalog.supplierId('MATERIAL'),
        presentation: recipe.material.presentation,
        unit: recipe.material.unit,
        quantity: DemoItems.round(recipe.material.perUnit * units),
        unitPrice: money(recipe.material.price),
      },
      ownProcesses: (recipe.processes ?? []).map((process) => ({
        processTypeId: this.catalog.processType(process.key).id,
        description: process.description,
        hoursPerUnit: process.hours,
        hourlyRate: money(this.catalog.processType(process.key).hourlyRateUsd),
      })),
      outsourcedProcesses: (recipe.outsourced ?? []).map((process) => ({
        supplierId: this.catalog.supplierId('PROCESS'),
        name: process.name,
        description: process.description,
        totalCost: money(process.lotPrice),
      })),
      painting: recipe.painting && {
        supplierId: this.catalog.supplierId('PAINT'),
        paintType: recipe.painting.paintType,
        liters: recipe.painting.liters,
        pricePerLiter: money(recipe.painting.pricePerLiter),
        hoursPerUnit: recipe.painting.hours,
        hourlyRate: money(this.catalog.processType('fitting').hourlyRateUsd),
      },
      spareParts: (recipe.spares ?? []).map((spare) => ({
        supplierId: this.catalog.supplierId('REPLACEMENT'),
        description: spare.description,
        quantityPerUnit: spare.perUnit,
        unitPrice: money(spare.price),
      })),
      components,
    };
  }

  private async part(key: DemoPart, factoryId: number): Promise<PartSelection> {
    const part: NewPart = PARTS[key];
    const existing = await this.database.part.findFirst({ where: { factoryId, name: part.name! } });
    return existing ? { mode: 'EXISTING', partId: existing.id } : part;
  }

  private static round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
