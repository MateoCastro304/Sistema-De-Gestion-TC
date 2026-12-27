import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { SystemClock } from '../../../../../../shared/clock/system-clock';
import type { ProcessPendingPreviews } from '../process-pending-previews.use-case';

/** Reloj que los tests adelantan a mano. */
export class AdjustableClock extends ClockPort {
  private instant = new Date('2026-11-20T12:00:00.000Z');

  advanceSeconds(seconds: number): void {
    this.instant = new Date(this.instant.getTime() + seconds * 1000);
  }

  now(): Date {
    return this.instant;
  }

  dateOf(instant: Date): string {
    return new SystemClock().dateOf(instant);
  }

  today(): string {
    return this.instant.toISOString().slice(0, 10);
  }

  endOfDay(date: string): Date {
    return new Date(`${date}T23:59:59.999Z`);
  }
}

/** En lugar de `ProcessPendingPreviews` cuando lo que se prueba no es el procesamiento: cuenta cuántas veces se lo pidió. */
export class PreviewProcessingSpy {
  calls = 0;
  /** Para simular que el procesamiento falla al arrancar. */
  failWith: Error | null = null;

  execute(): Promise<void> {
    this.calls += 1;
    return this.failWith ? Promise.reject(this.failWith) : Promise.resolve();
  }
}

export const noPreviews = (): ProcessPendingPreviews => new PreviewProcessingSpy() as unknown as ProcessPendingPreviews;
