import { Injectable } from '@nestjs/common';
import { ManagerRepository } from '../../domain/ports/manager.repository';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';
import { ManagerNotFound } from '../../domain/errors/manager-not-found.error';

export type DeactivateManagerInput = {
  reason?: string | null;
  userId: number;
};

/** Baja del encargado (`DELETE /factories/{factoryId}/managers/{managerId}`). */
@Injectable()
export class DeactivateManager {
  constructor(
    private readonly managersRepository: ManagerRepository,
    private readonly clock: ClockPort,
  ) {}

  async execute(factoryId: number, id: number, input: DeactivateManagerInput): Promise<void> {
    const manager = await this.managersRepository.findById(factoryId, id);
    if (!manager) {
      throw new ManagerNotFound(factoryId, id);
    }
    manager.deactivate(Deactivation.create({ at: this.clock.now(), reason: input.reason, userId: input.userId }));
    await this.managersRepository.update(manager);
  }
}
