// Resuelve las fuentes que cambian con cada sprint, para que nada del harness las nombre a mano.
//
//   node scripts/lib/fuentes.mjs contrato   → ruta del contrato vigente
//   node scripts/lib/fuentes.mjs hu 37      → ruta de la HU 37 (acepta 37, 037, HU-37, CU-37)

import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const aPosix = (p) => p.replace(/\\/g, '/');

/** Contrato vigente: el docs/api-contract/API_CONTRACT_SPRINT_<n>.md con el <n> más alto (numérico). */
export function contratoVigente(base = RAIZ) {
  const dir = path.join(base, 'docs', 'api-contract');
  if (!existsSync(dir)) throw new Error('No existe docs/api-contract/.');
  const candidatos = readdirSync(dir)
    .map((nombre) => ({ nombre, n: /^API_CONTRACT_SPRINT_(\d+)\.md$/i.exec(nombre)?.[1] }))
    .filter((c) => c.n !== undefined)
    .sort((a, b) => Number(b.n) - Number(a.n));
  if (candidatos.length === 0) throw new Error('No hay ningún docs/api-contract/API_CONTRACT_SPRINT_<n>.md.');
  return `docs/api-contract/${candidatos[0].nombre}`;
}

/** Id normalizado: la parte entera a dos dígitos y el sub-número, si hay, tal cual ("14", "14.3"). */
function idNormalizado(entero, sub) {
  return sub === undefined ? entero.padStart(2, '0') : `${entero.padStart(2, '0')}.${Number(sub)}`;
}

/**
 * Número de HU normalizado ("37", "HU-37", "cu-7" → "37", "07"; "HU-14.3" → "14.3").
 * Null si no se entiende.
 */
export function numeroHU(entrada) {
  const m = /^(?:(?:HU|CU)-?)?0*(\d+)(?:\.(\d+))?$/i.exec(String(entrada).trim());
  return m ? idNormalizado(m[1], m[2]) : null;
}

function archivosRecursivos(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((nombre) => {
    const abs = path.join(dir, nombre);
    return statSync(abs).isDirectory() ? archivosRecursivos(abs) : [abs];
  });
}

/**
 * Ruta de la HU en docs/dominio/historias-de-usuario/**\/hu-<nn>-*.md (<nn> puede llevar sub-número: hu-14.3-*.md).
 * Devuelve null si no existe; lanza un error si hay más de una.
 */
export function rutaHU(entrada, base = RAIZ) {
  const nn = numeroHU(entrada);
  if (!nn) throw new Error(`"${entrada}" no es un número de HU.`);
  const dir = path.join(base, 'docs', 'dominio', 'historias-de-usuario');
  const encontradas = archivosRecursivos(dir).filter((abs) => {
    const m = /^hu-0*(\d+)(?:\.(\d+))?-.+\.md$/i.exec(path.basename(abs));
    return m && idNormalizado(m[1], m[2]) === nn;
  });
  if (encontradas.length > 1) {
    throw new Error(`Hay más de una HU-${nn}: ${encontradas.map((a) => aPosix(path.relative(base, a))).join(', ')}`);
  }
  return encontradas.length ? aPosix(path.relative(base, encontradas[0])) : null;
}

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [qué, valor] = process.argv.slice(2);
  try {
    if (qué === 'contrato') {
      console.log(contratoVigente());
    } else if (qué === 'hu' && valor) {
      const ruta = rutaHU(valor);
      if (!ruta) {
        console.error(
          `No existe la HU-${numeroHU(valor)} en docs/dominio/historias-de-usuario/. Pedile al usuario que la cargue (hu-${numeroHU(valor)}-<slug>.md en la carpeta de su sprint).`,
        );
        process.exit(1);
      }
      console.log(ruta);
    } else {
      console.error('Uso: node scripts/lib/fuentes.mjs contrato | hu <nn>');
      process.exit(64);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
