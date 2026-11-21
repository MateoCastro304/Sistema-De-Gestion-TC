// Corre los casos de prueba de los hooks: `node .claude/hooks/pruebas/correr.mjs`.
// Cada caso manda un evento por stdin al hook y compara el resultado (permite/bloquea/pregunta).

import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { casos as casosGuardia } from './guardia.casos.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raizReal = path.resolve(aqui, '..', '..', '..');

/** Proyectos de prueba armados en una carpeta temporal, para los casos que dependen del estado. */
function armarEscenario(nombre) {
  const dir = mkdtempSync(path.join(tmpdir(), `harness-${nombre}-`));
  const archivo = (rel, contenido) => {
    const abs = path.join(dir, rel);
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, contenido);
  };
  if (nombre === 'hu-activa') archivo('.claude/plans/HU-99/progreso.md', 'Estado: paso 2 en curso\nPlan aprobado: sí (21/11/2026)\n');
  if (nombre === 'hu-cerrada') archivo('.claude/plans/HU-99/progreso.md', 'Estado: cerrada\nPlan aprobado: sí (21/11/2026)\n');
  if (nombre === 'linea-base') archivo('.claude/hooks/desvios-conocidos.json', JSON.stringify([{ archivo: 'a.ts', chequeo: 'F3' }]));
  return dir;
}

function resultado(proceso) {
  if (proceso.status === 2) return 'bloquea';
  if (proceso.status === 0 && /"permissionDecision"\s*:\s*"ask"/.test(proceso.stdout)) return 'pregunta';
  if (proceso.status === 0) return 'permite';
  return `error (exit ${proceso.status}): ${proceso.stderr.trim().split('\n')[0]}`;
}

function correr(hook, casos) {
  const escenarios = new Map();
  let fallas = 0;
  for (const [nombre, evento, espera, escenario] of casos) {
    let proyecto = raizReal;
    if (escenario) {
      if (!escenarios.has(escenario)) escenarios.set(escenario, armarEscenario(escenario));
      proyecto = escenarios.get(escenario);
    }
    let entrada = typeof evento === 'string' ? evento : JSON.stringify(evento);
    entrada = entrada.replace('<RAIZ>', raizReal.replace(/\\/g, '\\\\'));
    const proceso = spawnSync(process.execPath, [path.join(aqui, '..', hook)], {
      input: entrada,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: proyecto },
      cwd: proyecto,
    });
    const obtenido = resultado(proceso);
    const ok = obtenido === espera;
    if (!ok) fallas++;
    console.log(`${ok ? '✅' : '❌'} ${hook} · ${nombre}${ok ? '' : ` → esperaba ${espera}, dio ${obtenido}`}`);
  }
  for (const dir of escenarios.values()) rmSync(dir, { recursive: true, force: true });
  return fallas;
}

const fallas = correr('guardia.mjs', casosGuardia);
const total = casosGuardia.length;
console.log(`\n${total - fallas}/${total} casos OK`);
process.exit(fallas === 0 ? 0 : 1);
