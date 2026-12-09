import { ClockPort } from '../../../src/shared/clock/clock.port';
import type { ProviderOverride } from '../harness/test-app';

/** Viernes 20/11/2026: la fecha del día (Córdoba) que fijan las pruebas de emisión. */
export const FIXED_TODAY = '2026-11-20';

/** Reemplazo del reloj: `today()` es siempre `2026-11-20`. */
export const CLOCK_OVERRIDE: ProviderOverride = {
  provide: ClockPort,
  useValue: {
    today: (): string => FIXED_TODAY,
    now: (): Date => new Date('2026-11-20T15:50:00.000Z'),
    endOfDay: (date: string): Date => new Date(`${date}T23:59:59.999-03:00`),
  },
};
