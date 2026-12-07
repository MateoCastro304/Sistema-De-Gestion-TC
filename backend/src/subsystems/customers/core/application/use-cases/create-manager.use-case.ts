import { Injectable } from '@nestjs/common';
import { Manager } from '../../domain/entities/manager';
import { ManagerRepository } from '../../domain/ports/manager.repository';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { ManagerAlreadyExists } from '../../domain/errors/manager-already-exists.error';

export type CreateManagerInput = {
  firstName: string;
  lastName?: string | null;
  phone?: string | null;
  mail?: string | null;
};

@Injectable()
export class CreateManager {
  constructor(
    private readonly managersRepository: ManagerRepository,
    private readonly factoryRepository: FactoryRepository,
  ) {}

  /** Orden de los chequeos: la fábrica existe, está activa, los datos son válidos y el mail no está en uso. */
  async execute(factoryId: number, input: CreateManagerInput): Promise<Manager> {
    const factory = await this.factoryRepository.findById(factoryId);
    if (!factory) {
      throw new FactoryNotFound(factoryId);
    }
    factory.assertActive();

    const manager = Manager.create(
      input.firstName,
      input.lastName ?? null,
      input.phone ?? null,
      input.mail ?? null,
      factoryId,
    );

    const mail = manager.getMail();
    if (mail && (await this.managersRepository.existsByMail(mail, factoryId))) {
      throw new ManagerAlreadyExists(mail);
    }

    return await this.managersRepository.save(manager);
  }
}
