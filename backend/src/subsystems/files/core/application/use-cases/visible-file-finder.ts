import { Injectable } from '@nestjs/common';
import type { StoredFile } from '../../domain/entities/stored-file.entity';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { FileRepository } from '../../domain/ports/file.repository';
import type { FileViewer } from '../../domain/value-objects/file-viewer.vo';

/**
 * Busca el archivo que alguien puede ver. Quien no lo ve (porque no existe, su subida no se confirmó o no tiene
 * acceso) recibe el mismo `FILE_NOT_FOUND`: no se revela cuáles existen (D-110).
 */
@Injectable()
export class VisibleFileFinder {
  constructor(private readonly files: FileRepository) {}

  async find(fileId: string, viewer: FileViewer): Promise<StoredFile> {
    const file = await this.files.findById(fileId);
    if (!file || !file.isVisibleTo(viewer)) {
      throw new FileNotFound(fileId);
    }
    return file;
  }
}
