/**
 * Suma días hábiles a una fecha: de lunes a viernes, sin feriados (RN30). La fecha de partida no cuenta: el primer
 * día hábil es el siguiente.
 */
export class BusinessDays {
  private static readonly DAY_MS = 86_400_000;

  /** `date` y el resultado son `YYYY-MM-DD`. */
  static add(date: string, days: number): string {
    let current = new Date(`${date}T00:00:00.000Z`);
    let remaining = days;
    while (remaining > 0) {
      current = new Date(current.getTime() + BusinessDays.DAY_MS);
      const weekday = current.getUTCDay();
      if (weekday !== 0 && weekday !== 6) {
        remaining -= 1;
      }
    }
    return current.toISOString().slice(0, 10);
  }
}
