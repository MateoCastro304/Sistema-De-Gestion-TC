import { ClockPort } from '../../../src/shared/clock/clock.port';
import type { ProviderOverride } from '../harness/test-app';

/** Viernes 20/11/2026: la fecha del día (Córdoba) que fijan las pruebas de emisión. */
export const FIXED_TODAY = '2026-11-20';

/** La zona del negocio (America/Argentina/Cordoba) es UTC-3 todo el año. */
const BUSINESS_UTC_OFFSET_MS = -3 * 60 * 60 * 1000;

/** Reemplazo del reloj: `today()` es siempre `2026-11-20`. */
export const CLOCK_OVERRIDE: ProviderOverride = {
  provide: ClockPort,
  useValue: {
    today: (): string => FIXED_TODAY,
    now: (): Date => new Date('2026-11-20T15:50:00.000Z'),
    endOfDay: (date: string): Date => new Date(`${date}T23:59:59.999-03:00`),
    dateOf: (instant: Date): string => new Date(instant.getTime() + BUSINESS_UTC_OFFSET_MS).toISOString().slice(0, 10),
  } satisfies ClockPort,
};
