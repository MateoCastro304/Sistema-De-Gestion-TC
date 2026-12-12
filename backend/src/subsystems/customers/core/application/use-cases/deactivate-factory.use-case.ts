import { Injectable } from '@nestjs/common';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { ManagerRepository } from '../../domain/ports/manager.repository';
import { FactoryActiveQuotationsPort } from '../../domain/ports/factory-active-quotations.port';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../shared/transaction/transaction-manager.port';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { FactoryHasActiveQuotations } from '../../domain/errors/factory-has-active-quotations.error';

export type DeactivateFactoryInput = {
  /** Motivo de la baja; opcional. */
  reason?: string | null;
  /** El usuario de la sesión: queda como responsable de la baja. */
  userId: number;
};

/** Baja de la fábrica (`DELETE /factories/{id}`): también da de baja a sus encargados activos. */
@Injectable()
export class DeactivateFactory {
  constructor(
    private readonly factoryRepository: FactoryRepository,
    private readonly managerRepository: ManagerRepository,
    private readonly activeQuotations: FactoryActiveQuotationsPort,
    private readonly transactionManager: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  /** Orden de los chequeos: la fábrica existe, está activa, el motivo es válido y no tiene cotizaciones en curso. */
  async execute(id: number, input: DeactivateFactoryInput): Promise<void> {
    const factory = await this.factoryRepository.findById(id);
    if (!factory) {
      throw new FactoryNotFound(id);
    }
    factory.assertActive();

    const deactivation = Deactivation.create({ at: this.clock.now(), reason: input.reason, userId: input.userId });

    const blockingQuotations = await this.activeQuotations.findBlockingQuotations(id);
    if (blockingQuotations.length > 0) {
      throw new FactoryHasActiveQuotations(blockingQuotations);
    }

    const managers = await this.managerRepository.findByFactory(id);

    await this.transactionManager.runInTransaction(async () => {
      factory.deactivate(deactivation);
      await this.factoryRepository.update(factory);
      for (const manager of managers) {
        if (manager.deactivateWithFactory(deactivation)) {
          await this.managerRepository.update(manager);
        }
      }
    });
  }
}
