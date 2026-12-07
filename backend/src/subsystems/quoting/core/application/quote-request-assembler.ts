import { Injectable } from '@nestjs/common';
import type { QuoteRequest } from '../domain/entities/quote-request.entity';
import { AssigneeDirectory, AssigneeProfile } from '../domain/ports/assignee-directory.port';
import { FactoryProfile, ManagerProfile, RequesterDirectory } from '../domain/ports/requester-directory.port';

export type QuoteRequestParties = {
  factory: FactoryProfile;
  manager: ManagerProfile;
  assignee: AssigneeProfile;
};

/** Completa una solicitud guardada con los datos vigentes de su cliente y su asignado. */
@Injectable()
export class QuoteRequestAssembler {
  constructor(
    private readonly requesters: RequesterDirectory,
    private readonly assignees: AssigneeDirectory,
  ) {}

  async partiesOf(request: QuoteRequest): Promise<QuoteRequestParties> {
    const [requester, assignee] = await Promise.all([
      this.requesters.find(request.getFactoryId(), request.getManagerId()),
      this.assignees.find(request.getAssigneeId()),
    ]);

    // Las claves foráneas lo impiden: si pasa, es un dato roto.
    if (!requester?.manager || !assignee) {
      throw new Error(`La solicitud ${request.getId()} referencia un encargado o un usuario que no existe`);
    }
    return { factory: requester.factory, manager: requester.manager, assignee };
  }
}
