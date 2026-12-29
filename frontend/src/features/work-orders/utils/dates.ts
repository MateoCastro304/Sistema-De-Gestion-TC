/**
 * Fechas de la orden de trabajo. La entrega pactada es un día (`AAAA-MM-DD`,
 * contrato §4); se muestra como en el prototipo.
 */

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

/** `AAAA-MM-DD` → `DD/MM/AAAA`. */
export function formatDay(iso: string): string {
  const [year, month, day] = iso.split('-')
  return `${day}/${month}/${year}`
}

/** `AAAA-MM-DD` → "lunes 21/12/2026", como el detalle y el aviso de demora del prototipo. */
export function formatWeekdayDay(iso: string): string {
  const weekday = WEEKDAYS[new Date(`${iso}T12:00:00.000Z`).getUTCDay()]
  return `${weekday} ${formatDay(iso)}`
}
