import { ComponentRejection } from '../domain/errors/component-rejection.error';
import { ItemFiles } from '../domain/entities/quote-item.entity';
import { ItemDocuments } from '../domain/ports/item-documents.port';
import { PartDirectory, PartSelection } from '../domain/ports/part-directory.port';
import { QuotationRepository } from '../domain/ports/quotation.repository';
import { NewPartKey } from '../domain/value-objects/new-part-key.vo';

/** Un ítem tal como llega: si es nuevo declara su pieza (`part`); sus componentes, igual. */
type DeclaringNode = { id?: number; part?: PartSelection; partId?: number; components?: DeclaringNode[] };

type Declaration = { node: DeclaringNode; part: PartSelection; path: string };

/** `assertAccepted` informa lo que quedó rechazado por su contenido. */
export type Deferred = { assertAccepted: () => void };

/** El árbol con el `partId` de cada ítem nuevo. */
export type RegisteredParts<T> = Deferred & { tree: T };

/**
 * Lo que un árbol de ítems necesita de las piezas y los archivos, que son de otros subsistemas. Lo comparten los casos
 * de uso de ítems.
 */
export class ItemPartsAndFiles {
  /**
   * Registra las piezas que declaran los ítems nuevos del árbol y devuelve una copia con el `partId` de cada uno.
   * Primero las que ya existen, así un `404` se informa antes que un `409` de una nueva. Una misma pieza nueva
   * declarada dos veces se registra una sola (RN47).
   * Una pieza rechazada por su contenido queda pendiente.
   */
  static async register<T extends object>(
    parts: PartDirectory,
    owner: { factoryId: number; userId: number },
    root: T,
  ): Promise<RegisteredParts<T>> {
    const declarations = ItemPartsAndFiles.declarations(root, '');
    declarations.sort((a, b) => Number(a.part.mode !== 'EXISTING') - Number(b.part.mode !== 'EXISTING'));

    const partIds = new Map<DeclaringNode, number>();
    const newParts = new Map<string, number>();
    const rejections = ItemPartsAndFiles.deferred();
    for (const { node, part, path } of declarations) {
      const key = part.mode === 'EXISTING' ? null : NewPartKey.of(part).getValue();
      let partId = key === null ? undefined : newParts.get(key);
      if (partId === undefined) {
        try {
          partId = (await parts.register({ ...owner, part })).id;
        } catch (error) {
          rejections.hold(path, error);
          continue;
        }
        if (key !== null) newParts.set(key, partId);
      }
      partIds.set(node, partId);
    }

    const assigned = (node: DeclaringNode): DeclaringNode => ({
      ...node,
      ...(partIds.has(node) ? { partId: partIds.get(node) } : {}),
      ...(node.components ? { components: node.components.map(assigned) } : {}),
    });
    return { tree: assigned(root) as T, assertAccepted: rejections.assertAccepted };
  }

  /**
   * Vincula a cada pieza del árbol los archivos que llegan para su ítem, en orden: uno que todavía no tiene pieza queda
   * con la del primero que lo usa. Se admite el que ya es de otra pieza del mismo árbol (DOC-54). Un archivo rechazado
   * por su contenido queda pendiente.
   */
  static async attach(documents: ItemDocuments, quoteRequestId: number, tree: ItemFiles[]): Promise<Deferred> {
    // Un ítem cuya pieza quedó rechazada no tiene `partId`: el pedido se corta después, sin vincularle nada.
    const withPart = tree.filter((item) => item.partId !== undefined);
    const treePartIds = [...new Set(withPart.map((item) => item.partId))];
    const rejections = ItemPartsAndFiles.deferred();
    for (const { path, partId, documentIds } of withPart) {
      if (documentIds.length === 0) continue;
      try {
        await documents.attach({ documentIds, quoteRequestId, partId, treePartIds });
      } catch (error) {
        rejections.hold(path, error);
      }
    }
    return { assertAccepted: rejections.assertAccepted };
  }

  /** Elimina las piezas que ya no figuran en ningún ítem (RN47). Se llama con los cambios ya guardados. */
  static async deleteUnused(parts: PartDirectory, quotations: QuotationRepository, partIds: number[]): Promise<void> {
    for (const partId of new Set(partIds)) {
      if ((await quotations.countItemsUsingPart(partId)) === 0) {
        await parts.delete(partId);
      }
    }
  }

  /**
   * El rechazo por contenido (`400`) de una pieza o de un archivo no corta: queda pendiente, para que antes se
   * informen los `404` y los `409` (CU-14.2, escenario 79). Cualquier otro se lanza en el momento.
   */
  private static deferred() {
    let pending: Error | undefined;
    return {
      hold(path: string, error: unknown): void {
        const located = ComponentRejection.locate(path, error);
        if ((error as { code?: string }).code !== 'VALIDATION_ERROR') throw located;
        pending ??= located as Error;
      },
      assertAccepted: (): void => {
        if (pending) throw pending;
      },
    };
  }

  private static declarations(node: DeclaringNode, path: string): Declaration[] {
    const own = node.part && node.id === undefined ? [{ node, part: node.part, path }] : [];
    const components = (node.components ?? []).flatMap((component, i) =>
      ItemPartsAndFiles.declarations(component, path ? `${path}.components[${i}]` : `components[${i}]`),
    );
    return [...own, ...components];
  }
}
