import { getPrisma } from '../harness/test-app';
import { clearCustomersTables } from './customers-db';
import { createEmployee } from './employee.factory';
import { createManager } from './manager.factory';
import { createUser } from './user.factory';

/** Cuerpo de `POST /quotation-requests` con los nombres del contrato. No toca la base. */
export function aQuotationRequestBody(overrides: Record<string, unknown> = {}) {
  return {
    factoryId: '1',
    managerId: '1',
    requestDate: '2026-11-19',
    customerReference: '4512',
    description: 'Eje de transmisión para la línea de envasado, según plano EDA-PL-1043.',
    assigneeId: 1,
    ...overrides,
  };
}

let assigneeSequence = 0;

type AssigneeOverrides = { firstName?: string; lastName?: string; roles?: string[]; isActive?: boolean };

/** Guarda un empleado con su usuario. Por defecto, un Encargado de Cotización activo. */
export async function createAssignee(overrides: AssigneeOverrides = {}) {
  assigneeSequence += 1;
  const firstName = overrides.firstName ?? 'Federico';
  const lastName = overrides.lastName ?? 'Paz';
  const employee = await createEmployee({ firstName, lastName });
  const user = await createUser(
    employee.id,
    `cot-ec-${assigneeSequence}`,
    overrides.roles ?? ['EC'],
    overrides.isActive ?? true,
  );

  return { id: user.id, username: user.username, firstName, lastName };
}

let requestSequence = 0;

type QuotationRequestOverrides = {
  /** Usuario existente (`api.userId`): quien la registró y, si no se pasa otro, el asignado. */
  userId: number;
  manager?: { factoryId: number; id: number };
  assigneeId?: number;
  number?: number;
  requestDate?: string;
  customerReference?: string | null;
  description?: string;
};

/** Minúsculas, sin acentos y con espacios colapsados, como la columna `description_key`. */
function textKey(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Guarda una solicitud en `PENDING`, sin cotizaciones ni documentación. */
export async function createQuotationRequest(overrides: QuotationRequestOverrides) {
  requestSequence += 1;
  const manager = overrides.manager ?? (await createManager());
  const description = overrides.description ?? `Solicitud almacenada ${requestSequence}`;
  const status = await getPrisma().status.findUniqueOrThrow({
    where: { scope_name: { scope: 'QUOTE_REQUEST', name: 'PENDING' } },
  });

  return getPrisma().quoteRequest.create({
    data: {
      number: overrides.number ?? 700_000 + requestSequence,
      statusId: status.id,
      managerFactoryId: manager.factoryId,
      managerCustomerId: manager.id,
      assignedUserId: overrides.assigneeId ?? overrides.userId,
      createdByUserId: overrides.userId,
      requestDate: new Date(overrides.requestDate ?? '2026-11-19'),
      customerReference: overrides.customerReference ?? null,
      description,
      descriptionKey: textKey(description),
    },
  });
}

/**
 * Limpieza de lo que tocan las pruebas de solicitudes, hijas primero. Los
 * archivos apuntan a usuarios: hay que correrla también al cerrar la suite.
 */
export async function clearQuotingTables(): Promise<void> {
  await getPrisma().file.deleteMany();
  await clearCustomersTables();
}

/** Foto completa de solicitudes, cotizaciones y archivos, para comparar antes y después de un error. */
export async function snapshotQuotingDb() {
  const prisma = getPrisma();
  return {
    requests: await prisma.quoteRequest.findMany({ orderBy: { id: 'asc' } }),
    quotes: await prisma.quote.findMany({ orderBy: { id: 'asc' } }),
    files: await prisma.file.findMany({ orderBy: { id: 'asc' } }),
  };
}
