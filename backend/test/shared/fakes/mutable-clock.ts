const HOUR = 60 * 60 * 1000;

/**
 * Reloj que la prueba mueve a mano: los reintentos y los bloqueos de la cola dependen de `now()`.
 * Tiene la forma de `ClockPort` (`today`, `now`, `endOfDay`). La fecha del día es la de Córdoba (UTC-3).
 *
 * Se pasa al arrancar la app: `{ provide: ClockPort, useValue: clock }`.
 */
export class MutableClock {
  private current: Date;

  constructor(start: string | Date) {
    this.current = new Date(start);
  }

  /** Lleva el reloj a un instante. */
  set(value: string | Date): void {
    this.current = new Date(value);
  }

  /** Avanza el reloj `milliseconds`. */
  advance(milliseconds: number): void {
    this.current = new Date(this.current.getTime() + milliseconds);
  }

  now(): Date {
    return new Date(this.current);
  }

  today(): string {
    return new Date(this.current.getTime() - 3 * HOUR).toISOString().slice(0, 10);
  }

  endOfDay(date: string): Date {
    return new Date(`${date}T23:59:59.999-03:00`);
  }
}
