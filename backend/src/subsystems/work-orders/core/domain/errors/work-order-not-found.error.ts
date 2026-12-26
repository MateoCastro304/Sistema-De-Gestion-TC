import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';

export class WorkOrderNotFound extends NotFoundError {
  readonly code = 'WORK_ORDER_NOT_FOUND';

  constructor(readonly workOrderId: number) {
    super('La orden de trabajo no existe');
  }
}
