// Utilidades compartidas por los hooks del harness. Sin dependencias: solo Node.
//
// Convenciones de salida de un hook de Claude Code:
//   - exit 0 sin salida        → se permite / no hay nada que decir.
//   - exit 2 + texto en stderr → se bloquea; el agente recibe el texto.
//   - JSON en stdout con permissionDecision "ask" → se le pregunta al usuario.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** Lee todo stdin. Devuelve el texto crudo (puede estar vacío). */
export function leerStdin() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

/** Parsea el JSON del evento. Devuelve null si no se puede. */
export function parsear(texto) {
  if (!texto || !texto.trim()) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

/** Raíz del proyecto: CLAUDE_PROJECT_DIR, o el cwd si no está definida. */
export function raiz() {
  return path.resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd());
}

function normalizar(p) {
  return p.replace(/\\/g, '/');
}

/**
 * Ruta relativa a la raíz, con `/`. Devuelve null si el archivo está fuera del proyecto.
 * Las rutas relativas se resuelven contra la raíz, nunca contra el cwd del agente.
 */
export function relativa(archivo, base = raiz()) {
  if (!archivo) return null;
  const absoluta = path.isAbsolute(archivo) ? path.resolve(archivo) : path.resolve(base, archivo);
  const r = normalizar(path.relative(base, absoluta));
  if (!r || r.startsWith('../') || r === '..' || path.isAbsolute(r)) return null;
  return r;
}

/** Bloquea la acción: el agente recibe el mensaje. */
export function bloquear(mensaje) {
  process.stderr.write(`${mensaje}\n`);
  process.exit(2);
}

/** Pide confirmación al usuario en vez de bloquear. */
export function preguntar(motivo) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: motivo,
      },
    }),
  );
  process.exit(0);
}

export function permitir() {
  process.exit(0);
}

/**
 * Carpeta de un plan en `.claude/plans/`: una HU (`HU-14`, `HU-14.3`) o una task técnica que no es una
 * HU y se nombra con su id de Jira (`DTC-245`). `CARPETA_PLAN` es para el nombre suelto;
 * `CARPETA_PLAN_EN_RUTA`, el mismo patrón para armar la expresión de una ruta.
 */
export const CARPETA_PLAN_EN_RUTA = String.raw`(?:HU-\d+(?:\.\d+)?|DTC-\d+)`;
export const CARPETA_PLAN = new RegExp(`^${CARPETA_PLAN_EN_RUTA}$`, 'i');

/**
 * HU o task con el plan aprobado y sin cerrar, según `.claude/plans/<carpeta>/<archivo>` (ver
 * `CARPETA_PLAN`). `archivo` es `progreso.md` (backend) o `progreso-front.md` (frontend).
 * Está activa si su progreso tiene `Plan aprobado: sí` y su `Estado:` no es `cerrada`.
 */
export function huActivas(base = raiz(), archivo = 'progreso.md') {
  const dir = path.join(base, '.claude', 'plans');
  if (!existsSync(dir)) return [];
  const activas = [];
  for (const nombre of readdirSync(dir)) {
    if (!CARPETA_PLAN.test(nombre)) continue;
    const progreso = path.join(dir, nombre, archivo);
    if (!existsSync(progreso)) continue;
    const texto = readFileSync(progreso, 'utf8');
    // Sin \b: en JS la "í" no es un carácter de palabra y \b no funciona después de ella.
    const aprobado = /^\s*Plan aprobado:\s*s[ií](?![A-Za-zÀ-ÿ])/im.test(texto);
    const cerrada = /^\s*Estado:\s*cerrada\b/im.test(texto);
    if (aprobado && !cerrada) activas.push(nombre);
  }
  return activas;
}
