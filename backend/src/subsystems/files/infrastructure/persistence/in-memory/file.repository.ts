import { Injectable } from '@nestjs/common';
import { FileRepository } from '../../../core/domain/ports/file.repository';
import { StoredFile } from '../../../core/domain/entities/stored-file.entity';

/** Repositorio en memoria para los specs de los casos de uso. No se usa en runtime. */
@Injectable()
export class FileInMemoryRepository implements FileRepository {
  readonly saveCalls: StoredFile[][] = [];
  private readonly files = new Map<string, StoredFile>();

  seed(file: StoredFile): StoredFile {
    this.files.set(file.getId(), file);
    return file;
  }

  async findByIds(ids: string[]): Promise<StoredFile[]> {
    return ids.map((id) => this.files.get(id)).filter((file): file is StoredFile => file !== undefined);
  }

  async saveAll(files: StoredFile[]): Promise<void> {
    this.saveCalls.push(files);
    files.forEach((file) => this.files.set(file.getId(), file));
  }
}
