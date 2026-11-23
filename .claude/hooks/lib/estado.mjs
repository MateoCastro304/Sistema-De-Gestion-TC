// Estado de verificación del backend: hash de los cambios y marcas en .claude/state/.
// Lo usan scripts/verificar.mjs (escribe las marcas) y el hook de cierre (las compara).

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { raiz } from './comun.mjs';

function git(args, base) {
  return execFileSync('git', args, { cwd: base, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
}

const sinCR = (texto) => texto.replace(/\r\n/g, '\n');

/** Archivos de backend/ cambiados respecto de HEAD, versionados o no (rutas con `/`). */
export function archivosCambiados(base = raiz()) {
  const versionados = git(['diff', 'HEAD', '--name-only', '--', 'backend/'], base);
  const nuevos = git(['ls-files', '--others', '--exclude-standard', '--', 'backend/'], base);
  return [...new Set(`${versionados}\n${nuevos}`.split('\n').map((l) => l.trim()).filter(Boolean))].sort();
}

/**
 * Hash de los cambios de backend/ respecto de HEAD. Incluye los archivos nuevos sin versionar:
 * un caso de uso nuevo no aparece en `git diff`. Los finales de línea se normalizan.
 */
export function hashBackend(base = raiz()) {
  const h = createHash('sha256');
  h.update(sinCR(git(['diff', 'HEAD', '--no-ext-diff', '--binary', '--', 'backend/'], base)));
  const nuevos = git(['ls-files', '--others', '--exclude-standard', '--', 'backend/'], base)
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

const dirEstado = (base) => path.join(base, '.claude', 'state');
const MARCAS = { completa: 'verificado.json', rapida: 'verificado-rapido.json' };

export function leerMarca(tipo, base = raiz()) {
  const archivo = path.join(dirEstado(base), MARCAS[tipo]);
  if (!existsSync(archivo)) return null;
  try {
    return JSON.parse(readFileSync(archivo, 'utf8'));
  } catch {
    return null;
  }
}

export function escribirMarca(tipo, datos, base = raiz()) {
  mkdirSync(dirEstado(base), { recursive: true });
  writeFileSync(path.join(dirEstado(base), MARCAS[tipo]), `${JSON.stringify(datos, null, 2)}\n`);
}

const archivoSesion = (sesion, base) => path.join(dirEstado(base), 'sesiones', `${String(sesion).replace(/[^\w-]/g, '_')}.json`);

/** Anota que la sesión tocó un archivo de backend/. */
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
  if (!datos.archivos.includes(rel)) datos.archivos.push(rel);
  writeFileSync(archivo, `${JSON.stringify(datos, null, 2)}\n`);
}

export function sesionTocoBackend(sesion, base = raiz()) {
  return Boolean(sesion) && existsSync(archivoSesion(sesion, base));
}
