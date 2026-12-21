import { ClockPort } from '../../../src/shared/clock/clock.port';
import type { ProviderOverride } from '../harness/test-app';

/**
 * Reloj al que se le fija el día (`YYYY-MM-DD`, fecha de Córdoba) y se lo puede cambiar entre corridas.
 * `now()` es la corrida de las 00:05 de Córdoba de ese día (`<día>T03:05:00.000Z`).
 */
export class MutableClock {
  private day = '2026-12-01';

  setToday(day: string): void {
    this.day = day;
  }

  today = (): string => this.day;
  now = (): Date => new Date(`${this.day}T03:05:00.000Z`);
  endOfDay = (date: string): Date => new Date(`${date}T23:59:59.999-03:00`);
}

export function clockOverride(clock: MutableClock): ProviderOverride {
  return { provide: ClockPort, useValue: clock };
}
