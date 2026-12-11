/**
 * Fechas de la solicitud. La fecha de solicitud es un día (`AAAA-MM-DD`,
 * contrato §4) y "hoy" es el de Córdoba, el taller.
 */

const dayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' })

/** Hoy en Córdoba, `AAAA-MM-DD`: la fecha que propone el formulario. */
export function todayInCordoba(): string {
  return dayFormatter.format(new Date())
}

/** `AAAA-MM-DD` → `DD/MM/AAAA`, como la muestran el listado y la revisión. */
export function formatDay(iso: string): string {
  const [year, month, day] = iso.split('-')
  return `${day}/${month}/${year}`
}
