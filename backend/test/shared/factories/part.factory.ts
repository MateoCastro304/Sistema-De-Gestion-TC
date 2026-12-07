import { getPrisma } from '../harness/test-app';

/** Mismo criterio que el contrato: minúsculas, sin acentos, sin espacios ni guiones. */
function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[\s-]/g, '');
}

type PartBodyOverrides = {
  mode?: string;
  partId?: number;
  drawingNumber?: string;
  revision?: string | null;
  variant?: string;
  name?: string;
};

/** Objeto `part` del cuerpo de `POST /quotations/{id}/items` (pieza nueva con plano). No toca la base. */
export function aPartBody(overrides: PartBodyOverrides = {}): Record<string, unknown> {
  return {
    mode: 'NEW',
    drawingNumber: 'EDA-PL-1043',
    revision: null,
    name: 'Eje de transmisión',
    ...overrides,
  };
}

type PartOverrides = {
  factoryId: number;
  createdByUserId: number;
  /** Sin número de plano = pieza sin plano: hace falta `internalSequence` y `factoryCode`. */
  drawingNumber?: string | null;
  revision?: string | null;
  variant?: string | null;
  name?: string;
  internalSequence?: number;
  factoryCode?: string;
};

let sequence = 0;

/** Guarda una pieza con Prisma, con las claves normalizadas como las calcula la aplicación. */
export async function createPart(overrides: PartOverrides) {
  sequence += 1;
  const hasDrawing = overrides.drawingNumber !== undefined && overrides.drawingNumber !== null;
  const sequenceNumber = overrides.internalSequence;

  return getPrisma().part.create({
    data: {
      factoryId: overrides.factoryId,
      createdByUserId: overrides.createdByUserId,
      name: overrides.name ?? `Pieza de prueba ${sequence}`,
      ...(hasDrawing
        ? {
            drawingNumber: overrides.drawingNumber,
            drawingKey: normalizeKey(overrides.drawingNumber as string),
            revision: overrides.revision ?? null,
            revisionKey: overrides.revision ? normalizeKey(overrides.revision) : '',
            variant: overrides.variant ?? null,
            variantKey: overrides.variant ? normalizeKey(overrides.variant) : '',
          }
        : {
            internalSequence: sequenceNumber,
            internalCode: `${overrides.factoryCode}-${String(sequenceNumber).padStart(4, '0')}`,
          }),
    },
  });
}
