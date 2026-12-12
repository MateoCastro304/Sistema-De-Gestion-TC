// Estado de verificación por área (backend/ y frontend/): hash de los cambios y marcas en .claude/state/.
// Lo usan scripts/verificar.mjs (escribe las marcas), scripts/init.mjs y el hook de cierre (las comparan).

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { raiz } from './comun.mjs';

/** Áreas que se verifican por separado. La carpeta es el prefijo de sus archivos. */
export const AREAS = ['backend', 'frontend'];

function git(args, base) {
  return execFileSync('git', args, { cwd: base, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
}

const sinCR = (texto) => texto.replace(/\r\n/g, '\n');

/** Archivos del área cambiados respecto de HEAD, versionados o no (rutas con `/`). */
export function archivosCambiados(base = raiz(), area = 'backend') {
  const versionados = git(['diff', 'HEAD', '--name-only', '--', `${area}/`], base);
  const nuevos = git(['ls-files', '--others', '--exclude-standard', '--', `${area}/`], base);
  return [...new Set(`${versionados}\n${nuevos}`.split('\n').map((l) => l.trim()).filter(Boolean))].sort();
}

/**
 * Hash del área para las marcas de verificación. El backend usa el de sus cambios respecto de HEAD; el
 * frontend, el de su contenido (commitear lo verificado no invalida su marca).
 */
export function hashArea(area, base = raiz()) {
  return area === 'frontend' ? hashContenido(area, base) : hashCambios(area, base);
}

/**
 * Hash de los cambios del área respecto de HEAD. Incluye los archivos nuevos sin versionar: un archivo nuevo
 * no aparece en `git diff`. Los finales de línea se normalizan.
 */
function hashCambios(area, base) {
  const h = createHash('sha256');
  h.update(sinCR(git(['diff', 'HEAD', '--no-ext-diff', '--binary', '--', `${area}/`], base)));
  const nuevos = git(['ls-files', '--others', '--exclude-standard', '--', `${area}/`], base)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .sort();
  for (const rel of nuevos) {
    h.update(`\0${rel}\0`);
    const abs = path.join(base, rel);
    if (existsSync(abs)) h.update(sinCR(readFileSync(abs, 'utf8')));
  }
  return h.digest('hex');
}

/**
 * Hash del contenido del área tal como está en disco: los archivos versionados y los nuevos sin versionar
 * (no los ignorados). No depende de HEAD, así que commitear lo que se verificó no invalida la marca; cualquier
 * cambio de contenido, archivo nuevo o archivo borrado sí. Los finales de línea se normalizan.
 */
/** Orden por código de carácter: el mismo en cualquier máquina (sin depender del idioma). */
function porCodigo(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function hashContenido(area, base) {
  const h = createHash('sha256');
  const archivos = [
    ...new Set(
      git(['ls-files', '--cached', '--others', '--exclude-standard', '--', `${area}/`], base)
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    ),
  ].sort(porCodigo);
  for (const rel of archivos) {
    h.update(`\0${rel}\0`);
    const abs = path.join(base, rel);
    // Un versionado que se borró sigue en el índice: cuenta como cambio.
    h.update(existsSync(abs) ? sinCR(readFileSync(abs, 'utf8')) : '\0borrado\0');
  }
  return h.digest('hex');
}

export const hashBackend = (base = raiz()) => hashArea('backend', base);

const dirEstado = (base) => path.join(base, '.claude', 'state');
// Las marcas del backend conservan sus nombres de siempre.
const MARCAS = {
  backend: { completa: 'verificado.json', rapida: 'verificado-rapido.json' },
  frontend: { completa: 'verificado-front.json', rapida: 'verificado-front-rapido.json' },
};

export function leerMarca(tipo, base = raiz(), area = 'backend') {
  const archivo = path.join(dirEstado(base), MARCAS[area][tipo]);
  if (!existsSync(archivo)) return null;
  try {
    return JSON.parse(readFileSync(archivo, 'utf8'));
  } catch {
    return null;
  }
}

export function escribirMarca(tipo, datos, base = raiz(), area = 'backend') {
  mkdirSync(dirEstado(base), { recursive: true });
  writeFileSync(path.join(dirEstado(base), MARCAS[area][tipo]), `${JSON.stringify(datos, null, 2)}\n`);
}

const archivoSesion = (sesion, base) => path.join(dirEstado(base), 'sesiones', `${String(sesion).replace(/[^\w-]/g, '_')}.json`);

/** Anota que la sesión tocó un archivo de un área (backend/ o frontend/). */
export function anotarSesion(sesion, rel, base = raiz()) {
  const archivo = archivoSesion(sesion, base);
  mkdirSync(path.dirname(archivo), { recursive: true });
  let datos = { archivos: [] };
  if (existsSync(archivo)) {
    try {
      datos = JSON.parse(readFileSync(archivo, 'utf8'));
    } catch {
      // se reescribe
    }
  }
  if (!Array.isArray(datos.archivos)) datos.archivos = [];
  if (!datos.archivos.includes(rel)) datos.archivos.push(rel);
  writeFileSync(archivo, `${JSON.stringify(datos, null, 2)}\n`);
}

/** Áreas que tocó la sesión, según lo que anotó registrar.mjs. */
export function areasDeSesion(sesion, base = raiz()) {
  if (!sesion) return [];
  const archivo = archivoSesion(sesion, base);
  if (!existsSync(archivo)) return [];
  let archivos = [];
  try {
    archivos = JSON.parse(readFileSync(archivo, 'utf8')).archivos || [];
  } catch {
    return ['backend']; // ilegible: se asume lo más estricto de antes
  }
  return AREAS.filter((area) => archivos.some((f) => String(f).startsWith(`${area}/`)));
}

export const sesionTocoBackend = (sesion, base = raiz()) => areasDeSesion(sesion, base).includes('backend');
