import { ClockPort } from '../../../../../shared/clock/clock.port';
import { SystemClock } from '../../../../../shared/clock/system-clock';

/** Reloj fijo para los specs: hoy es el 20/11/2026. */
export class FixedClock extends ClockPort {
  now(): Date {
    return new Date('2026-11-20T12:00:00.000Z');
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
