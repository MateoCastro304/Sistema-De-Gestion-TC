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

  nextId(): string {
    return randomUUID();
  }

  findById(id: string): Promise<StoredFile | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row ? StoredFile.reconstruct(row) : null);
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
    if (!this.rows.has(file.getId())) {
      return Promise.resolve(false);
    }
    this.rows.set(file.getId(), file.toSnapshot());
    return Promise.resolve(true);
  }

  deleteUnconfirmed(id: string): Promise<void> {
    if (this.rows.get(id)?.uploadConfirmedAt === null) {
      this.rows.delete(id);
    }
    return Promise.resolve();
  }

  private all(): StoredFile[] {
    return [...this.rows.values()].map((row) => StoredFile.reconstruct(row));
  }

  private isInSlot(file: StoredFile, owner: FileOwner, documentType: FileDocumentType): boolean {
    return file.belongsTo(owner) && file.toSnapshot().documentType === documentType;
  }
}
