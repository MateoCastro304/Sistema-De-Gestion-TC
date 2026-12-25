import { ComponentRejection } from '../domain/errors/component-rejection.error';
import { ItemFiles } from '../domain/entities/quote-item.entity';
import { ItemDocuments } from '../domain/ports/item-documents.port';
import { PartDirectory, PartSelection } from '../domain/ports/part-directory.port';
import { QuotationRepository } from '../domain/ports/quotation.repository';
import { NewPartKey } from '../domain/value-objects/new-part-key.vo';

/** Un ítem tal como llega: si es nuevo declara su pieza (`part`); sus componentes, igual. */
type DeclaringNode = { id?: number; part?: PartSelection; partId?: number; components?: DeclaringNode[] };

type Declaration = { node: DeclaringNode; part: PartSelection; path: string };

/**
 * Lo que un árbol de ítems necesita de las piezas y los archivos, que son de otros subsistemas. Lo comparten los casos
 * de uso de ítems.
 */
export class ItemPartsAndFiles {
  /**
   * Registra las piezas que declaran los ítems nuevos del árbol y devuelve una copia con el `partId` de cada uno.
   * Primero las que ya existen, así un `404` se informa antes que un `409` de una nueva. Una misma pieza nueva
   * declarada dos veces se registra una sola (RN47).
   */
  static async register<T extends object>(
    parts: PartDirectory,
    owner: { factoryId: number; userId: number },
    root: T,
  ): Promise<T> {
    const declarations = ItemPartsAndFiles.declarations(root, '');
    declarations.sort((a, b) => Number(a.part.mode !== 'EXISTING') - Number(b.part.mode !== 'EXISTING'));

    const partIds = new Map<DeclaringNode, number>();
    const newParts = new Map<string, number>();
    for (const { node, part, path } of declarations) {
      const key = part.mode === 'EXISTING' ? null : NewPartKey.of(part).getValue();
      let partId = key === null ? undefined : newParts.get(key);
      if (partId === undefined) {
        try {
          partId = (await parts.register({ ...owner, part })).id;
        } catch (error) {
          throw ComponentRejection.locate(path, error);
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
    return assigned(root) as T;
  }

  /**
   * Vincula a cada pieza del árbol los archivos que llegan para su ítem, en orden: uno que todavía no tiene pieza queda
   * con la del primero que lo usa. Se admite el que ya es de otra pieza del mismo árbol (DOC-54).
   */
  static async attach(documents: ItemDocuments, quoteRequestId: number, tree: ItemFiles[]): Promise<void> {
    const treePartIds = [...new Set(tree.map((item) => item.partId))];
    for (const { path, partId, documentIds } of tree) {
      if (documentIds.length === 0) continue;
      try {
        await documents.attach({ documentIds, quoteRequestId, partId, treePartIds });
      } catch (error) {
        throw ComponentRejection.locate(path, error);
      }
    }
  }

  /** Elimina las piezas que ya no figuran en ningún ítem (RN47). Se llama con los cambios ya guardados. */
  static async deleteUnused(parts: PartDirectory, quotations: QuotationRepository, partIds: number[]): Promise<void> {
    for (const partId of new Set(partIds)) {
      if ((await quotations.countItemsUsingPart(partId)) === 0) {
        await parts.delete(partId);
      }
    }
  }

  private static declarations(node: DeclaringNode, path: string): Declaration[] {
    const own = node.part && node.id === undefined ? [{ node, part: node.part, path }] : [];
    const components = (node.components ?? []).flatMap((component, i) =>
      ItemPartsAndFiles.declarations(component, path ? `${path}.components[${i}]` : `components[${i}]`),
    );
    return [...own, ...components];
  }
}
