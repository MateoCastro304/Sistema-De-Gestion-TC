// Chequeo de deriva entre el código y la documentación de las variables de entorno (DTC-284).
//
// Compara las variables que declara el backend (la clase EnvironmentVariables de
// backend/src/config/env.validation.ts) con las que documenta infrastructure/docker/.env.example,
// contando también las comentadas (`# JWT_EXPIRATION=15m`). Lo corre la CI en cada PR.
//
// Falla si:
//   - el código declara una variable que el ejemplo no documenta: quien arme el .env.prod no la va a poner;
//   - el ejemplo documenta una variable que no usa nadie: es configuración muerta.
// Las variables que usa otro servicio y no el backend, o que no van en el ejemplo, están en las dos listas de
// abajo, con quién las usa. Sumar una es una decisión: queda a la vista en el diff.
//
//   node scripts/check-env-example.mjs
//   node scripts/check-env-example.mjs --validation <archivo.ts> --example <archivo>   (para probarlo con copias)

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** En el código y no en el ejemplo, a propósito. */
const SOLO_EN_EL_CODIGO = {
  DATABASE_URL: 'la arma docker-compose.yaml (dev, test) o el backend (prod); el ejemplo explica que no va',
};

/** En el ejemplo y no en el backend: las usa otro servicio. */
const SOLO_EN_EL_EJEMPLO = {
  POSTGRES_USER: 'Compose (servicio postgres) y DatabaseUrl',
  POSTGRES_PASSWORD: 'Compose (servicio postgres) y DatabaseUrl',
  POSTGRES_DB: 'Compose (servicio postgres) y DatabaseUrl',
  S3_BUCKET_BACKUPS: 'el servicio de backup',
  S3_CORS_ORIGINS: 'SeaweedFS (dev)',
  CONVERTER_ALLOWED_HOSTS: 'el conversor de vistas previas',
  CONVERTER_JOB_TIMEOUT_SECONDS: 'el conversor de vistas previas',
  CONVERTER_JOB_MEMORY_MB: 'el conversor de vistas previas',
  VITE_WATCH_INTERVAL: 'el frontend de dev (Vite)',
};

// Menos que esto: el patrón dejó de reconocer la clase. Mejor fallar que dar un falso verde.
const MINIMO_ESPERADO = 10;

function argumento(nombre, porDefecto) {
  const i = process.argv.indexOf(nombre);
  return i >= 0 && process.argv[i + 1] ? path.resolve(process.argv[i + 1]) : porDefecto;
}

/** Los nombres de las propiedades de la clase EnvironmentVariables (`  NOMBRE!: tipo;` o `  NOMBRE?: tipo;`). */
function variablesDelCodigo(archivo) {
  const texto = readFileSync(archivo, 'utf8');
  const inicio = texto.indexOf('class EnvironmentVariables');
  const fin = texto.indexOf('export function validate', inicio);
  if (inicio < 0 || fin < 0) {
    throw new Error(`no encuentro la clase EnvironmentVariables ni validate() en ${archivo}`);
  }
  return [...texto.slice(inicio, fin).matchAll(/^ {2}([A-Z][A-Z0-9_]*)[!?]:/gm)].map((m) => m[1]);
}

/** Las claves del ejemplo, activas (`NOMBRE=`) o comentadas (`# NOMBRE=`). */
function variablesDelEjemplo(archivo) {
  const texto = readFileSync(archivo, 'utf8');
  return new Set([...texto.matchAll(/^#?[ \t]*([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]));
}

const archivoValidacion = argumento(
  '--validation',
  path.join(RAIZ, 'backend', 'src', 'config', 'env.validation.ts'),
);
const archivoEjemplo = argumento('--example', path.join(RAIZ, 'infrastructure', 'docker', '.env.example'));
const relativo = (archivo) => path.relative(RAIZ, archivo).replace(/\\/g, '/');

const enElCodigo = variablesDelCodigo(archivoValidacion);
if (enElCodigo.length < MINIMO_ESPERADO) {
  console.error(
    `check-env-example: encontré solo ${enElCodigo.length} variables en ${relativo(archivoValidacion)}. ` +
      'Si cambió la forma de la clase EnvironmentVariables, hay que actualizar el patrón de este script.',
  );
  process.exit(1);
}
const enElEjemplo = variablesDelEjemplo(archivoEjemplo);

const sinDocumentar = enElCodigo.filter((v) => !enElEjemplo.has(v) && !(v in SOLO_EN_EL_CODIGO));
const sinUso = [...enElEjemplo].filter((v) => !enElCodigo.includes(v) && !(v in SOLO_EN_EL_EJEMPLO));

if (sinDocumentar.length === 0 && sinUso.length === 0) {
  console.log(
    `check-env-example: ✅ ${relativo(archivoEjemplo)} documenta las ${enElCodigo.length} variables del backend`,
  );
  process.exit(0);
}

for (const v of sinDocumentar) {
  console.error(
    `check-env-example: ❌ ${v} está en ${relativo(archivoValidacion)} y no en ${relativo(archivoEjemplo)}. ` +
      'Documentala (comentada si es opcional) o, si no va en el ejemplo, sumala a SOLO_EN_EL_CODIGO con el porqué.',
  );
}
for (const v of sinUso) {
  console.error(
    `check-env-example: ❌ ${v} está en ${relativo(archivoEjemplo)} y el backend no la declara. ` +
      'Si no la usa nadie, sacala; si la usa otro servicio, sumala a SOLO_EN_EL_EJEMPLO con quién la usa.',
  );
}
process.exit(1);
