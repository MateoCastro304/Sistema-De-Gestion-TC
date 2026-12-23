import { Money } from '../value-objects/money.vo';
import { ItemRules } from '../item-rules';
import {
  MaterialData,
  OwnProcessData,
  OutsourcedProcessData,
  PaintingData,
  SparePartData,
} from '../value-objects/item-components.vo';
import { SupplierNotFound } from '../errors/supplier-not-found.error';
import { QuotingValidationError } from '../errors/quoting-validation.error';
import { CatalogReferences, ItemCatalog, SupplierKind } from '../ports/catalog-directory.port';

export type OwnProcess = OwnProcessData & { id: number };
export type OutsourcedProcess = OutsourcedProcessData & { id: number };
export type SparePart = SparePartData & { id: number };
export type ItemDiscount = { percentage: number; reason: string };

/** Costos y precios del ítem, redondeados a dos decimales (D-71, RN23 a RN27). */
export type ItemPricing = {
  batchCost: number;
  unitCost: number;
  totalCost: number;
  generalDiscountAmount: number;
  itemDiscountAmount: number;
  grossUnitPrice: number;
  grossTotalPrice: number;
  unitPrice: number;
  totalPrice: number;
};

/** Costo de cada componente: los de lote (material, insumo de pintura) y los por unidad. */
export type ComponentCosts = {
  material: number;
  ownProcesses: number[];
  painting: { supply: number; laborPerUnit: number } | null;
  spareParts: number[];
};

/** Lo que llega para crear un ítem. Las listas de componentes llegan sin número: el ítem se los asigna. */
export type NewItemProps = {
  partId: number;
  description?: string;
  quantity?: number;
  deliveryDays?: number;
  documentIds?: string[];
  material?: Partial<MaterialData>;
  ownProcesses?: Partial<OwnProcessData>[];
  outsourcedProcesses?: Partial<OutsourcedProcessData>[];
  painting?: Partial<PaintingData> | null;
  spareParts?: Partial<SparePartData>[];
};

/** Lo que se puede cambiar de un ítem (D-95). `undefined` = no cambia. La pieza y el tipo no se modifican. */
export type ItemChanges = {
  description?: string;
  quantity?: number;
  deliveryDays?: number;
  documentIds?: string[];
  /** Cambian solo los campos que llegan. */
  material?: Partial<MaterialData>;
  /** Objeto: reemplaza la pintura completa. `null`: la quita. */
  painting?: Partial<PaintingData> | null;
  /** Lista completa que tiene que quedar: con `id` modifica, sin `id` agrega, el que no figura se elimina. */
  ownProcesses?: Partial<OwnProcessData>[];
  outsourcedProcesses?: Partial<OutsourcedProcessData>[];
  spareParts?: Partial<SparePartData>[];
};

type Numbered<T> = T & { id: number };

type ComponentLists = Pick<
  ItemChanges,
  'material' | 'ownProcesses' | 'outsourcedProcesses' | 'painting' | 'spareParts'
>;

const KIND_LABEL: Record<SupplierKind, string> = {
  MATERIAL: 'Material',
  PROCESS: 'Proceso',
  PAINT: 'Pintura',
  REPLACEMENT: 'Repuesto',
};

/**
 * Ítem de una cotización: una pieza individual con su material, procesos propios y tercerizados, pintura y
 * repuestos (CU-14.1, RN09 a RN25). Calcula sus costos y precios a partir de lo cargado, así que los importes
 * de lote no cambian cuando cambia la cantidad (RN32).
 */
export class QuoteItem {
  private constructor(
    private readonly _id: number | null,
    private readonly _partId: number,
    private _description: string,
    private _quantity: number,
    private _deliveryDays: number,
    private _documentIds: string[],
    private _material: MaterialData,
    private _ownProcesses: OwnProcess[],
    private _outsourcedProcesses: OutsourcedProcess[],
    private _painting: PaintingData | null,
    private _spareParts: SparePart[],
    private _discount: ItemDiscount | null,
    private _lastOwnProcessId: number,
    private _lastOutsourcedProcessId: number,
    private _lastSparePartId: number,
    private _agreedUnitPrice: number | null = null,
  ) {}

  /** Los registros del catálogo que usan los componentes que llegan, para resolverlos antes de crear o modificar. */
  static referencesOf(components: ComponentLists): CatalogReferences {
    const unique = (ids: (number | undefined)[]) => [...new Set(ids.filter((id): id is number => id !== undefined))];
    return {
      materialIds: unique([components.material?.materialId]),
      processTypeIds: unique((components.ownProcesses ?? []).map((process) => process.processTypeId)),
      supplierIds: unique(QuoteItem.supplierChecks(components).map((check) => check.id)),
    };
  }

  /**
   * Crea un ítem nuevo. Lo crea la cotización (`Quotation.registerItem`), que es quien lo contiene.
   * `catalog` trae los registros que usan los componentes, ya resueltos.
   */
  static create(props: NewItemProps, catalog: ItemCatalog): QuoteItem {
    const description = ItemRules.description(props.description);
    const quantity = ItemRules.quantity(props.quantity);
    const deliveryDays = ItemRules.deliveryDays(props.deliveryDays);
    if (!props.material) {
      throw new QuotingValidationError(
        'material',
        'El material es obligatorio: elegilo de la lista o registrá uno nuevo',
      );
    }
    const material = ItemRules.material('material', props.material);
    const ownProcesses = QuoteItem.number(
      (props.ownProcesses ?? []).map((data, i) => ItemRules.ownProcess(`ownProcesses[${i}]`, data)),
      0,
    );
    const outsourcedProcesses = QuoteItem.number(
      (props.outsourcedProcesses ?? []).map((data, i) =>
        ItemRules.outsourcedProcess(`outsourcedProcesses[${i}]`, data),
      ),
      0,
    );
    const painting = props.painting ? ItemRules.painting('painting', props.painting) : null;
    const spareParts = QuoteItem.number(
      (props.spareParts ?? []).map((data, i) => ItemRules.sparePart(`spareParts[${i}]`, data)),
      0,
    );
    QuoteItem.assertSuppliers(catalog, {
      material,
      outsourcedProcesses: outsourcedProcesses.items,
      painting: painting ?? undefined,
      spareParts: spareParts.items,
    });

    return new QuoteItem(
      null,
      props.partId,
      description,
      quantity,
      deliveryDays,
      [...(props.documentIds ?? [])],
      material,
      ownProcesses.items,
      outsourcedProcesses.items,
      painting,
      spareParts.items,
      null,
      ownProcesses.last,
      outsourcedProcesses.last,
      spareParts.last,
    );
  }

  /** Rehidrata desde la base, sin revalidar lo que ya está guardado. */
  static reconstruct(props: {
    id: number;
    partId: number;
    description: string;
    quantity: number;
    deliveryDays: number;
    documentIds: string[];
    material: MaterialData;
    ownProcesses: OwnProcess[];
    outsourcedProcesses: OutsourcedProcess[];
    painting: PaintingData | null;
    spareParts: SparePart[];
    discount: ItemDiscount | null;
    lastOwnProcessId: number;
    lastOutsourcedProcessId: number;
    lastSparePartId: number;
    /** El precio pactado en la orden de compra (RN34); `null` si el ítem no se adjudicó. */
    agreedUnitPrice?: number | null;
  }): QuoteItem {
    return new QuoteItem(
      props.id,
      props.partId,
      props.description,
      props.quantity,
      props.deliveryDays,
      [...props.documentIds],
      props.material,
      props.ownProcesses,
      props.outsourcedProcesses,
      props.painting,
      props.spareParts,
      props.discount,
      props.lastOwnProcessId,
      props.lastOutsourcedProcessId,
      props.lastSparePartId,
      props.agreedUnitPrice ?? null,
    );
  }

  /**
   * Modifica el ítem (CU-14.1, A17). Valida todo antes de asignar: si algo es inválido, el ítem queda como estaba.
   * Se invoca desde `Quotation.modifyItem`, que revisa antes que sea un borrador.
   */
  modify(changes: ItemChanges, catalog: ItemCatalog): void {
    const description =
      changes.description === undefined ? this._description : ItemRules.description(changes.description);
    const quantity = changes.quantity === undefined ? this._quantity : ItemRules.quantity(changes.quantity);
    const deliveryDays =
      changes.deliveryDays === undefined ? this._deliveryDays : ItemRules.deliveryDays(changes.deliveryDays);
    const material =
      changes.material === undefined
        ? this._material
        : ItemRules.material('material', { ...this._material, ...changes.material });
    const painting =
      changes.painting === undefined
        ? this._painting
        : changes.painting === null
          ? null
          : ItemRules.painting('painting', changes.painting);

    const own = QuoteItem.reconcile(
      'ownProcesses',
      'un proceso propio',
      this._ownProcesses,
      this._lastOwnProcessId,
      changes.ownProcesses,
      (path, data) => ItemRules.ownProcess(path, data),
    );
    const outsourced = QuoteItem.reconcile(
      'outsourcedProcesses',
      'un proceso tercerizado',
      this._outsourcedProcesses,
      this._lastOutsourcedProcessId,
      changes.outsourcedProcesses,
      (path, data) => ItemRules.outsourcedProcess(path, data),
    );
    const spare = QuoteItem.reconcile(
      'spareParts',
      'un repuesto',
      this._spareParts,
      this._lastSparePartId,
      changes.spareParts,
      (path, data) => ItemRules.sparePart(path, data),
    );

    QuoteItem.assertSuppliers(catalog, {
      material: changes.material?.supplierId === undefined ? undefined : material,
      outsourcedProcesses: changes.outsourcedProcesses === undefined ? undefined : outsourced.items,
      painting: changes.painting ? (painting ?? undefined) : undefined,
      spareParts: changes.spareParts === undefined ? undefined : spare.items,
    });

    this._description = description;
    this._quantity = quantity;
    this._deliveryDays = deliveryDays;
    this._material = material;
    this._painting = painting;
    this._ownProcesses = own.items;
    this._lastOwnProcessId = own.last;
    this._outsourcedProcesses = outsourced.items;
    this._lastOutsourcedProcessId = outsourced.last;
    this._spareParts = spare.items;
    this._lastSparePartId = spare.last;
    if (changes.documentIds !== undefined) {
      this._documentIds = [...changes.documentIds];
    }
  }

  /** Reemplaza el descuento propio; `null` lo quita. Se invoca desde `Quotation.applyCommercialConditions`. */
  applyDiscount(discount: ItemDiscount | null): void {
    this._discount = discount;
  }

  /** Costo de cada componente, redondeado (D-71). Los de lote no dependen de la cantidad del ítem. */
  componentCosts(): ComponentCosts {
    return {
      material: Money.of(this._material.unitPrice).times(this._material.quantity).toNumber(),
      ownProcesses: this._ownProcesses.map((p) => Money.of(p.hourlyRate).times(p.hoursPerUnit).toNumber()),
      painting: this._painting
        ? {
            supply: Money.of(this._painting.pricePerLiter).times(this._painting.liters).toNumber(),
            laborPerUnit: Money.of(this._painting.hourlyRate).times(this._painting.hoursPerUnit).toNumber(),
          }
        : null,
      spareParts: this._spareParts.map((p) => Money.of(p.unitPrice).times(p.quantityPerUnit).toNumber()),
    };
  }

  /** Costos y precios con el descuento general de la cotización y el propio del ítem. */
  price(generalDiscountPercentage: number | null): ItemPricing {
    const costs = this.componentCosts();
    const sum = (amounts: number[]) => amounts.reduce((total, amount) => total.plus(Money.of(amount)), Money.zero());
    const outsourcedCost = sum(this._outsourcedProcesses.map((p) => p.totalCost));

    const batchCost = Money.of(costs.material)
      .plus(outsourcedCost)
      .plus(Money.of(costs.painting?.supply ?? 0));
    const unitCost = sum(costs.ownProcesses)
      .plus(Money.of(costs.painting?.laborPerUnit ?? 0))
      .plus(sum(costs.spareParts));
    const totalCost = batchCost.plus(unitCost.times(this._quantity));

    const withGeneral = totalCost.withDiscount(generalDiscountPercentage);
    const withItem = withGeneral.withDiscount(this._discount?.percentage ?? null);
    const unitPrice = withItem.dividedBy(this._quantity);
    const grossUnitPrice = totalCost.dividedBy(this._quantity);

    return {
      batchCost: batchCost.toNumber(),
      unitCost: unitCost.toNumber(),
      totalCost: totalCost.toNumber(),
      generalDiscountAmount: totalCost.minus(withGeneral).toNumber(),
      itemDiscountAmount: withGeneral.minus(withItem).toNumber(),
      grossUnitPrice: grossUnitPrice.toNumber(),
      grossTotalPrice: grossUnitPrice.times(this._quantity).toNumber(),
      unitPrice: unitPrice.toNumber(),
      totalPrice: unitPrice.times(this._quantity).toNumber(),
    };
  }

  /** Copia del ítem ya guardado, con el id que le dio la base. */
  withId(id: number): QuoteItem {
    return QuoteItem.reconstruct({
      id,
      partId: this._partId,
      description: this._description,
      quantity: this._quantity,
      deliveryDays: this._deliveryDays,
      documentIds: this._documentIds,
      material: this._material,
      ownProcesses: this._ownProcesses,
      outsourcedProcesses: this._outsourcedProcesses,
      painting: this._painting,
      spareParts: this._spareParts,
      discount: this._discount,
      lastOwnProcessId: this._lastOwnProcessId,
      lastOutsourcedProcessId: this._lastOutsourcedProcessId,
      lastSparePartId: this._lastSparePartId,
      agreedUnitPrice: this._agreedUnitPrice,
    });
  }

  /**
   * Adjudica el ítem al precio pactado por unidad (RN33, RN34). Se invoca desde `Quotation.award`, que valida el
   * precio y el estado. El precio no se vuelve a modificar.
   */
  award(agreedUnitPrice: number): void {
    this._agreedUnitPrice = agreedUnitPrice;
  }

  isAwarded(): boolean {
    return this._agreedUnitPrice !== null;
  }

  /** Precio pactado por unidad; `null` si el ítem no se adjudicó. */
  getAgreedUnitPrice(): number | null {
    return this._agreedUnitPrice;
  }

  /** Precio pactado por la cantidad del ítem; `null` si el ítem no se adjudicó. */
  getAgreedTotalPrice(): number | null {
    return this._agreedUnitPrice === null ? null : Money.of(this._agreedUnitPrice).times(this._quantity).toNumber();
  }

  /**
   * Si el ítem tiene material cotizado, lo que decide el estado inicial de su orden de trabajo (RN37). Un ítem de una
   * sola pieza siempre lo tiene; con componentes habrá que mirar también los de todos los niveles.
   */
  hasMaterial(): boolean {
    return true;
  }

  getId(): number | null {
    return this._id;
  }
  getPartId(): number {
    return this._partId;
  }
  getDescription(): string {
    return this._description;
  }
  getQuantity(): number {
    return this._quantity;
  }
  getDeliveryDays(): number {
    return this._deliveryDays;
  }
  getDocumentIds(): string[] {
    return [...this._documentIds];
  }
  getMaterial(): MaterialData {
    return this._material;
  }
  getOwnProcesses(): OwnProcess[] {
    return [...this._ownProcesses];
  }
  getOutsourcedProcesses(): OutsourcedProcess[] {
    return [...this._outsourcedProcesses];
  }
  getPainting(): PaintingData | null {
    return this._painting;
  }
  getSpareParts(): SparePart[] {
    return [...this._spareParts];
  }
  getDiscount(): ItemDiscount | null {
    return this._discount;
  }
  getLastOwnProcessId(): number {
    return this._lastOwnProcessId;
  }
  getLastOutsourcedProcessId(): number {
    return this._lastOutsourcedProcessId;
  }
  getLastSparePartId(): number {
    return this._lastSparePartId;
  }

  /** Numera desde `last + 1`: los números dentro del ítem no se reutilizan (D-95). */
  private static number<T extends { id?: number }>(items: T[], last: number): { items: Numbered<T>[]; last: number } {
    let current = last;
    return { items: items.map((item) => ({ ...item, id: ++current })), last: current };
  }

  /** Aplica la lista completa que tiene que quedar. Sin lista, el componente no cambia. */
  private static reconcile<T extends { id?: number }>(
    path: string,
    noun: string,
    current: Numbered<T>[],
    last: number,
    incoming: Partial<T>[] | undefined,
    validate: (path: string, data: Partial<T>) => T,
  ): { items: Numbered<T>[]; last: number } {
    if (incoming === undefined) {
      return { items: current, last };
    }
    let counter = last;
    const items = incoming.map((data, index) => {
      const itemPath = `${path}[${index}]`;
      if (data.id === undefined) {
        return { ...validate(itemPath, data), id: ++counter };
      }
      if (!current.some((existing) => existing.id === data.id)) {
        throw new QuotingValidationError(`${itemPath}.id`, `El ítem no tiene ${noun} con ese número.`);
      }
      return { ...validate(itemPath, data), id: data.id };
    });
    return { items, last: counter };
  }

  /** Cada proveedor que usan los componentes, con el tipo que le corresponde y el campo donde se informa. */
  private static supplierChecks(components: ComponentLists): { id: number; kind: SupplierKind; path: string }[] {
    const checks: { id: number | undefined; kind: SupplierKind; path: string }[] = [
      { id: components.material?.supplierId, kind: 'MATERIAL', path: 'material.supplierId' },
      ...(components.outsourcedProcesses ?? []).map((process, i) => ({
        id: process.supplierId,
        kind: 'PROCESS' as const,
        path: `outsourcedProcesses[${i}].supplierId`,
      })),
      { id: components.painting?.supplierId, kind: 'PAINT', path: 'painting.supplierId' },
      ...(components.spareParts ?? []).map((part, i) => ({
        id: part.supplierId,
        kind: 'REPLACEMENT' as const,
        path: `spareParts[${i}].supplierId`,
      })),
    ];
    return checks.filter((check): check is { id: number; kind: SupplierKind; path: string } => check.id !== undefined);
  }

  /** Cada proveedor tiene que estar activo y ser del tipo del componente (RN19, RN20, RN22). */
  private static assertSuppliers(catalog: ItemCatalog, components: ComponentLists): void {
    for (const { id, kind, path } of QuoteItem.supplierChecks(components)) {
      const supplier = catalog.suppliers.find((candidate) => candidate.id === id);
      if (!supplier) {
        throw new SupplierNotFound(id);
      }
      if (!supplier.active) {
        throw new QuotingValidationError(path, 'El proveedor está dado de baja.');
      }
      if (supplier.kind !== kind) {
        throw new QuotingValidationError(path, `El proveedor no es de tipo ${KIND_LABEL[kind]}.`);
      }
    }
  }
}
