import { Injectable } from '@nestjs/common';
import { Manager } from '../../domain/entities/manager';
import { ManagerRepository } from '../../domain/ports/manager.repository';
import { ManagerNotFound } from '../../domain/errors/manager-not-found.error';

@Injectable()
export class GetManagerById {
  constructor(private readonly managersRepository: ManagerRepository) {}

  /** Devuelve el encargado también si está dado de baja. */
  async execute(factoryId: number, id: number): Promise<Manager> {
    const manager = await this.managersRepository.findById(factoryId, id);
    if (!manager) {
      throw new ManagerNotFound(factoryId, id);
    }
    return manager;
  }
}
