import { ClockPort } from '../../../../../../shared/clock/clock.port';

/** Reloj que los tests adelantan a mano. */
export class AdjustableClock extends ClockPort {
  private instant = new Date('2026-11-20T12:00:00.000Z');

  advanceSeconds(seconds: number): void {
    this.instant = new Date(this.instant.getTime() + seconds * 1000);
  }

  now(): Date {
    return this.instant;
  }

  today(): string {
    return this.instant.toISOString().slice(0, 10);
  }

  endOfDay(date: string): Date {
    return new Date(`${date}T23:59:59.999Z`);
  }
}
