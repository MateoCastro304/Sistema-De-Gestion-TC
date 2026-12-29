import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { SystemClock } from '../../../../../../shared/clock/system-clock';
import type { QuoteRequestSnapshot, QuoteRequestStatus } from '../../../domain/entities/quote-request.entity';
import { AssigneeDirectory, AssigneeProfile } from '../../../domain/ports/assignee-directory.port';
import {
  DocumentRegistration,
  NewRequestDocument,
  RequestDocument,
  RequestDocuments,
} from '../../../domain/ports/request-documents.port';
import {
  FactoryRef,
  ManagerRef,
  RequesterDirectory,
  RequesterKey,
  RequesterProfile,
} from '../../../domain/ports/requester-directory.port';
import { QuoteRequestDetails } from '../../../domain/value-objects/quote-request-details.vo';

/** Son las 22:00 del 20/11 en Córdoba: en UTC ya es 21/11. */
export class FixedClock extends ClockPort {
  now(): Date {
    return new Date('2026-11-21T01:00:00.000Z');
  }

  dateOf(instant: Date): string {
    return new SystemClock().dateOf(instant);
  }

  today(): string {
    return '2026-11-20';
  }

  endOfDay(date: string): Date {
    return new Date(`${date}T23:59:59.999Z`);
  }
}

export const requesterProfile = (active: { factory?: boolean; manager?: boolean } = {}): RequesterProfile => ({
  factory: {
    id: 1,
    legalName: 'EDASA',
    code: 'EDA',
    cuit: '30712345671',
    categoryName: 'Autopartes',
    paymentTerms: null,
    active: active.factory ?? true,
  },
  manager: {
    id: 2,
    firstName: 'Laura',
    lastName: 'Gómez',
    mail: null,
    phone: null,
    active: active.manager ?? true,
  },
});

export class FakeRequesterDirectory extends RequesterDirectory {
  profile: RequesterProfile | null = requesterProfile();

  find(): Promise<RequesterProfile | null> {
    return Promise.resolve(this.profile);
  }

  matching: RequesterKey[] = [];
  /** Los textos con los que se buscaron encargados. */
  readonly searches: string[] = [];

  findMatching(search: string): Promise<RequesterKey[]> {
    this.searches.push(search);
    return Promise.resolve(this.matching);
  }

  manager(factoryId: number, managerId: number): Promise<ManagerRef> {
    return Promise.resolve({ factoryId, id: managerId, firstName: 'Laura', lastName: 'Gómez' });
  }

  factory(factoryId: number): Promise<FactoryRef> {
    return Promise.resolve({ id: factoryId, legalName: 'EDASA', code: 'EDA', paymentTerms: null });
  }
}

export class FakeAssigneeDirectory extends AssigneeDirectory {
  active: AssigneeProfile[] = [{ id: 3, firstName: 'Federico', lastName: 'Paz' }];
  /** Usuarios que existen pero no se pueden asignar. */
  others: AssigneeProfile[] = [];

  listActive(): Promise<AssigneeProfile[]> {
    return Promise.resolve(this.active);
  }

  find(userId: number): Promise<AssigneeProfile | null> {
    const found = [...this.active, ...this.others].find((user) => user.id === userId);
    return Promise.resolve(found ?? null);
  }
}

export const requestDocument = (overrides: Partial<RequestDocument> = {}): RequestDocument => ({
  id: 'doc-1',
  requestId: 1,
  type: 'DRAWING',
  category: 'TWO_D',
  fileName: 'plano.pdf',
  extension: 'pdf',
  sizeBytes: 100,
  status: 'PROCESSING',
  thumbnailUrl: null,
  hasPrintable: false,
  partId: null,
  ...overrides,
});

/** Lo que lanza `FakeRequestDocuments` cuando el archivo no es de la solicitud (el error real es de `files`). */
export class ForeignDocument extends Error {}

export class FakeRequestDocuments extends RequestDocuments {
  confirmed: RequestDocument[] = [];
  readonly registered: NewRequestDocument[] = [];
  occupied = false;

  register(document: NewRequestDocument): Promise<DocumentRegistration> {
    if (this.occupied) {
      return Promise.resolve({ outcome: 'SLOT_OCCUPIED' });
    }
    this.registered.push(document);
    return Promise.resolve({
      outcome: 'REGISTERED',
      document: requestDocument({ requestId: document.requestId, type: document.type }),
      upload: { url: 'https://storage.test/doc-1', headers: {}, expiresAt: new Date(0) },
    });
  }

  /** Archivos que no son de la solicitud: `ensureBelongs` falla como el de `files`. */
  readonly foreign = new Set<string>();

  ensureBelongs(_requestId: number, documentId: string): Promise<void> {
    return this.foreign.has(documentId) ? Promise.reject(new ForeignDocument()) : Promise.resolve();
  }

  confirm(requestId: number, documentId: string): Promise<RequestDocument> {
    return Promise.resolve(requestDocument({ requestId, id: documentId }));
  }

  listConfirmed(requestIds: number[]): Promise<RequestDocument[]> {
    return Promise.resolve(this.confirmed.filter((document) => requestIds.includes(document.requestId)));
  }
}

export const storedRequest = (
  id: number,
  status: QuoteRequestStatus = 'PENDING',
  description = 'Eje',
): QuoteRequestSnapshot => ({
  id,
  number: id,
  status,
  details: QuoteRequestDetails.reconstruct({ requestDate: '2026-11-19', customerReference: null, description }),
  factoryId: 1,
  managerId: 2,
  assigneeId: 3,
  createdByUserId: 4,
  createdAt: new Date('2026-11-20T12:00:00.000Z'),
});
