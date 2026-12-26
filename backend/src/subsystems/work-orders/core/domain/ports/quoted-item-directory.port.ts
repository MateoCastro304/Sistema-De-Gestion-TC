/** Lo que la consulta de órdenes de trabajo muestra del ítem cotizado, sin importes. */
export type QuotedItemSummary = {
  itemId: number;
  description: string;
  quantity: number;
  quotation: { id: number; code: string; itemId: number; itemPosition: number };
  factory: { id: string; legalName: string; code: string };
  manager: { factoryId: string; id: string; firstName: string; lastName: string | null };
  part: {
    id: number;
    drawingNumber: string | null;
    revision: string | null;
    variant: string | null;
    internalCode: string | null;
    name: string;
  };
};

export type PlannedStep = {
  position: number;
  kind: 'MATERIAL' | 'OWN_PROCESS' | 'OUTSOURCED_PROCESS' | 'PAINTING' | 'SPARE_PART';
  componentPath: string[];
  name: string;
  description: string | null;
  hoursPerUnit: number | null;
  quantity: number | null;
  unit: 'KG' | 'M' | null;
  supplier: { id: number; legalName: string } | null;
};

/** Un archivo del ítem. Solo se reenvía: sus demás campos son de quien lo guarda. */
export type QuotedItemDocument = { readonly id: string; readonly componentPath: string[] } & Readonly<
  Record<string, unknown>
>;

export type QuotedItemDetail = QuotedItemSummary & {
  itemType: 'SINGLE_PART' | 'ASSEMBLY' | 'REPAIR';
  componentCount: number;
  deliveryDays: number;
  plannedSteps: PlannedStep[];
  documents: QuotedItemDocument[];
};

/** Los ítems cotizados de los que salen las órdenes de trabajo. Son de otro subsistema (`quoting`). */
export abstract class QuotedItemDirectory {
  /** Ids de los ítems cuya descripción contiene el texto, sin distinguir mayúsculas ni acentos. */
  abstract findIdsByDescription(text: string): Promise<number[]>;
  abstract summaries(itemIds: number[]): Promise<QuotedItemSummary[]>;
  abstract detail(itemId: number): Promise<QuotedItemDetail>;
}
