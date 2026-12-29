import { randomUUID } from 'node:crypto';
import {
  FileDocumentType,
  FileOwner,
  StoredFile,
  StoredFileSnapshot,
} from '../../../core/domain/entities/stored-file.entity';
import { FileRepository } from '../../../core/domain/ports/file.repository';

/** Fake para los tests unitarios. Guarda copias, como lo haría una base. */
export class InMemoryFileRepository extends FileRepository {
  private readonly rows = new Map<string, StoredFileSnapshot>();
  /** Los reservados por la limpieza: no se leen ni ocupan lugar. */
  private readonly claimed = new Set<string>();
  /** Los que alguien descargó: en la base lo dice `file_download`. Los marca el test. */
  readonly downloaded = new Set<string>();
  /** Los ids de cada llamada a `saveAll`, para comprobar que un pedido rechazado no guarda nada. */
  readonly saveCalls: string[][] = [];

  nextId(): string {
    return randomUUID();
  }

  findById(id: string): Promise<StoredFile | null> {
    const row = this.claimed.has(id) ? undefined : this.rows.get(id);
    return Promise.resolve(row ? StoredFile.reconstruct(row) : null);
  }

  findByIds(ids: string[]): Promise<StoredFile[]> {
    const found = this.all().filter(
      (file) => ids.includes(file.getId()) && file.toSnapshot().owner.entityType === 'QUOTE_REQUEST',
    );
    return Promise.resolve(found);
  }

  findByOwnerAndType(owner: FileOwner, documentType: FileDocumentType): Promise<StoredFile[]> {
    return Promise.resolve(this.all().filter((file) => this.isInSlot(file, owner, documentType)));
  }

  findConfirmed(entityType: FileOwner['entityType'], entityIds: number[]): Promise<StoredFile[]> {
    const found = this.all().filter(
      (file) => file.isConfirmed() && entityIds.some((entityId) => file.belongsTo({ entityType, entityId })),
    );
    return Promise.resolve(found);
  }

  add(file: StoredFile): Promise<void> {
    this.rows.set(file.getId(), file.toSnapshot());
    return Promise.resolve();
  }

  async addIfSlotFree(file: StoredFile): Promise<boolean> {
    const { owner, documentType } = file.toSnapshot();
    if (this.all().some((other) => this.isInSlot(other, owner, documentType))) {
      return false;
    }
    await this.add(file);
    return true;
  }

  saveConfirmation(file: StoredFile): Promise<boolean> {
    if (this.rows.get(file.getId())?.uploadConfirmedAt !== null || this.claimed.has(file.getId())) {
      return Promise.resolve(false);
    }
    this.rows.set(file.getId(), file.toSnapshot());
    return Promise.resolve(true);
  }

  /** Como la base: solo escribe la pieza. */
  saveAll(files: StoredFile[]): Promise<void> {
    this.saveCalls.push(files.map((file) => file.getId()));
    for (const file of files) {
      const row = this.rows.get(file.getId());
      if (row) {
        this.rows.set(file.getId(), { ...row, partId: file.getPartId() });
      }
    }
    return Promise.resolve();
  }

  deleteUnconfirmed(id: string): Promise<boolean> {
    return Promise.resolve(this.rows.get(id)?.uploadConfirmedAt === null && this.rows.delete(id));
  }

  findUnconfirmedCreatedUpTo(cutoff: Date): Promise<StoredFile[]> {
    const found = [...this.rows.values()].filter((row) => row.uploadConfirmedAt === null && row.createdAt <= cutoff);
    return Promise.resolve(found.map((row) => StoredFile.reconstruct(row)));
  }

  claimForPurge(id: string): Promise<boolean> {
    if (this.rows.get(id)?.uploadConfirmedAt !== null) {
      return Promise.resolve(false);
    }
    this.claimed.add(id);
    return Promise.resolve(true);
  }

  releaseFromPurge(id: string): Promise<void> {
    const row = this.rows.get(id);
    const slotTaken =
      row?.documentType === 'REQUEST_PDF' &&
      this.all().some((other) => this.isInSlot(other, row.owner, row.documentType));
    if (!slotTaken) {
      this.claimed.delete(id);
    }
    return Promise.resolve();
  }

  findUndownloadedConfirmedUpTo(documentType: FileDocumentType, cutoff: Date): Promise<StoredFile[]> {
    const found = [...this.rows.values()].filter(
      (row) =>
        row.documentType === documentType &&
        row.uploadConfirmedAt !== null &&
        row.uploadConfirmedAt <= cutoff &&
        !this.downloaded.has(row.id),
    );
    return Promise.resolve(found.map((row) => StoredFile.reconstruct(row)));
  }

  claimConfirmedForPurge(id: string): Promise<boolean> {
    if (!this.isConfirmedRow(id) || this.downloaded.has(id)) {
      return Promise.resolve(false);
    }
    this.claimed.add(id);
    return Promise.resolve(true);
  }

  releaseConfirmedFromPurge(ids: string[]): Promise<void> {
    for (const id of ids.filter((candidate) => this.isConfirmedRow(candidate))) {
      this.claimed.delete(id);
    }
    return Promise.resolve();
  }

  deleteClaimed(id: string): Promise<boolean> {
    return Promise.resolve(this.claimed.delete(id) && this.rows.delete(id));
  }

  lockForUse(id: string): Promise<boolean> {
    return Promise.resolve(this.isConfirmedRow(id) && !this.claimed.has(id));
  }

  /** Como la base: toma el más antiguo al que le toca y lo deja con el intento empezado. */
  claimNextPendingPreview(now: Date): Promise<StoredFile | null> {
    const next = this.all()
      .filter((file) => file.isDueForPreview(now))
      .sort((a, b) => a.toSnapshot().createdAt.getTime() - b.toSnapshot().createdAt.getTime())[0];
    if (!next) {
      return Promise.resolve(null);
    }
    next.beginPreviewAttempt(now);
    this.rows.set(next.getId(), next.toSnapshot());
    return Promise.resolve(StoredFile.reconstruct(next.toSnapshot()));
  }

  /** Como la base: solo guarda si el archivo sigue sin resolver. */
  saveProcessing(file: StoredFile): Promise<boolean> {
    const row = this.rows.get(file.getId());
    if (!row || row.processedAt !== null) {
      return Promise.resolve(false);
    }
    this.rows.set(file.getId(), file.toSnapshot());
    return Promise.resolve(true);
  }

  private isConfirmedRow(id: string): boolean {
    const row = this.rows.get(id);
    return row !== undefined && row.uploadConfirmedAt !== null;
  }

  private all(): StoredFile[] {
    return [...this.rows.values()].filter((row) => !this.claimed.has(row.id)).map((row) => StoredFile.reconstruct(row));
  }

  private isInSlot(file: StoredFile, owner: FileOwner, documentType: FileDocumentType): boolean {
    return file.belongsTo(owner) && file.toSnapshot().documentType === documentType;
  }
}
