import { Injectable } from '@nestjs/common';
import { PartRepository } from '../../domain/ports/part.repository';
import { PartNotFound } from '../../domain/errors/part-not-found.error';

@Injectable()
export class DeletePart {
  constructor(private readonly partRepository: PartRepository) {}

  /**
   * Elimina la pieza (RN47: se registra con el primer ítem que la usa y se elimina con el último). Este caso de
   * uso no sabe si algún ítem la usa: eso lo comprueba quien lo invoca, que es el dueño de los ítems.
   */
  async execute(partId: number): Promise<void> {
    if (!(await this.partRepository.findById(partId))) {
      throw new PartNotFound(partId);
    }
    await this.partRepository.delete(partId);
  }
}
