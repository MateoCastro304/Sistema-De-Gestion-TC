import type { AssigneeProfile } from '../../core/domain/ports/assignee-directory.port';

export type QuoteAssigneeResponseBody = {
  id: number;
  firstName: string;
  lastName: string;
};

export class QuoteAssigneeResponse {
  static from(assignee: AssigneeProfile): QuoteAssigneeResponseBody {
    return { id: assignee.id, firstName: assignee.firstName, lastName: assignee.lastName };
  }
}

/** Sobre de GET /quotation-assignees, sin paginar. */
export type QuoteAssigneeListResponseBody = { items: QuoteAssigneeResponseBody[] };

export class QuoteAssigneeListResponse {
  static from(assignees: AssigneeProfile[]): QuoteAssigneeListResponseBody {
    return { items: assignees.map((assignee) => QuoteAssigneeResponse.from(assignee)) };
  }
}
