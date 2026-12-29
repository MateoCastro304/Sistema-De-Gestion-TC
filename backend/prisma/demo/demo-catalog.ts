import type { SupplierType } from '../../src/generated/prisma/enums';
import { TextKey } from '../../src/shared/domain/text-key';
import { ModifyProcessType } from '../../src/subsystems/technical-catalog/core/application/use-cases/modify-process-type.use-case';
import { RegisterMaterial } from '../../src/subsystems/technical-catalog/core/application/use-cases/register-material.use-case';
import { RegisterProcessType } from '../../src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case';
import type { DemoApplication } from './demo-application';
import type { DemoClock } from './demo-clock';

const MATERIALS = {
  steel1045: { name: 'Acero', quality: 'SAE 1045' },
  steel4140: { name: 'Acero', quality: 'SAE 4140' },
  stainless304: { name: 'Acero inoxidable', quality: 'AISI 304' },
  bronze64: { name: 'Bronce', quality: 'SAE 64' },
  castIron25: { name: 'Fundición gris', quality: 'FG 25' },
  aluminium6061: { name: 'Aluminio', quality: '6061 T6' },
};

/** Dólar de referencia de cada momento, del más antiguo al más nuevo. */
const PRICE_DATES = [
  { daysAgo: 210, exchangeRate: 1180 },
  { daysAgo: 120, exchangeRate: 1290 },
  { daysAgo: 35, exchangeRate: 1420 },
];

/** Precio hora en dólares en cada una de `PRICE_DATES`: el primero es el del alta, los demás quedan en el historial. */
const PROCESS_TYPES = {
  turning: { name: 'Torneado CNC', description: 'Torno de control numérico', usd: [22, 24, 26] },
  milling: { name: 'Fresado de engranajes', description: 'Tallado de dientes y chaveteros', usd: [25, 28, 30] },
  grinding: { name: 'Rectificado cilíndrico', description: 'Terminación de ejes y alojamientos', usd: [28, 28, 33] },
  welding: { name: 'Soldadura TIG', description: 'Aporte y reconstrucción de piezas', usd: [18, 21, 21] },
  fitting: { name: 'Ajuste y armado', description: 'Armado, ajuste y control dimensional', usd: [15, 16, 18] },
};

export type DemoMaterial = keyof typeof MATERIALS;
export type DemoProcess = keyof typeof PROCESS_TYPES;

export type DemoProcessType = { id: number; hourlyRateArs: number; hourlyRateUsd: number };

/**
 * Lo que los ítems de la demo eligen de los catálogos. Reusa lo que ya existe (no le cambia nada) y da de alta lo que
 * falta; solo a los tipos de proceso que crea les arma historial de precios.
 */
export class DemoCatalog {
  private readonly materials = new Map<DemoMaterial, number>();
  private readonly processTypes = new Map<DemoProcess, DemoProcessType>();
  private readonly suppliers = new Map<SupplierType, number>();

  private constructor(
    private readonly app: DemoApplication,
    private readonly clock: DemoClock,
    private readonly authorId: number,
  ) {}

  static async load(app: DemoApplication, clock: DemoClock): Promise<DemoCatalog> {
    const catalog = new DemoCatalog(app, clock, await app.userId('tecnico'));
    await catalog.loadMaterials();
    await catalog.loadProcessTypes();
    await catalog.loadSuppliers();
    return catalog;
  }

  materialId(material: DemoMaterial): number {
    return this.materials.get(material)!;
  }

  processType(process: DemoProcess): DemoProcessType {
    return this.processTypes.get(process)!;
  }

  supplierId(type: SupplierType): number {
    return this.suppliers.get(type)!;
  }

  private async loadMaterials(): Promise<void> {
    for (const [key, data] of Object.entries(MATERIALS) as [DemoMaterial, { name: string; quality: string }][]) {
      const nameKey = TextKey.create(data.name).getValue();
      const qualityKey = TextKey.create(data.quality).getValue();
      let row = await this.app.database.material.findUnique({ where: { nameKey_qualityKey: { nameKey, qualityKey } } });
      if (!row) {
        await this.app.get(RegisterMaterial).execute({ ...data, authorId: this.authorId });
        row = await this.app.database.material.findUniqueOrThrow({
          where: { nameKey_qualityKey: { nameKey, qualityKey } },
        });
      }
      this.materials.set(key, row.id);
    }
  }

  private async loadProcessTypes(): Promise<void> {
    for (const key of Object.keys(PROCESS_TYPES) as DemoProcess[]) {
      const { name, description, usd } = PROCESS_TYPES[key];
      const where = { nameKey: TextKey.create(name).getValue() };
      if (!(await this.app.database.processType.findUnique({ where }))) {
        await this.registerWithHistory(name, description, usd);
      }
      const row = await this.app.database.processType.findUniqueOrThrow({ where });
      this.processTypes.set(key, {
        id: row.id,
        hourlyRateArs: row.hourlyRateArs.toNumber(),
        hourlyRateUsd: row.hourlyRateUsd.toNumber(),
      });
    }
  }

  private async registerWithHistory(name: string, description: string, usd: number[]): Promise<void> {
    const [first, ...changes] = PRICE_DATES;
    this.clock.travelTo(first.daysAgo);
    const processType = await this.app.get(RegisterProcessType).execute({
      name,
      description,
      hourlyRateUsd: usd[0],
      hourlyRateArs: usd[0] * first.exchangeRate,
      exchangeRate: first.exchangeRate,
      authorId: this.authorId,
    });
    for (const [index, { daysAgo, exchangeRate }] of changes.entries()) {
      this.clock.travelTo(daysAgo);
      const hourlyRateUsd = usd[index + 1];
      await this.app.get(ModifyProcessType).execute({
        id: processType.getId()!,
        changes: { hourlyRateUsd, hourlyRateArs: hourlyRateUsd * exchangeRate, exchangeRate },
        authorId: this.authorId,
      });
    }
  }

  /** Un proveedor activo de cada tipo: los crea `populate.ts`. */
  private async loadSuppliers(): Promise<void> {
    for (const type of ['MATERIAL', 'PROCESS', 'PAINT', 'REPLACEMENT'] as SupplierType[]) {
      const supplier = await this.app.database.supplier.findFirst({
        where: { supplierType: type, isActive: true },
        orderBy: { id: 'asc' },
      });
      if (!supplier) throw new Error(`Falta un proveedor activo de tipo ${type}.`);
      this.suppliers.set(type, supplier.id);
    }
  }
}
