import { Money } from '../value-objects/money.vo';
import { ItemRules } from '../item-rules';
import {
  ItemType,
  MaterialData,
  OwnProcessData,
  OutsourcedProcessData,
  PaintingData,
  SparePartData,
} from '../value-objects/item-components.vo';
import { SupplierNotFound } from '../errors/supplier-not-found.error';
import { QuotingValidationError } from '../errors/quoting-validation.error';
import { AssemblyWithoutComponents } from '../errors/assembly-without-components.error';
import { ItemWithoutCost } from '../errors/item-without-cost.error';
import { CatalogReferences, ItemCatalog, SupplierKind } from '../ports/catalog-directory.port';

/** Campo donde se informa un material dado de baja. Provisorio: el contrato todavía no lo define. */
const INACTIVE_MATERIAL_FIELD = 'material.materialId';
const MATERIAL_REQUIRED = 'El material es obligatorio: elegilo de la lista o registrá uno nuevo';

export type OwnProcess = OwnProcessData & { id: number };
export type OutsourcedProcess = OutsourcedProcessData & { id: number };
export type SparePart = SparePartData & { id: number };
export type ItemDiscount = { percentage: number; reason: string };

/** Costos del ítem para una cantidad dada, redondeados a dos decimales (D-71, RN24). */
export type ItemCosts = {
  batchCost: number;
  unitCost: number;
  ownCost: number;
  componentsCost: number;
  totalCost: number;
};

/** Costos y precios de un ítem de primer nivel (D-71, RN23 a RN27). */
export type ItemPricing = ItemCosts & {
  generalDiscountAmount: number;
  itemDiscountAmount: number;
  grossUnitPrice: number;
  grossTotalPrice: number;
  unitPrice: number;
  totalPrice: number;
};

/** Costo de cada partida: las de lote (material, insumo de pintura) y las por unidad. */
export type LineCosts = {
  material: number;
  ownProcesses: number[];
  painting: { supply: number; laborPerUnit: number } | null;
  spareParts: number[];
};

/** Lo que llega de un ítem nuevo, en cualquier nivel. Las partidas llegan sin número: el ítem se los asigna. */
type NewItemData = {
  partId: number;
  /** Sin valor, es una pieza individual. */
  type?: ItemType;
  description?: string;
  documentIds?: string[];
  material?: Partial<MaterialData> | null;
  ownProcesses?: Partial<OwnProcessData>[];
  outsourcedProcesses?: Partial<OutsourcedProcessData>[];
  painting?: Partial<PaintingData> | null;
  spareParts?: Partial<SparePartData>[];
};

/** Un componente nuevo: no tiene cantidad ni plazo propios. */
export type NewComponentProps = NewItemData & {
  quantityPerAssembly?: number;
  components?: NewComponentProps[];
};

/** Lo que llega para crear un ítem de primer nivel. */
export type NewItemProps = NewItemData & {
  quantity?: number;
  deliveryDays?: number;
  components?: NewComponentProps[];
};

/** Lo que se puede cambiar de un ítem (D-95). `undefined` = no cambia. La pieza y el tipo no se modifican. */
export type ItemChanges = {
  description?: string;
  quantity?: number;
  deliveryDays?: number;
  documentIds?: string[];
  /** Cambian solo los campos que llegan. `null` lo quita: solo en un conjunto o una reparación. */
  material?: Partial<MaterialData> | null;
  /** Objeto: cambian solo los campos que llegan. `null`: la quita. */
  painting?: Partial<PaintingData> | null;
  /** Lista completa que tiene que quedar: con `id` modifica, sin `id` agrega, el que no figura se elimina. */
  ownProcesses?: Partial<OwnProcessData>[];
  outsourcedProcesses?: Partial<OutsourcedProcessData>[];
  spareParts?: Partial<SparePartData>[];
  /** Lista completa de componentes que tienen que quedar (D-107). */
  components?: ComponentChanges[];
};

/** Los cambios de un componente que ya existe. */
export type ExistingComponentChanges = Omit<ItemChanges, 'quantity' | 'deliveryDays'> & {
  id: number;
  quantityPerAssembly?: number;
};

/** Con `id` modifica ese componente; sin `id` es uno nuevo, con la forma del alta. */
export type ComponentChanges = ExistingComponentChanges | (NewComponentProps & { id?: undefined });

type Numbered<T> = T & { id: number };

type CostLines = Pick<ItemChanges, 'material' | 'ownProcesses' | 'outsourcedProcesses' | 'painting' | 'spareParts'>;

/** Lo que llega de un ítem y sus componentes, para saber qué registros del catálogo y qué archivos usa el árbol. */
type ReferencedData = CostLines & { documentIds?: string[]; components?: ReferencedData[] };

/** Los archivos que llegan para un ítem del árbol, con su pieza y la ruta donde se informa un rechazo. */
export type ItemFiles = { path: string; partId: number; documentIds: string[] };

/** Lo que un cambio dice del material de un ítem y de sus componentes. */
type MaterialChanges = { id?: number; material?: object | null; components?: MaterialChanges[] };

/** Un ítem nuevo cuya pieza ya se registró, con sus componentes. */
type FiledData = { partId?: number; documentIds?: string[]; components?: FiledData[] };

type ItemState = {
  id: number | null;
  partId: number;
  type: ItemType;
  description: string;
  /** En un componente es la cantidad por conjunto. */
  quantity: number;
  /** Un componente no tiene plazo propio. */
  deliveryDays: number | null;
  documentIds: string[];
  material: MaterialData | null;
  ownProcesses: OwnProcess[];
  outsourcedProcesses: OutsourcedProcess[];
  painting: PaintingData | null;
  spareParts: SparePart[];
  discount: ItemDiscount | null;
  lastOwnProcessId: number;
  lastOutsourcedProcessId: number;
  lastSparePartId: number;
  /** El precio pactado en la orden de compra (RN34); `null` si no se adjudicó. Un componente nunca lo tiene. */
  agreedUnitPrice: number | null;
  components: QuoteItem[];
};

const KIND_LABEL: Record<SupplierKind, string> = {
  MATERIAL: 'Material',
  PROCESS: 'Proceso',
  PAINT: 'Pintura',
  REPLACEMENT: 'Repuesto',
};

/**
 * Ítem de una cotización (CU-14.1 y CU-14.2, RN09 a RN25): una pieza con su material, procesos propios y
 * tercerizados, pintura y repuestos. Un conjunto o una reparación tienen además componentes, que son ítems, sin
 * límite de profundidad. Calcula sus costos y precios a partir de lo cargado, así que los importes de lote no cambian
 * cuando cambia la cantidad (RN32).
 */
export class QuoteItem {
  private constructor(private state: ItemState) {}

  /** Los registros del catálogo que usa el ítem con sus componentes, para resolverlos antes de crear o modificar. */
  static referencesOf(item: ReferencedData): CatalogReferences {
    const tree = QuoteItem.flatten(item);
    const unique = (ids: (number | undefined)[]) => [...new Set(ids.filter((id): id is number => id !== undefined))];
    return {
      materialIds: unique(tree.map((data) => data.material?.materialId)),
      processTypeIds: unique(tree.flatMap((data) => (data.ownProcesses ?? []).map((process) => process.processTypeId))),
      supplierIds: unique(tree.flatMap((data) => QuoteItem.supplierChecks(data).map((check) => check.id))),
    };
  }

  /** Los archivos que llegan en el ítem y en sus componentes, sin repetir. */
  static documentIdsOf(item: ReferencedData): string[] {
    return [...new Set(QuoteItem.flatten(item).flatMap((data) => data.documentIds ?? []))];
  }

  /** La pieza y los archivos de cada ítem de un árbol nuevo, cada uno antes que sus componentes. */
  static filesOf(item: FiledData, path = ''): ItemFiles[] {
    return [
      { path, partId: item.partId as number, documentIds: item.documentIds ?? [] },
      ...(item.components ?? []).flatMap((component, i) => QuoteItem.filesOf(component, QuoteItem.childPath(path, i))),
    ];
  }

  /**
   * Crea un ítem nuevo con sus componentes. Lo crea la cotización (`Quotation.registerItem`), que es quien lo
   * contiene. `catalog` trae los registros que usa el árbol, ya resueltos.
   */
  static create(props: NewItemProps, catalog: ItemCatalog): QuoteItem {
    const item = QuoteItem.build(
      props,
      ItemRules.quantity(props.quantity),
      ItemRules.deliveryDays(props.deliveryDays),
      catalog,
    );
    item.assertHasComponents();
    item.assertHasCost();
    return item;
  }

  /** Rehidrata desde la base, sin revalidar lo que ya está guardado. */
  static reconstruct(
    props: Omit<ItemState, 'id' | 'type' | 'agreedUnitPrice' | 'components'> & {
      id: number;
      type?: ItemType;
      agreedUnitPrice?: number | null;
      components?: QuoteItem[];
    },
  ): QuoteItem {
    return new QuoteItem({
      ...props,
      type: props.type ?? 'SINGLE_PART',
      agreedUnitPrice: props.agreedUnitPrice ?? null,
      documentIds: [...props.documentIds],
      components: [...(props.components ?? [])],
    });
  }

  /**
   * Modifica el ítem y sus componentes (CU-14.1, A17; CU-14.2, A3 y A4). Arma el árbol que resultaría, lo valida y
   * recién entonces lo asigna: si algo es inválido, el ítem queda como estaba. Se invoca desde `Quotation.modifyItem`,
   * que revisa antes que sea un borrador.
   */
  modify(changes: ItemChanges, catalog: ItemCatalog): void {
    const next = this.changed(changes, catalog);
    next.assertHasComponents();
    next.assertHasCost();
    this.state = next.state;
  }

  /** Reemplaza el descuento propio; `null` lo quita. Se invoca desde `Quotation.applyCommercialConditions`. */
  applyDiscount(discount: ItemDiscount | null): void {
    this.state = { ...this.state, discount };
  }

  /** Costo de cada partida propia, redondeado (D-71). Las de lote no dependen de la cantidad del ítem. */
  lineCosts(): LineCosts {
    const { material, ownProcesses, painting, spareParts } = this.state;
    return {
      material: material ? Money.of(material.unitPrice).times(material.quantity).toNumber() : 0,
      ownProcesses: ownProcesses.map((p) => Money.of(p.hourlyRate).times(p.hoursPerUnit).toNumber()),
      painting: painting
        ? {
            supply: Money.of(painting.pricePerLiter).times(painting.liters).toNumber(),
            laborPerUnit: Money.of(painting.hourlyRate).times(painting.hoursPerUnit).toNumber(),
          }
        : null,
      spareParts: spareParts.map((p) => Money.of(p.unitPrice).times(p.quantityPerUnit).toNumber()),
    };
  }

  /**
   * Costos para `quantity` unidades: la cantidad del ítem de primer nivel o la cantidad efectiva del componente
   * (RN46). El costo de los componentes se suma al del ítem, en todos los niveles.
   */
  costs(quantity: number): ItemCosts {
    const lines = this.lineCosts();
    const batchCost = Money.of(lines.material)
      .plus(QuoteItem.sum(this.state.outsourcedProcesses.map((p) => p.totalCost)))
      .plus(Money.of(lines.painting?.supply ?? 0));
    const unitCost = QuoteItem.sum(lines.ownProcesses)
      .plus(Money.of(lines.painting?.laborPerUnit ?? 0))
      .plus(QuoteItem.sum(lines.spareParts));
    const ownCost = batchCost.plus(unitCost.times(quantity));
    const componentsCost = QuoteItem.sum(
      this.state.components.map((component) => component.costs(component.effectiveQuantity(quantity)).totalCost),
    );
    return {
      batchCost: batchCost.toNumber(),
      unitCost: unitCost.toNumber(),
      ownCost: ownCost.toNumber(),
      componentsCost: componentsCost.toNumber(),
      totalCost: ownCost.plus(componentsCost).toNumber(),
    };
  }

  /** Cantidad efectiva de un componente: la cantidad por conjunto por la del ítem que lo contiene (RN46). */
  effectiveQuantity(containerQuantity: number): number {
    return this.state.quantity * containerQuantity;
  }

  /**
   * Costos y precios de un ítem de primer nivel con el descuento general de la cotización y el propio. Los
   * componentes no tienen precio: su costo ya está en el total.
   */
  price(generalDiscountPercentage: number | null): ItemPricing {
    const { quantity, discount } = this.state;
    const costs = this.costs(quantity);
    const totalCost = Money.of(costs.totalCost);

    const withGeneral = totalCost.withDiscount(generalDiscountPercentage);
    const withItem = withGeneral.withDiscount(discount?.percentage ?? null);
    const unitPrice = withItem.dividedBy(quantity);
    const grossUnitPrice = totalCost.dividedBy(quantity);

    return {
      ...costs,
      generalDiscountAmount: totalCost.minus(withGeneral).toNumber(),
      itemDiscountAmount: withGeneral.minus(withItem).toNumber(),
      grossUnitPrice: grossUnitPrice.toNumber(),
      grossTotalPrice: grossUnitPrice.times(quantity).toNumber(),
      unitPrice: unitPrice.toNumber(),
      totalPrice: unitPrice.times(quantity).toNumber(),
    };
  }

  /**
   * Rechaza quitar el material de una pieza individual, del ítem o de un componente. El contrato lo pone entre los
   * chequeos de forma, pero el tipo solo se conoce con el ítem leído: se revisa apenas se lee, antes de los `409`.
   */
  assertKeepsRequiredMaterial(changes: MaterialChanges, path = ''): void {
    if (changes.material === null && this.state.type === 'SINGLE_PART') {
      throw new QuotingValidationError(path ? `${path}.material` : 'material', MATERIAL_REQUIRED);
    }
    changes.components?.forEach((data, i) => {
      this.state.components
        .find((component) => component.state.id === data.id)
        ?.assertKeepsRequiredMaterial(data, QuoteItem.childPath(path, i));
    });
  }

  /**
   * El árbol que quedaría con estos cambios, sin validarlos: por cada ítem, su pieza y los archivos que llegan. Los
   * archivos se vinculan antes de aplicar los cambios y contra las piezas de ese árbol (D-106, DOC-54).
   */
  filesAfter(changes: ItemChanges, path = ''): ItemFiles[] {
    const own = { path, partId: this.state.partId, documentIds: changes.documentIds ?? [] };
    if (changes.components === undefined) {
      return [own, ...this.state.components.flatMap((component) => component.filesAfter({}, path))];
    }
    const components = changes.components.flatMap((data, i) => {
      const at = QuoteItem.childPath(path, i);
      if (data.id === undefined) {
        return QuoteItem.filesOf(data, at);
      }
      return this.state.components.find((component) => component.state.id === data.id)?.filesAfter(data, at) ?? [];
    });
    return [own, ...components];
  }

  /** Las piezas del árbol, sin repetir. */
  partIds(): number[] {
    return [...new Set(this.tree().map((item) => item.state.partId))];
  }

  /** El ítem y todos sus componentes, en cualquier nivel, cada uno antes que los suyos. */
  tree(): QuoteItem[] {
    return [this, ...this.state.components.flatMap((component) => component.tree())];
  }

  /** Copia del ítem ya guardado, con el id que le dio la base. */
  withId(id: number): QuoteItem {
    return new QuoteItem({ ...this.state, id });
  }

  /** El ítem con un id en cada ítem del árbol que todavía no lo tiene: lo da `nextId`. */
  withIds(nextId: () => number): QuoteItem {
    if (this.tree().every((item) => item.state.id !== null)) {
      return this;
    }
    const id = this.state.id ?? nextId();
    const components = this.state.components.map((component) => component.withIds(nextId));
    return new QuoteItem({ ...this.state, id, components });
  }

  /**
   * Adjudica el ítem al precio pactado por unidad (RN33, RN34). Se invoca desde `Quotation.award`, que valida el
   * precio y el estado. El precio no se vuelve a modificar.
   */
  award(agreedUnitPrice: number): void {
    this.state = { ...this.state, agreedUnitPrice };
  }

  isAwarded(): boolean {
    return this.state.agreedUnitPrice !== null;
  }

  /** Precio pactado por unidad; `null` si el ítem no se adjudicó. */
  getAgreedUnitPrice(): number | null {
    return this.state.agreedUnitPrice;
  }

  /** Precio pactado por la cantidad del ítem; `null` si el ítem no se adjudicó. */
  getAgreedTotalPrice(): number | null {
    return this.state.agreedUnitPrice === null
      ? null
      : Money.of(this.state.agreedUnitPrice).times(this.state.quantity).toNumber();
  }

  /**
   * Si el ítem tiene material cotizado, lo que decide el estado inicial de su orden de trabajo (RN37). Un ítem de una
   * sola pieza siempre lo tiene; con componentes habrá que mirar también los de todos los niveles.
   */
  hasMaterial(): boolean {
    return true;
  }

  getId(): number | null {
    return this.state.id;
  }
  getPartId(): number {
    return this.state.partId;
  }
  getType(): ItemType {
    return this.state.type;
  }
  getDescription(): string {
    return this.state.description;
  }
  /** En un componente es la cantidad por conjunto. */
  getQuantity(): number {
    return this.state.quantity;
  }
  /** `null` en un componente. */
  getDeliveryDays(): number | null {
    return this.state.deliveryDays;
  }
  getDocumentIds(): string[] {
    return [...this.state.documentIds];
  }
  getMaterial(): MaterialData | null {
    return this.state.material;
  }
  getOwnProcesses(): OwnProcess[] {
    return [...this.state.ownProcesses];
  }
  getOutsourcedProcesses(): OutsourcedProcess[] {
    return [...this.state.outsourcedProcesses];
  }
  getPainting(): PaintingData | null {
    return this.state.painting;
  }
  getSpareParts(): SparePart[] {
    return [...this.state.spareParts];
  }
  getDiscount(): ItemDiscount | null {
    return this.state.discount;
  }
  getLastOwnProcessId(): number {
    return this.state.lastOwnProcessId;
  }
  getLastOutsourcedProcessId(): number {
    return this.state.lastOutsourcedProcessId;
  }
  getLastSparePartId(): number {
    return this.state.lastSparePartId;
  }
  getComponents(): QuoteItem[] {
    return [...this.state.components];
  }

  private static createComponent(props: NewComponentProps, catalog: ItemCatalog): QuoteItem {
    return QuoteItem.build(props, ItemRules.quantityPerAssembly(props.quantityPerAssembly), null, catalog);
  }

  /** Valida los datos propios y arma los componentes. Las reglas del árbol completo las revisa quien lo llama. */
  private static build(
    props: NewItemProps | NewComponentProps,
    quantity: number,
    deliveryDays: number | null,
    catalog: ItemCatalog,
  ): QuoteItem {
    const type = ItemRules.type(props.type ?? 'SINGLE_PART');
    const description = ItemRules.description(props.description);
    if (!props.material && type === 'SINGLE_PART') {
      throw new QuotingValidationError('material', MATERIAL_REQUIRED);
    }
    const material = props.material ? ItemRules.material('material', props.material) : null;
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
    if (material) {
      QuoteItem.assertMaterialActive(catalog, material.materialId);
    }
    QuoteItem.assertSuppliers(catalog, {
      material: material ?? undefined,
      outsourcedProcesses: outsourcedProcesses.items,
      painting: painting ?? undefined,
      spareParts: spareParts.items,
    });
    if (props.components?.length) {
      QuoteItem.assertAdmitsComponents(type);
    }
    const components = (props.components ?? []).map((data, i) =>
      QuoteItem.within(`components[${i}]`, () => QuoteItem.createComponent(data, catalog)),
    );

    return new QuoteItem({
      id: null,
      partId: props.partId,
      type,
      description,
      quantity,
      deliveryDays,
      documentIds: [...(props.documentIds ?? [])],
      material,
      ownProcesses: ownProcesses.items,
      outsourcedProcesses: outsourcedProcesses.items,
      painting,
      spareParts: spareParts.items,
      discount: null,
      lastOwnProcessId: ownProcesses.last,
      lastOutsourcedProcessId: outsourcedProcesses.last,
      lastSparePartId: spareParts.last,
      agreedUnitPrice: null,
      components,
    });
  }

  /** El ítem con los cambios aplicados, sin tocar este. */
  private changed(changes: ItemChanges & { quantityPerAssembly?: number }, catalog: ItemCatalog): QuoteItem {
    const current = this.state;
    const isComponent = current.deliveryDays === null;

    const description =
      changes.description === undefined ? current.description : ItemRules.description(changes.description);
    let quantity = current.quantity;
    if (isComponent && changes.quantityPerAssembly !== undefined) {
      quantity = ItemRules.quantityPerAssembly(changes.quantityPerAssembly);
    } else if (!isComponent && changes.quantity !== undefined) {
      quantity = ItemRules.quantity(changes.quantity);
    }
    const deliveryDays =
      isComponent || changes.deliveryDays === undefined
        ? current.deliveryDays
        : ItemRules.deliveryDays(changes.deliveryDays);
    const material = this.changedMaterial(changes.material);
    let painting = current.painting;
    if (changes.painting !== undefined) {
      painting =
        changes.painting === null ? null : ItemRules.painting('painting', { ...current.painting, ...changes.painting });
    }

    const own = QuoteItem.reconcile(
      'ownProcesses',
      'un proceso propio',
      current.ownProcesses,
      current.lastOwnProcessId,
      changes.ownProcesses,
      (path, data) => ItemRules.ownProcess(path, data),
    );
    const outsourced = QuoteItem.reconcile(
      'outsourcedProcesses',
      'un proceso tercerizado',
      current.outsourcedProcesses,
      current.lastOutsourcedProcessId,
      changes.outsourcedProcesses,
      (path, data) => ItemRules.outsourcedProcess(path, data),
    );
    const spare = QuoteItem.reconcile(
      'spareParts',
      'un repuesto',
      current.spareParts,
      current.lastSparePartId,
      changes.spareParts,
      (path, data) => ItemRules.sparePart(path, data),
    );

    const newMaterialId = changes.material?.materialId;
    if (material && newMaterialId !== undefined && newMaterialId !== current.material?.materialId) {
      QuoteItem.assertMaterialActive(catalog, material.materialId);
    }
    // Solo se revisan los proveedores que llegan: son los únicos que se resolvieron en el catálogo.
    QuoteItem.assertSuppliers(catalog, {
      material: changes.material?.supplierId === undefined ? undefined : (material ?? undefined),
      outsourcedProcesses: changes.outsourcedProcesses === undefined ? undefined : outsourced.items,
      painting: changes.painting?.supplierId === undefined ? undefined : (painting ?? undefined),
      spareParts: changes.spareParts === undefined ? undefined : spare.items,
    });
    const components = this.changedComponents(changes.components, catalog);

    return new QuoteItem({
      ...current,
      description,
      quantity,
      deliveryDays,
      documentIds: [...(changes.documentIds ?? current.documentIds)],
      material,
      painting,
      ownProcesses: own.items,
      lastOwnProcessId: own.last,
      outsourcedProcesses: outsourced.items,
      lastOutsourcedProcessId: outsourced.last,
      spareParts: spare.items,
      lastSparePartId: spare.last,
      components,
    });
  }

  private changedMaterial(incoming: Partial<MaterialData> | null | undefined): MaterialData | null {
    if (incoming === undefined) {
      return this.state.material;
    }
    if (incoming === null) {
      if (this.state.type === 'SINGLE_PART') {
        throw new QuotingValidationError('material', MATERIAL_REQUIRED);
      }
      return null;
    }
    return ItemRules.material('material', { ...this.state.material, ...incoming });
  }

  /** Aplica la lista completa de componentes que tienen que quedar. Sin lista, no cambian. */
  private changedComponents(incoming: ComponentChanges[] | undefined, catalog: ItemCatalog): QuoteItem[] {
    if (incoming === undefined) {
      return this.state.components;
    }
    QuoteItem.assertAdmitsComponents(this.state.type);
    const listed = new Set<number>();
    return incoming.map((data, i) =>
      QuoteItem.within(`components[${i}]`, () => {
        if (data.id === undefined) {
          return QuoteItem.createComponent(data, catalog);
        }
        const current = this.state.components.find((component) => component.state.id === data.id);
        if (!current) {
          throw new QuotingValidationError('id', 'El conjunto no tiene un componente con ese identificador.');
        }
        if (listed.has(data.id)) {
          throw new QuotingValidationError('id', 'Cada componente figura una sola vez.');
        }
        listed.add(data.id);
        return current.changed(data, catalog);
      }),
    );
  }

  private assertHasComponents(): void {
    if (this.tree().some((item) => item.state.type !== 'SINGLE_PART' && item.state.components.length === 0)) {
      throw new AssemblyWithoutComponents();
    }
  }

  private assertHasCost(): void {
    // Que el total dé cero no depende de la cantidad: alcanza con calcularlo para una unidad.
    if (this.tree().some((item) => item.costs(1).totalCost === 0)) {
      throw new ItemWithoutCost();
    }
  }

  private static assertAdmitsComponents(type: ItemType): void {
    if (type === 'SINGLE_PART') {
      throw new QuotingValidationError('components', 'Una pieza individual no tiene componentes');
    }
  }

  /** Informa dentro de `path` los errores de validación de lo que se ejecuta. */
  private static within<T>(path: string, run: () => T): T {
    try {
      return run();
    } catch (error) {
      if (error instanceof QuotingValidationError) {
        throw error.within(path);
      }
      throw error;
    }
  }

  private static childPath(path: string, index: number): string {
    return path ? `${path}.components[${index}]` : `components[${index}]`;
  }

  private static flatten(data: ReferencedData): ReferencedData[] {
    return [data, ...(data.components ?? []).flatMap((component) => QuoteItem.flatten(component))];
  }

  private static sum(amounts: number[]): Money {
    return amounts.reduce((total, amount) => total.plus(Money.of(amount)), Money.zero());
  }

  /** Numera desde `last + 1`: los números dentro del ítem no se reutilizan (D-95). */
  private static number<T extends { id?: number }>(items: T[], last: number): { items: Numbered<T>[]; last: number } {
    let current = last;
    return { items: items.map((item) => ({ ...item, id: ++current })), last: current };
  }

  /** Aplica la lista completa que tiene que quedar. Sin lista, las partidas no cambian. */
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

  /** Cada proveedor que usan las partidas, con el tipo que le corresponde y el campo donde se informa. */
  private static supplierChecks(lines: CostLines): { id: number; kind: SupplierKind; path: string }[] {
    const checks: { id: number | undefined; kind: SupplierKind; path: string }[] = [
      { id: lines.material?.supplierId, kind: 'MATERIAL', path: 'material.supplierId' },
      ...(lines.outsourcedProcesses ?? []).map((process, i) => ({
        id: process.supplierId,
        kind: 'PROCESS' as const,
        path: `outsourcedProcesses[${i}].supplierId`,
      })),
      { id: lines.painting?.supplierId, kind: 'PAINT', path: 'painting.supplierId' },
      ...(lines.spareParts ?? []).map((part, i) => ({
        id: part.supplierId,
        kind: 'REPLACEMENT' as const,
        path: `spareParts[${i}].supplierId`,
      })),
    ];
    return checks.filter((check): check is { id: number; kind: SupplierKind; path: string } => check.id !== undefined);
  }

  /**
   * El material tiene que estar activo: uno dado de baja sigue existiendo (no es `MATERIAL_NOT_FOUND`), pero no se
   * puede elegir para un ítem (CU-17, escenario 12). El `field` es provisorio hasta que el contrato lo defina.
   */
  private static assertMaterialActive(catalog: ItemCatalog, materialId: number): void {
    const material = catalog.materials.find((candidate) => candidate.id === materialId);
    if (material && !material.active) {
      throw new QuotingValidationError(INACTIVE_MATERIAL_FIELD, 'El material está dado de baja.');
    }
  }

  /** Cada proveedor tiene que estar activo y ser del tipo de la partida (RN19, RN20, RN22). */
  private static assertSuppliers(catalog: ItemCatalog, lines: CostLines): void {
    for (const { id, kind, path } of QuoteItem.supplierChecks(lines)) {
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
