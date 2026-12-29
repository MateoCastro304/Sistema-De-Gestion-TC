import { BUSINESS_TIME_ZONE, SystemClock } from '../../src/shared/clock/system-clock';

/** La zona del negocio (America/Argentina/Cordoba) es UTC-3 todo el año. */
const BUSINESS_UTC_OFFSET = '-03:00';
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

/**
 * Hace que la aplicación crea que es otro momento, para cargar datos con fechas pasadas: así los vencimientos, las
 * fechas de entrega y los historiales salen de las mismas reglas que usa la app. Alcanza a todos los `SystemClock`
 * porque `today()` sale de `now()`. Siempre termina con `restore()`.
 */
export class DemoClock {
  // Se guarda para volver a ponerlo en el prototipo, no para llamarlo suelto.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  private readonly realNow = SystemClock.prototype.now;
  private readonly business = new SystemClock(BUSINESS_TIME_ZONE);
  private readonly startOfToday: number;

  constructor() {
    // El día real: se calcula antes de que la demo mueva el reloj.
    const today = this.business.today();
    this.startOfToday = Date.parse(`${today}T00:00:00${BUSINESS_UTC_OFFSET}`);
  }

  /** Fija el reloj `daysAgo` días atrás a la `hour` del negocio, sin pasar nunca del momento real. */
  travelTo(daysAgo: number, hour = 10): Date {
    const instant = Math.min(this.startOfToday - daysAgo * DAY_MS + hour * HOUR_MS, Date.now());
    SystemClock.prototype.now = () => new Date(instant);
    return new Date(instant);
  }

  /** El día del negocio de un instante, `YYYY-MM-DD`. */
  dateOf(instant: Date): string {
    return this.business.dateOf(instant);
  }

  /** Días corridos desde `date` (`YYYY-MM-DD`) hasta hoy. */
  daysSince(date: string): number {
    return Math.round((this.startOfToday - Date.parse(`${date}T00:00:00${BUSINESS_UTC_OFFSET}`)) / DAY_MS);
  }

  restore(): void {
    SystemClock.prototype.now = this.realNow;
  }
}
