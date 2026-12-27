import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Carga de la corrida completa de integración (`npm run test:int:all`).
 *
 * Jest arma un registro de módulos nuevo por cada archivo de test: con un
 * archivo por suite, cada una vuelve a cargar y evaluar todo el grafo de
 * `AppModule` (cientos de archivos de `src` y de `node_modules`), y eso
 * cuesta bastante más que arrancar Nest.
 *
 * Por eso las suites se reparten en tantas partes como workers haya, y cada
 * `shard-<n>.entry.spec.ts` hace `require` de las suyas: comparten registro y
 * el grafo se carga una vez por worker. Cada suite sigue levantando y cerrando
 * su propia app en su `beforeAll` / `afterAll`. Dentro de una parte corren en
 * serie, sobre la base de su worker.
 *
 * Cada suite va dentro de un `describe('[<ruta>]')`:
 *   - el nombre del archivo queda en el reporte (`[identity/login] › …`);
 *   - los hooks que una suite declare fuera de su `describe` quedan acotados
 *     a ella y no se aplican a las demás.
 *
 * Para correr una sola suite (o filtrar por ruta) se usa `npm run test:int`,
 * que sigue siendo un archivo por suite. Ver `test/README.md`.
 */

/** Cantidad de partes; la define `jest-integration-all.config.ts`. */
declare const INT_SHARDS: number;

const SUFFIX = '.int.spec.ts';
const SUITES_DIR = join(__dirname, '..', 'modules');

/**
 * Reparte por tamaño de archivo, como aproximación de la duración: de mayor a
 * menor, cada suite va a la parte más liviana.
 */
function suitesOfShard(shard: number): string[] {
  // Las `*.api.spec.ts` de supplier (`test:api`) no terminan en SUFFIX y quedan fuera.
  const suites = readdirSync(SUITES_DIR, { recursive: true, encoding: 'utf8' })
    .map((path) => path.replace(/\\/g, '/'))
    .filter((path) => path.endsWith(SUFFIX))
    .map((path) => ({ path, size: statSync(join(SUITES_DIR, path)).size }))
    .sort((a, b) => b.size - a.size || a.path.localeCompare(b.path));

  if (suites.length === 0) {
    throw new Error(`No se encontró ninguna suite *${SUFFIX} bajo ${SUITES_DIR}.`);
  }

  const shards = Array.from({ length: INT_SHARDS }, () => ({ size: 0, paths: [] as string[] }));
  for (const { path, size } of suites) {
    const lightest = shards.reduce((min, current) => (current.size < min.size ? current : min));
    lightest.size += size;
    lightest.paths.push(path);
  }

  return shards[shard - 1].paths.sort();
}

export function loadShard(shard: number): void {
  for (const suite of suitesOfShard(shard)) {
    describe(`[${suite.slice(0, -SUFFIX.length)}]`, () => {
      // El bloque con llaves es a propósito: `describe` no admite que el callback
      // devuelva algo, y `require` devuelve las exportaciones del módulo.
      // `require` es lo único que carga un módulo dentro del `describe`: un
      // `import` estático se evalúa al principio y fuera de él.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require(join(SUITES_DIR, suite));
    });
  }
}
