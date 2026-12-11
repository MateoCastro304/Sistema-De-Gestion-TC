import { Part } from '../entities/part.entity';

/**
 * Qué operaciones hay con las piezas de las fábricas. Las piezas son de la fábrica: toda búsqueda va acotada a
 * una.
 */
export abstract class PartRepository {
  /**
   * Guarda una pieza nueva y la devuelve con su id. Si otro pedido registró a la vez la misma pieza (o tomó el
   * mismo código interno), el repositorio lo informa con `PartAlreadyExists`.
   */
  abstract save(part: Part): Promise<Part>;
  abstract findById(id: number): Promise<Part | null>;
  abstract findByIds(ids: number[]): Promise<Part[]>;
  /** Las piezas de la fábrica con ese plano (por clave), de cualquier revisión o variante. */
  abstract findByDrawingKey(factoryId: number, drawingKey: string): Promise<Part[]>;
  /**
   * Los ids de las piezas, de cualquier fábrica, cuya clave de plano o cuyo código interno (sin guiones) contiene
   * la clave dada. La clave llega ya normalizada con `PartKey`.
   */
  abstract findIdsByText(key: string): Promise<number[]>;
  /** Las piezas sin plano de la fábrica, ordenadas por código interno. */
  abstract findWithoutDrawing(factoryId: number): Promise<Part[]>;
  /** El correlativo que recibiría una pieza sin plano nueva de la fábrica (el mayor + 1). */
  abstract nextInternalSequence(factoryId: number): Promise<number>;
  abstract delete(id: number): Promise<void>;
}
