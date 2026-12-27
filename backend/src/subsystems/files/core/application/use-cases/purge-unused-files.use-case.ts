import { Injectable, Logger } from '@nestjs/common';
import type { FileDocumentType, StoredFile } from '../../domain/entities/stored-file.entity';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort } from '../../domain/ports/file-storage.port';

export type PurgeUnusedFilesInput = {
  documentType: FileDocumentType;
  /** Se consideran los confirmados en este instante o antes. */
  confirmedUpTo: Date;
  /** De esos ids, los que alguien usa. Lo responde el dueño de la entidad: `files` no lo puede saber. */
  findInUse: (fileIds: string[]) => Promise<string[]>;
};

export type PurgeUnusedFilesResult = {
  purged: number;
  failed: number;
};

/**
 * Elimina los archivos confirmados que nadie usa: su contenido y su registro (D-109). Los descargados se conservan por
 * la auditoría (D-89). Cada archivo se trata por separado, así uno que falla no frena a los demás y se reintenta en la
 * corrida siguiente.
 *
 * Quien empieza a usar un archivo lo bloquea con `HoldFile` dentro de su transacción. Por eso acá primero se reserva y
 * después se vuelve a preguntar por el uso: entre los dos no queda lugar para que alguien lo tome sin que se vea.
 */
@Injectable()
export class PurgeUnusedFiles {
  private readonly logger = new Logger(PurgeUnusedFiles.name);

  constructor(
    private readonly files: FileRepository,
    private readonly storage: FileStoragePort,
  ) {}

  async execute(input: PurgeUnusedFilesInput): Promise<PurgeUnusedFilesResult> {
    const result: PurgeUnusedFilesResult = { purged: 0, failed: 0 };
    const candidates = await this.files.findUndownloadedConfirmedUpTo(input.documentType, input.confirmedUpTo);
    if (candidates.length === 0) return result;

    const inUse = new Set(await input.findInUse(candidates.map((file) => file.getId())));
    // Uno en uso nunca perdió contenido: si una corrida que no terminó lo dejó reservado, vuelve a estar disponible.
    await this.files.releaseConfirmedFromPurge([...inUse]);

    for (const file of candidates.filter((candidate) => !inUse.has(candidate.getId()))) {
      try {
        if (await this.purge(file, input.findInUse)) result.purged += 1;
      } catch (error) {
        result.failed += 1;
        this.logger.error(`No se pudo eliminar el archivo sin usar ${file.getId()}: ${String(error)}`);
      }
    }
    return result;
  }

  /**
   * `false` si no había que borrarlo. Una falla no deshace la reserva: con el contenido borrado a medias nadie tiene
   * que poder usarlo, y la corrida siguiente termina.
   */
  private async purge(file: StoredFile, findInUse: PurgeUnusedFilesInput['findInUse']): Promise<boolean> {
    const id = file.getId();
    if (!(await this.files.claimConfirmedForPurge(id))) {
      return false;
    }
    if ((await findInUse([id])).length > 0) {
      await this.files.releaseConfirmedFromPurge([id]);
      return false;
    }
    for (const key of file.keptObjectKeys()) {
      await this.storage.deleteKept(key);
    }
    await this.storage.deleteUpload(file.uploadKey());
    return this.files.deleteClaimed(id);
  }
}
