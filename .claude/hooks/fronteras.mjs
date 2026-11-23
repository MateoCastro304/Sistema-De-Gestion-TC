// Fronteras y capas del backend (F1…F6, ver lib/fronteras-reglas.mjs).
//
// Como hook PostToolUse (Edit | Write | MultiEdit): analiza el archivo recién editado. Si tiene una
// violación que no está en la línea base, sale con exit 2 y el agente la corrige en el momento.
//
// Como CLI:
//   node .claude/hooks/fronteras.mjs --todo             revisa todo backend/src y la línea base
//   node .claude/hooks/fronteras.mjs --archivos a b c   revisa esos archivos
//   node .claude/hooks/fronteras.mjs --semilla          imprime la línea base para las violaciones actuales
// Exit 1 si hay violaciones nuevas.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { leerStdin, parsear, raiz, relativa } from './lib/comun.mjs';
import { analizar, seAnaliza, clave, DESCRIPCION } from './lib/fronteras-reglas.mjs';

const BASE = raiz();
const LINEA_BASE = path.join(BASE, '.claude', 'hooks', 'desvios-conocidos.json');

function cargarLineaBase() {
  if (!existsSync(LINEA_BASE)) return [];
  const datos = JSON.parse(readFileSync(LINEA_BASE, 'utf8'));
  return Array.isArray(datos) ? datos : datos.desvios || [];
}

function analizarArchivo(rel) {
  const abs = path.join(BASE, rel);
  if (!existsSync(abs)) return [];
  return analizar(rel, readFileSync(abs, 'utf8')).map((v) => ({ ...v, archivo: rel }));
}

function archivosDelBackend(dir = path.join(BASE, 'backend', 'src')) {
  const lista = [];
  if (!existsSync(dir)) return lista;
  for (const nombre of readdirSync(dir)) {
    const abs = path.join(dir, nombre);
    if (statSync(abs).isDirectory()) {
      if (nombre !== 'node_modules' && nombre !== 'generated') lista.push(...archivosDelBackend(abs));
    } else {
      const rel = relativa(abs, BASE);
      if (rel && seAnaliza(rel)) lista.push(rel);
    }
  }
  return lista;
}

function separar(violaciones, lineaBase) {
  const conocidas = new Set(lineaBase.map((d) => clave(d.archivo, d.chequeo)));
  return {
    nuevas: violaciones.filter((v) => !conocidas.has(clave(v.archivo, v.chequeo))),
    conocidas: violaciones.filter((v) => conocidas.has(clave(v.archivo, v.chequeo))),
  };
}

function formatear(violaciones) {
  const porChequeo = new Map();
  for (const v of violaciones) {
    if (!porChequeo.has(v.chequeo)) porChequeo.set(v.chequeo, []);
    porChequeo.get(v.chequeo).push(v);
  }
  const lineas = [];
  for (const [chequeo, lista] of [...porChequeo].sort()) {
    lineas.push(`${chequeo}: ${DESCRIPCION[chequeo]}`);
    for (const v of lista) lineas.push(`  - ${v.archivo}:${v.linea} — ${v.detalle}`);
  }
  return lineas.join('\n');
}

// ---------------------------------------------------------------------------

const args = process.argv.slice(2);

if (args.length === 0) {
  // Modo hook.
  const evento = parsear(leerStdin());
  const entrada = evento?.tool_input || {};
  const rel = relativa(entrada.file_path || entrada.notebook_path, BASE);
  if (!rel || !seAnaliza(rel)) process.exit(0);
  let lineaBase = [];
  try {
    lineaBase = cargarLineaBase();
  } catch {
    // Una línea base rota no debe bloquear las ediciones: la reporta --todo.
  }
  const { nuevas } = separar(analizarArchivo(rel), lineaBase);
  if (nuevas.length === 0) process.exit(0);
  process.stderr.write(
    `[fronteras] ${rel} tiene violaciones de arquitectura (rules/backend.md). Corregilas ahora:\n${formatear(nuevas)}\n`,
  );
  process.exit(2);
}

const modo = args[0];
const lineaBase = cargarLineaBase();

if (modo === '--semilla') {
  const violaciones = archivosDelBackend().flatMap(analizarArchivo);
  const vistas = new Map();
  for (const v of violaciones) {
    const k = clave(v.archivo, v.chequeo);
    if (!vistas.has(k)) vistas.set(k, { archivo: v.archivo, chequeo: v.chequeo, ref: 'sin-registrar' });
  }
  process.stdout.write(`${JSON.stringify([...vistas.values()], null, 2)}\n`);
  process.exit(0);
}

const archivos = modo === '--todo' ? archivosDelBackend() : modo === '--archivos' ? args.slice(1).map((a) => relativa(a, BASE)).filter(Boolean) : null;
if (!archivos) {
  console.error('Uso: fronteras.mjs [--todo | --archivos <rutas…> | --semilla]');
  process.exit(64);
}

const violaciones = archivos.filter(seAnaliza).flatMap(analizarArchivo);
const { nuevas, conocidas } = separar(violaciones, lineaBase);

if (nuevas.length) console.log(`❌ Violaciones nuevas (${nuevas.length}):\n${formatear(nuevas)}\n`);
else console.log(`✅ Fronteras: sin violaciones nuevas en ${archivos.length} archivos.`);

if (conocidas.length) {
  const archivosConocidos = new Set(conocidas.map((v) => clave(v.archivo, v.chequeo)));
  console.log(`ℹ️  Desvíos conocidos (línea base): ${archivosConocidos.size} entradas siguen vigentes.`);
}

if (modo === '--todo') {
  const vigentes = new Set(violaciones.map((v) => clave(v.archivo, v.chequeo)));
  const sobrantes = lineaBase.filter((d) => !vigentes.has(clave(d.archivo, d.chequeo)));
  if (sobrantes.length) {
    console.log(`🧹 Entradas de la línea base que ya no hacen falta (borralas de desvios-conocidos.json):`);
    for (const d of sobrantes) console.log(`  - ${d.archivo} · ${d.chequeo}`);
  }
}

process.exit(nuevas.length ? 1 : 0);
