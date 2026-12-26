/**
 * Un archivo del ítem tal como lo informa quien lo guarda. `quoting` solo conoce su id y lo reenvía sin leer el
 * resto de sus campos.
 */
export type ItemDocument = { readonly id: string } & Readonly<Record<string, unknown>>;

/** Los archivos de la solicitud que usa un ítem. Quien los guarda es otro subsistema (`files`). */
export abstract class ItemDocuments {
  /** Comprueba que todos existan. Lanza `DocumentNotFound` con el primero que no. */
  abstract assertExist(documentIds: string[]): Promise<void>;
  /**
   * Deja los archivos asociados a la pieza del ítem. Rechaza los que no existan, no sean de la solicitud o sean de
   * una pieza que no es del árbol del ítem (`treePartIds`, que incluye `partId`). Se llama con la transacción abierta:
   * no puede salir del proceso (no firma URLs).
   */
  abstract attach(input: {
    documentIds: string[];
    quoteRequestId: number;
    partId: number;
    treePartIds: number[];
  }): Promise<void>;
  abstract describe(documentIds: string[]): Promise<ItemDocument[]>;
}
