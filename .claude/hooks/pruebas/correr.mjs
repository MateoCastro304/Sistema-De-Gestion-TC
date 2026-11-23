// Corre los casos de prueba de los hooks: `node .claude/hooks/pruebas/correr.mjs`.
// Cada caso manda un evento por stdin al hook y compara el resultado (permite/bloquea/pregunta).

import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { casos as casosGuardia } from './guardia.casos.mjs';
import { casosReglas as casosFronteras, casosHook as casosHookFronteras } from './fronteras.casos.mjs';
import { analizar } from '../lib/fronteras-reglas.mjs';
import { casosCierre } from './cierre.casos.mjs';
import { hashBackend, escribirMarca, anotarSesion } from '../lib/estado.mjs';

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
  if (nombre === 'fronteras') {
    const S = 'backend/src/subsystems';
    archivo(`${S}/quoting/core/application/use-cases/x.use-case.ts`, "import { NotFoundException } from '@nestjs/common';\n");
    archivo(`${S}/customers/core/application/use-cases/old.use-case.ts`, "import { NotFoundException } from '@nestjs/common';\n");
    archivo(`${S}/quoting/core/domain/entities/quote.entity.ts`, 'export class Quote {}\n');
    archivo(
      '.claude/hooks/desvios-conocidos.json',
      JSON.stringify([{ archivo: `${S}/customers/core/application/use-cases/old.use-case.ts`, chequeo: 'F3' }]),
    );
  }
  if (nombre.startsWith('cierre-')) {
    // Repo git con backend/src/a.ts commiteado y después modificado.
    const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
    git('init', '-q');
    git('config', 'user.email', 'prueba@harness.local');
    git('config', 'user.name', 'prueba');
    git('config', 'core.autocrlf', 'false');
    archivo('backend/src/a.ts', 'export const a = 1;\n');
    git('add', '.');
    git('commit', '-q', '-m', 'inicial');
    archivo('backend/src/a.ts', 'export const a = 2;\n');
    if (nombre !== 'cierre-sin-sesion') anotarSesion('s1', 'backend/src/a.ts', dir);
    if (nombre === 'cierre-completa') escribirMarca('completa', { hash: hashBackend(dir) }, dir);
    if (nombre === 'cierre-archivo-nuevo') {
      escribirMarca('completa', { hash: hashBackend(dir) }, dir);
      archivo('backend/src/nuevo.use-case.ts', 'export class Nuevo {}\n');
    }
    if (nombre.startsWith('cierre-rapida')) escribirMarca('rapida', { hash: hashBackend(dir) }, dir);
    if (nombre === 'cierre-rapida-hu-en-curso') {
      archivo('.claude/plans/HU-99/progreso.md', 'Estado: paso 2 en curso\nPlan aprobado: sí (21/11/2026)\n');
    }
    if (nombre === 'cierre-rapida-hu-esperando') {
      archivo('.claude/plans/HU-99/progreso.md', 'Estado: esperando-aprobacion (paso 3)\nPlan aprobado: sí (21/11/2026)\n');
    }
  }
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

function correrReglas(casos) {
  let fallas = 0;
  for (const [nombre, archivo, contenido, esperados] of casos) {
    const obtenidos = [...new Set(analizar(archivo, contenido).map((v) => v.chequeo))].sort();
    const ok = JSON.stringify(obtenidos) === JSON.stringify([...esperados].sort());
    if (!ok) fallas++;
    console.log(`${ok ? '✅' : '❌'} reglas · ${nombre}${ok ? '' : ` → esperaba [${esperados}], dio [${obtenidos}]`}`);
  }
  return fallas;
}

/** registrar.mjs no decide nada: se prueba por lo que deja escrito. */
function correrRegistrar() {
  const dir = mkdtempSync(path.join(tmpdir(), 'harness-registrar-'));
  const enviar = (evento) =>
    spawnSync(process.execPath, [path.join(aqui, '..', 'registrar.mjs')], {
      input: JSON.stringify(evento),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
      cwd: dir,
    });
  const salidas = [
    enviar({ tool_name: 'Edit', session_id: 'sesion-abc-123', tool_input: { file_path: path.join(dir, 'backend', 'src', 'x.ts') } }),
    enviar({ tool_name: 'Write', session_id: 'sesion-abc-123', agent_type: 'autor-tests', tool_input: { file_path: 'docs/x.md' } }),
    enviar({ roto: true }),
  ];
  const audit = path.join(dir, '.claude', 'audit');
  const hoy = existsSync(audit) ? readFileSync(path.join(audit, readdirSync(audit)[0]), 'utf8') : '';
  const sesion = path.join(dir, '.claude', 'state', 'sesiones', 'sesion-abc-123.json');
  const chequeos = [
    ['registrar nunca bloquea', salidas.every((s) => s.status === 0)],
    ['registrar anota la edición con su agente', /\| Edit \| `backend\/src\/x\.ts` \| sesion-a \| principal \|/.test(hoy)],
    ['registrar anota al subagente', /\| Write \| `docs\/x\.md` \| sesion-a \| autor-tests \|/.test(hoy)],
    [
      'registrar marca que la sesión tocó backend (solo backend)',
      existsSync(sesion) && JSON.parse(readFileSync(sesion, 'utf8')).archivos.join() === 'backend/src/x.ts',
    ],
  ];
  rmSync(dir, { recursive: true, force: true });
  let fallas = 0;
  for (const [nombre, ok] of chequeos) {
    if (!ok) fallas++;
    console.log(`${ok ? '✅' : '❌'} registrar.mjs · ${nombre}`);
  }
  return { fallas, total: chequeos.length };
}

const registrar = correrRegistrar();
const fallas =
  correr('guardia.mjs', casosGuardia) +
  correrReglas(casosFronteras) +
  correr('fronteras.mjs', casosHookFronteras) +
  correr('verificacion-pendiente.mjs', casosCierre) +
  registrar.fallas;
const total = casosGuardia.length + casosFronteras.length + casosHookFronteras.length + casosCierre.length + registrar.total;
console.log(`\n${total - fallas}/${total} casos OK`);
process.exit(fallas === 0 ? 0 : 1);
