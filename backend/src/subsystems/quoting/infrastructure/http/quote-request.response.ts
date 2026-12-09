import type { QuoteRequestParties } from '../../core/application/quote-request-assembler';
import type { QuoteRequest, QuoteRequestStatus } from '../../core/domain/entities/quote-request.entity';
import type { RequestDocument } from '../../core/domain/ports/request-documents.port';
import { QuoteAssigneeResponse, QuoteAssigneeResponseBody } from './quote-assignee.response';
import { RequestDocumentResponse, RequestDocumentResponseBody } from './request-document.response';

/** Recurso solicitud (contrato §3.11). Los ids del cliente van como texto (D-79). */
export type QuoteRequestResponseBody = {
  id: number;
  number: number;
  code: string;
  status: QuoteRequestStatus;
  requestDate: string;
  customerReference: string | null;
  description: string;
  manager: {
    factoryId: string;
    id: string;
    firstName: string;
    lastName: string | null;
    mail: string | null;
    phone: string | null;
    active: boolean;
  };
  factory: {
    id: string;
    legalName: string;
    code: string;
    cuit: string | null;
    categoryName: string;
    paymentTerms: string | null;
    active: boolean;
  };
  assignee: QuoteAssigneeResponseBody;
  documents: RequestDocumentResponseBody[];
  quotations: never[];
  dismissal: null;
  createdAt: string;
};

export type QuoteRequestResource = QuoteRequestParties & {
  request: QuoteRequest;
  documents: RequestDocument[];
};

export class QuoteRequestResponse {
  static from({ request, factory, manager, assignee, documents }: QuoteRequestResource): QuoteRequestResponseBody {
    const details = request.getDetails();
    return {
      id: request.getId()!,
      number: request.getNumber()!,
      code: request.getCode()!,
      status: request.getStatus(),
      requestDate: details.getRequestDate(),
      customerReference: details.getCustomerReference(),
      description: details.getDescription(),
      manager: {
        factoryId: String(factory.id),
        id: String(manager.id),
        firstName: manager.firstName,
        lastName: manager.lastName,
        mail: manager.mail,
        phone: manager.phone,
        active: manager.active,
      },
      factory: {
        id: String(factory.id),
        legalName: factory.legalName,
        code: factory.code,
        cuit: factory.cuit,
        categoryName: factory.categoryName,
        paymentTerms: factory.paymentTerms,
        active: factory.active,
      },
      assignee: QuoteAssigneeResponse.from(assignee),
      documents: documents.map((document) => RequestDocumentResponse.from(document)),
      // Las cotizaciones y la desestimación son de otros casos de uso.
      quotations: [],
      dismissal: null,
      createdAt: request.getCreatedAt().toISOString(),
    };
  }
}
