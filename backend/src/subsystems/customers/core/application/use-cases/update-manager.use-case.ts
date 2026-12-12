import { Injectable } from '@nestjs/common';
import { Manager } from '../../domain/entities/manager';
import { ManagerRepository } from '../../domain/ports/manager.repository';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { ManagerAlreadyExists } from '../../domain/errors/manager-already-exists.error';
import { ManagerNotFound } from '../../domain/errors/manager-not-found.error';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { FactoryValidationError } from '../../domain/errors/factory-validation.error';
import { ManagerValidationError } from '../../domain/errors/manager-validation.error';
import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';
import { Mail } from '../../../../../shared/domain/mail';

export type UpdateManagerInput = {
  firstName?: string;
  lastName?: string | null;
  phone?: string | null;
  mail?: string | null;
};

@Injectable()
export class UpdateManager {
  constructor(
    private readonly managersRepository: ManagerRepository,
    private readonly factoryRepository: FactoryRepository,
  ) {}

  /** Orden de los chequeos: el encargado existe, su fábrica está activa, el cuerpo es válido y el mail libre. */
  async execute(factoryId: number, id: number, input: UpdateManagerInput): Promise<Manager> {
    const manager = await this.managersRepository.findById(factoryId, id);
    if (!manager) {
      throw new ManagerNotFound(factoryId, id);
    }
    const factory = await this.factoryRepository.findById(factoryId);
    if (!factory) {
      throw new FactoryNotFound(factoryId);
    }
    factory.assertActive();

    if (Object.values(input).every((value) => value === undefined)) {
      throw new FactoryValidationError('body', 'Indicá al menos un dato para modificar');
    }

    if (input.mail) {
      const normalizedMail = UpdateManager.normalizedMail(input.mail);
      if (await this.managersRepository.existsByMail(normalizedMail, factoryId, manager.getId() ?? undefined)) {
        throw new ManagerAlreadyExists(normalizedMail);
      }
    }

    // La fábrica no se puede cambiar: forma parte de la clave primaria.
    manager.update(
      input.firstName ?? manager.getName(),
      input.lastName === undefined ? manager.getLastName() : input.lastName,
      input.phone === undefined ? manager.getPhone() : input.phone,
      input.mail === undefined ? manager.getMail() : input.mail,
      manager.getFactoryId(),
    );

    await this.managersRepository.update(manager);
    return manager;
  }

  /** El mail con el formato de la base, para compararlo con el de los otros encargados antes de modificar. */
  private static normalizedMail(mail: string): string {
    try {
      return Mail.create(mail).getValue();
    } catch (error) {
      if (error instanceof DomainValidationError) {
        throw new ManagerValidationError('mail', 'El email no tiene un formato válido');
      }
      throw error;
    }
  }
}
