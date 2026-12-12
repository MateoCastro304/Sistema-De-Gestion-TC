import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Entrada de la corrida completa de integración (`npm run test:int:all`).
 *
 * Jest arma un registro de módulos nuevo por cada archivo de test: con un
 * archivo por suite, cada una vuelve a cargar y evaluar todo el grafo de
 * `AppModule` (cientos de archivos de `src` y de `node_modules`), y eso
 * cuesta bastante más que arrancar Nest.
 *
 * Este archivo hace `require` de TODAS las suites `*.int.spec.ts` de
 * `test/modules/`, así que comparten ese registro y el grafo se carga una
 * sola vez. Cada suite sigue levantando y cerrando su propia app en su
 * `beforeAll` / `afterAll`: lo que se comparte es el código cargado, no las
 * instancias. Las suites corren en serie (`maxWorkers: 1`).
 *
 * Cada suite va dentro de un `describe('[<ruta>]')`:
 *   - el nombre del archivo queda en el reporte (`[identity/login] › …`);
 *   - los hooks que una suite declare fuera de su `describe` quedan acotados
 *     a ella y no se aplican a las demás.
 *
 * Para correr una sola suite (o filtrar por ruta) se usa `npm run test:int`,
 * que sigue siendo un archivo por suite. Ver `test/README.md`.
 *
 * Este archivo no coincide con el `testMatch` de `test:int`
 * (`modules/**\/*.int.spec.ts`), así que no se ejecuta dos veces.
 */
const SUFFIX = '.int.spec.ts';
const SUITES_DIR = join(__dirname, 'modules');

// Las `*.api.spec.ts` de supplier (`test:api`) no terminan en SUFFIX y quedan fuera.
const suites = readdirSync(SUITES_DIR, { recursive: true, encoding: 'utf8' })
  .map((path) => path.replace(/\\/g, '/'))
  .filter((path) => path.endsWith(SUFFIX))
  .sort();

if (suites.length === 0) {
  throw new Error(`No se encontró ninguna suite *${SUFFIX} bajo ${SUITES_DIR}.`);
}

for (const suite of suites) {
  describe(`[${suite.slice(0, -SUFFIX.length)}]`, () => {
    // El bloque con llaves es a propósito: `describe` no admite que el callback
    // devuelva algo, y `require` devuelve las exportaciones del módulo.
    // `require` es lo único que carga un módulo dentro del `describe`: un
    // `import` estático se evalúa al principio y fuera de él.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require(join(SUITES_DIR, suite));
  });
}
