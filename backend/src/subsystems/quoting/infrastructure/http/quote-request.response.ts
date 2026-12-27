import type { QuoteRequestParties } from '../../core/application/quote-request-assembler';
import type { RequestQuotationSummary } from '../../core/application/use-cases/quote-request/get-quote-request.use-case';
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
  quotations: RequestQuotationSummary[];
  dismissal: null;
  createdAt: string;
};

export type QuoteRequestResource = QuoteRequestParties & {
  request: QuoteRequest;
  documents: RequestDocument[];
  /** Sin cotizaciones en una solicitud recién registrada. */
  quotations?: RequestQuotationSummary[];
};

export class QuoteRequestResponse {
  static from({
    request,
    factory,
    manager,
    assignee,
    documents,
    quotations = [],
  }: QuoteRequestResource): QuoteRequestResponseBody {
    const details = request.getDetails();
    return {
      id: request.getId(),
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
      quotations: quotations.map((quotation) => ({
        id: quotation.id,
        code: quotation.code,
        status: quotation.status,
        responsible: {
          id: quotation.responsible.id,
          firstName: quotation.responsible.firstName,
          lastName: quotation.responsible.lastName,
        },
        itemCount: quotation.itemCount,
        currency: quotation.currency,
        finalPrice: quotation.finalPrice,
        expiresAt: quotation.expiresAt,
      })),
      // La desestimación es de CU-62.
      dismissal: null,
      createdAt: request.getCreatedAt().toISOString(),
    };
  }
}
