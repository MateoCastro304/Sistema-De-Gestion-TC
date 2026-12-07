// Resuelve las fuentes que cambian con cada sprint, para que nada del harness las nombre a mano.
//
//   node scripts/lib/fuentes.mjs contrato   → ruta del contrato vigente
//   node scripts/lib/fuentes.mjs hu 37      → ruta de la HU 37 (acepta 37, 037, HU-37, CU-37)
//   node scripts/lib/fuentes.mjs prototipo  → ruta del prototipo vigente (el HTML de versión más alta)
//   node scripts/lib/fuentes.mjs prototipo buscar <texto> [--contexto <n>] [--max <n>]  → dónde aparece el texto

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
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

/** Versión del nombre de un prototipo ("… V3.1.html", "… 3.2.html" → [3, 1], [3, 2]), o null si no tiene. */
export function versionPrototipo(nombre) {
  const m = /prototipo.*?\bv?(\d+(?:\.\d+)*)\.html$/i.exec(nombre);
  return m ? m[1].split('.').map(Number) : null;
}

function compararVersiones(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/**
 * Prototipo vigente: el HTML de un solo archivo de docs/prototipo/ con la versión más alta (numérica).
 * La carpeta fuente/ no cuenta: puede estar desactualizada.
 */
export function prototipoVigente(base = RAIZ) {
  const dir = path.join(base, 'docs', 'prototipo');
  if (!existsSync(dir)) throw new Error('No existe docs/prototipo/.');
  const candidatos = readdirSync(dir)
    .map((nombre) => ({ nombre, v: versionPrototipo(nombre) }))
    .filter((c) => c.v !== null && statSync(path.join(dir, c.nombre)).isFile())
    .sort((a, b) => compararVersiones(b.v, a.v));
  if (candidatos.length === 0) throw new Error('No hay ningún prototipo con versión en docs/prototipo/ (… <versión>.html).');
  return `docs/prototipo/${candidatos[0].nombre}`;
}

/**
 * Busca un texto en el prototipo vigente. El HTML es enorme y casi sin saltos de línea (grep se cuelga):
 * devuelve hasta `max` apariciones con `contexto` caracteres antes y después, con los escapes de JS
 * (\n, \", /) pasados a texto.
 */
export function buscarEnPrototipo(texto, { contexto = 300, max = 5, base = RAIZ } = {}) {
  const html = readFileSync(path.join(base, prototipoVigente(base)), 'utf8');
  const legible = (s) =>
    s
      .replace(/\\u002F/gi, '/')
      .replace(/\\u003C/gi, '<')
      .replace(/\\u003E/gi, '>')
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '  ')
      .replace(/\\"/g, '"');
  const resultados = [];
  let total = 0;
  for (let at = html.indexOf(texto); at >= 0; at = html.indexOf(texto, at + 1)) {
    total++;
    if (resultados.length < max) {
      resultados.push({ posicion: at, texto: legible(html.slice(Math.max(0, at - contexto), at + texto.length + contexto)) });
    }
  }
  return { total, resultados };
}

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [qué, valor, ...resto] = process.argv.slice(2);
  try {
    if (qué === 'contrato') {
      console.log(contratoVigente());
    } else if (qué === 'prototipo' && valor === undefined) {
      console.log(prototipoVigente());
    } else if (qué === 'prototipo' && valor === 'buscar' && resto.length > 0) {
      const opcion = (nombre, porDefecto) => {
        const i = resto.indexOf(`--${nombre}`);
        if (i < 0) return porDefecto;
        const n = Number(resto.splice(i, 2)[1]);
        if (!Number.isInteger(n) || n < 0) throw new Error(`--${nombre} tiene que ser un entero.`);
        return n;
      };
      const contexto = opcion('contexto', 300);
      const max = opcion('max', 5);
      const texto = resto.join(' ');
      const { total, resultados } = buscarEnPrototipo(texto, { contexto, max });
      console.log(`${prototipoVigente()} · "${texto}": ${total} aparición(es)${total > max ? `, se muestran ${max}` : ''}`);
      for (const r of resultados) console.log(`\n=== @${r.posicion}\n${r.texto}`);
      if (total === 0) process.exit(1);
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
      console.error(
        'Uso: node scripts/lib/fuentes.mjs contrato | hu <nn> | prototipo | prototipo buscar <texto> [--contexto <n>] [--max <n>]',
      );
      process.exit(64);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
