// Presupuesto de las pruebas de integración: cada archivo tiene un cupo, que sale de su plan de tests
// aprobado. Se cuenta sobre el reporte JSON de Jest, así que cada fila de un `it.each` vale por una.
// Lo usa scripts/verificar.mjs.

export const ARCHIVO_CUPOS = 'scripts/presupuesto-integracion.json';

// La suite central recorre las rutas de toda la aplicación: crece con ella, no con una historia.
const EXENTAS = new Set(['identity/authorization']);

/** El `describe` de afuera es `[<ruta de la suite>]` (lo agrega backend/test/int-all/load-shard.ts). */
function porSuite(reporte) {
  const suites = new Map();
  for (const { ancestorTitles, duration } of reporte.testResults.flatMap((r) => r.assertionResults)) {
    const suite = /^\[(.+)\]$/.exec(ancestorTitles[0] ?? '')?.[1];
    if (!suite) throw new Error(`El reporte trae una prueba sin el nombre de su suite: ${ancestorTitles.join(' › ')}`);
    const actual = suites.get(suite) ?? { suite, cantidad: 0, ms: 0 };
    actual.cantidad += 1;
    actual.ms += duration ?? 0;
    suites.set(suite, actual);
  }
  if (suites.size === 0) throw new Error('El reporte de integración no trae ninguna prueba.');
  return [...suites.values()];
}

export function contarPorSuite(reporte) {
  return Object.fromEntries(porSuite(reporte).map(({ suite, cantidad }) => [suite, cantidad]));
}

/** Las suites que más tardan, por la suma de sus pruebas (sin los `beforeAll` ni los `afterAll`). */
export function masLentas(reporte, n = 5) {
  return porSuite(reporte)
    .sort((a, b) => b.ms - a.ms)
    .slice(0, n)
    .map(({ suite, cantidad, ms }) => ({ suite, cantidad, segundos: ms / 1000 }));
}

/**
 * Compara lo ejecutado con los cupos. `problemas` hace fallar la verificación; `avisos` solo se muestra
 * (ejecutar menos puede ser un caso del plan sin escribir o un recorte sin anotar).
 */
export function revisarCupos(conteo, cupos) {
  const problemas = [];
  const avisos = [];
  for (const [suite, cantidad] of Object.entries(conteo)) {
    if (EXENTAS.has(suite)) continue;
    const cupo = cupos[suite];
    if (cupo === undefined) {
      problemas.push(`${suite}: ejecuta ${cantidad} pruebas y no tiene cupo en ${ARCHIVO_CUPOS}.`);
    } else if (cantidad > cupo) {
      problemas.push(`${suite}: ejecuta ${cantidad} pruebas y su cupo es ${cupo}.`);
    } else if (cantidad < cupo) {
      avisos.push(`${suite}: ejecuta ${cantidad} de ${cupo}: falta un caso del plan, o hay que bajar el cupo.`);
    }
  }
  for (const suite of Object.keys(cupos)) {
    if (!(suite in conteo)) problemas.push(`${suite}: tiene cupo y no ejecuta ninguna prueba: escribilas o borrá la entrada.`);
  }
  return { problemas, avisos };
}

/** Cupos nuevos o más altos que los de `anterior`: cada uno tiene que venir de un plan aprobado. */
export function cuposQueSuben(actual, anterior) {
  return Object.entries(actual)
    .filter(([suite, cupo]) => !(suite in anterior) || cupo > anterior[suite])
    .map(([suite, cupo]) => (suite in anterior ? `${suite} ${anterior[suite]} → ${cupo}` : `${suite} nuevo (${cupo})`));
}
