import { Injectable } from '@nestjs/common';
import { TextKey } from '../../../../../shared/domain/text-key';
import { ManagerKey, ManagerRepository } from '../../domain/ports/manager.repository';

/**
 * Los encargados cuyo nombre y apellido o cuya fábrica contienen el texto, para
 * otros subsistemas que filtran por cliente. Incluye a los dados de baja: lo que
 * se registró a su nombre se sigue encontrando.
 */
@Injectable()
export class FindMatchingManagers {
  constructor(private readonly managers: ManagerRepository) {}

  async execute({ search }: { search: string }): Promise<ManagerKey[]> {
    // Un texto en blanco no identifica a nadie.
    if (!TextKey.create(search).getValue()) return [];

    return await this.managers.findKeysByName(search);
  }
}
