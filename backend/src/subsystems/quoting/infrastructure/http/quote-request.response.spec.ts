import { QuoteRequest } from '../../core/domain/entities/quote-request.entity';
import type { RequestDocument } from '../../core/domain/ports/request-documents.port';
import { QuoteRequestDetails } from '../../core/domain/value-objects/quote-request-details.vo';
import { QuoteAssigneeListResponse } from './quote-assignee.response';
import { QuoteRequestListResponse } from './quote-request-list.response';
import { QuoteRequestResponse } from './quote-request.response';
import { DocumentUploadResponse } from './request-document.response';

const request = QuoteRequest.reconstruct({
  id: 123,
  number: 120,
  status: 'PENDING',
  details: QuoteRequestDetails.reconstruct({
    requestDate: '2026-11-19',
    customerReference: null,
    description: 'Eje de transmisión',
  }),
  factoryId: 1,
  managerId: 2,
  assigneeId: 3,
  createdByUserId: 9,
  createdAt: new Date('2026-11-20T12:41:00.000Z'),
});

const parties = {
  factory: {
    id: 1,
    legalName: 'EDASA',
    code: 'EDA',
    cuit: '30712345671',
    categoryName: 'Autopartes',
    paymentTerms: null,
    active: true,
  },
  manager: { id: 2, firstName: 'Laura', lastName: 'Gómez', mail: null, phone: null, active: true },
  assignee: { id: 3, firstName: 'Federico', lastName: 'Paz' },
};

const document: RequestDocument = {
  id: '6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b01',
  requestId: 123,
  type: 'DRAWING',
  category: 'TWO_D',
  fileName: 'plano.pdf',
  extension: 'pdf',
  sizeBytes: 2048,
  status: 'PROCESSING',
  thumbnailUrl: null,
  hasPrintable: false,
  partId: null,
};

const FILE_RESOURCE = {
  id: document.id,
  type: 'DRAWING',
  category: 'TWO_D',
  fileName: 'plano.pdf',
  extension: 'pdf',
  sizeBytes: 2048,
  status: 'PROCESSING',
  thumbnailUrl: null,
  hasPrintable: false,
  partId: null,
};

const HEADER = {
  id: 123,
  number: 120,
  code: 'COT-120',
  status: 'PENDING',
  requestDate: '2026-11-19',
  customerReference: null,
  description: 'Eje de transmisión',
};

describe('QuoteRequestResponse', () => {
  it('arma el recurso solicitud con los ids del cliente como texto', () => {
    expect(QuoteRequestResponse.from({ request, ...parties, documents: [document] })).toEqual({
      ...HEADER,
      manager: {
        factoryId: '1',
        id: '2',
        firstName: 'Laura',
        lastName: 'Gómez',
        mail: null,
        phone: null,
        active: true,
      },
      factory: { ...parties.factory, id: '1' },
      assignee: parties.assignee,
      documents: [FILE_RESOURCE],
      quotations: [],
      dismissal: null,
      createdAt: '2026-11-20T12:41:00.000Z',
    });
  });
});

describe('QuoteRequestListResponse', () => {
  it('arma el sobre con el resumen de cada solicitud', () => {
    const documentCounts = { REQUEST_PDF: 0, DRAWING: 1, PATTERN_PHOTO: 0, MODEL_3D: 0 };

    const body = QuoteRequestListResponse.from({
      items: [{ request, ...parties, documentCounts, expiredOffersWarning: false }],
      total: 1,
      page: 1,
      limit: 20,
    });

    expect(body).toEqual({
      items: [
        {
          ...HEADER,
          manager: { factoryId: '1', id: '2', firstName: 'Laura', lastName: 'Gómez' },
          factory: { id: '1', legalName: 'EDASA', code: 'EDA' },
          assignee: parties.assignee,
          documentCounts,
          expiredOffersWarning: false,
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    });
  });
});

describe('DocumentUploadResponse', () => {
  it('devuelve el archivo y cómo subirlo', () => {
    const upload = {
      url: 'https://subidas.example/archivo',
      headers: { 'Content-Type': 'application/pdf' },
      expiresAt: new Date('2026-11-20T13:11:00.000Z'),
    };

    expect(DocumentUploadResponse.from({ document, upload })).toEqual({
      file: FILE_RESOURCE,
      upload: { ...upload, method: 'PUT', expiresAt: '2026-11-20T13:11:00.000Z' },
    });
  });
});

describe('QuoteAssigneeListResponse', () => {
  it('devuelve solo id, nombre y apellido', () => {
    const assignee = { ...parties.assignee, mail: 'no-se-expone@example.com' };

    expect(QuoteAssigneeListResponse.from([assignee])).toEqual({ items: [parties.assignee] });
  });
});
