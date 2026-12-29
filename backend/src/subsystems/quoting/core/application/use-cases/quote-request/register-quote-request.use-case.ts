import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { QuoteRequest } from '../../../domain/entities/quote-request.entity';
import { FactoryNotFound } from '../../../domain/errors/factory-not-found.error';
import { ManagerNotInFactory } from '../../../domain/errors/manager-not-in-factory.error';
import { AssigneeDirectory } from '../../../domain/ports/assignee-directory.port';
import { QuoteRequestRepository } from '../../../domain/ports/quote-request.repository';
import { RequesterDirectory } from '../../../domain/ports/requester-directory.port';
import { QuoteRequestDetails } from '../../../domain/value-objects/quote-request-details.vo';
import type { QuoteRequestParties } from '../../quote-request-assembler';

export type RegisterQuoteRequestInput = {
  factoryId: number;
  managerId: number;
  requestDate: string;
  customerReference?: string | null;
  description: string;
  assigneeId: number;
  createdByUserId: number;
};

export type RegisteredQuoteRequest = QuoteRequestParties & { request: QuoteRequest };

/**
 * Registra una solicitud de cotización (CU-13). Valida en este orden: datos,
 * cliente y encargado de cotización. La documentación se sube después.
 */
@Injectable()
export class RegisterQuoteRequest {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly requesters: RequesterDirectory,
    private readonly assignees: AssigneeDirectory,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: RegisterQuoteRequestInput): Promise<RegisteredQuoteRequest> {
    const details = QuoteRequestDetails.create(input, this.clock.today());

    const requester = await this.requesters.find(input.factoryId, input.managerId);
    if (!requester) {
      throw new FactoryNotFound();
    }
    const { factory, manager } = requester;
    if (!manager) {
      throw new ManagerNotInFactory();
    }

    const assignee = (await this.assignees.listActive()).find((candidate) => candidate.id === input.assigneeId);

    const request = QuoteRequest.create({
      details,
      requester: {
        factoryId: factory.id,
        managerId: manager.id,
        factoryActive: factory.active,
        managerActive: manager.active,
      },
      assigneeId: assignee?.id ?? null,
      createdByUserId: input.createdByUserId,
      createdAt: this.clock.now(),
    });

    // `create` ya rechazó la asignación sin Encargado de Cotización activo.
    return { request: await this.requests.add(request), factory, manager, assignee: assignee! };
  }
}
