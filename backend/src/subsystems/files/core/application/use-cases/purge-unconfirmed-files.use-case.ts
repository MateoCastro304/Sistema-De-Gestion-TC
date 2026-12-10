import { Injectable, Logger } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { StoredFile } from '../../domain/entities/stored-file.entity';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort } from '../../domain/ports/file-storage.port';

export type PurgeUnconfirmedFilesResult = {
  purged: number;
  failed: number;
};

/**
 * Elimina las subidas que nunca se confirmaron y ya cumplieron su plazo (D-87):
 * lo subido y el registro. Nunca toca el contenedor definitivo. Cada archivo se trata por separado, así uno que
 * falla no frena a los demás y se reintenta en la corrida siguiente.
 */
@Injectable()
export class PurgeUnconfirmedFiles {
  private readonly logger = new Logger(PurgeUnconfirmedFiles.name);

  constructor(
    private readonly files: FileRepository,
    private readonly storage: FileStoragePort,
    private readonly clock: ClockPort,
  ) {}

  async execute(): Promise<PurgeUnconfirmedFilesResult> {
    const abandoned = await this.files.findUnconfirmedCreatedUpTo(StoredFile.abandonedUpTo(this.clock.now()));
    const result: PurgeUnconfirmedFilesResult = { purged: 0, failed: 0 };

    for (const file of abandoned) {
      try {
        if (await this.purge(file)) result.purged += 1;
      } catch (error) {
        result.failed += 1;
        this.logger.error(`No se pudo eliminar el archivo sin confirmar ${file.getId()}: ${String(error)}`);
      }
    }
    return result;
  }

  /**
   * Se reserva antes de borrar: si se confirmó mientras tanto no se toca, y
   * después de la reserva ya no se puede confirmar. `false` si no había que
   * borrarlo.
   */
  private async purge(file: StoredFile): Promise<boolean> {
    if (!(await this.files.claimForPurge(file.getId()))) {
      return false;
    }
    try {
      await this.storage.deleteUpload(file.getKey());
      return await this.files.deleteUnconfirmed(file.getId());
    } catch (error) {
      await this.files.releaseFromPurge(file.getId());
      throw error;
    }
  }
}
