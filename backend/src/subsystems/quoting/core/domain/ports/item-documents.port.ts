/**
 * Un archivo del ítem tal como lo informa quien lo guarda. `quoting` solo conoce su id y lo reenvía sin leer el
 * resto de sus campos.
 */
export type ItemDocument = { readonly id: string } & Readonly<Record<string, unknown>>;

/** Los archivos de la solicitud que usa un ítem. Quien los guarda es otro subsistema (`files`). */
export abstract class ItemDocuments {
  /**
   * Deja los archivos asociados a la pieza del ítem. Rechaza los que no existan, no sean de la solicitud o sean de
   * otra pieza. Devuelve los archivos, en el orden pedido.
   */
  abstract attach(input: { documentIds: string[]; quoteRequestId: number; partId: number }): Promise<ItemDocument[]>;
  abstract describe(documentIds: string[]): Promise<ItemDocument[]>;
}
