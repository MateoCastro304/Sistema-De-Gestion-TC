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
import { hashArea, hashBackend, escribirMarca, anotarSesion } from '../lib/estado.mjs';
import { contratoVigente, rutaHU, numeroHU, prototipoVigente, versionPrototipo, buscarEnPrototipo } from '../../../scripts/lib/fuentes.mjs';
import { huActivas } from '../lib/comun.mjs';
import { casosAcceso } from './acceso.casos.mjs';
import { contarPorSuite, cuposQueSuben, masLentas, revisarCupos } from '../../../scripts/lib/presupuesto.mjs';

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
  if (nombre === 'hu-front-activa') archivo('.claude/plans/HU-99/progreso-front.md', 'Estado: paso 2 en curso\nPlan aprobado: sí (21/11/2026)\n');
  if (nombre === 'hu-front-cerrada') archivo('.claude/plans/HU-99/progreso-front.md', 'Estado: cerrada\nPlan aprobado: sí (21/11/2026)\n');
  if (nombre === 'task-front-activa') archivo('.claude/plans/DTC-999/progreso-front.md', 'Estado: paso 2 en curso\nPlan aprobado: sí (08/12/2026)\n');
  if (nombre === 'carpeta-invalida-activa') archivo('.claude/plans/borrador/progreso-front.md', 'Estado: paso 2 en curso\nPlan aprobado: sí (08/12/2026)\n');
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
    // Repo git con backend/src/a.ts y frontend/src/b.ts commiteados y después modificados.
    const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
    git('init', '-q');
    git('config', 'user.email', 'prueba@harness.local');
    git('config', 'user.name', 'prueba');
    git('config', 'core.autocrlf', 'false');
    archivo('backend/src/a.ts', 'export const a = 1;\n');
    archivo('frontend/src/b.ts', 'export const b = 1;\n');
    git('add', '.');
    git('commit', '-q', '-m', 'inicial');
    archivo('backend/src/a.ts', 'export const a = 2;\n');
    archivo('frontend/src/b.ts', 'export const b = 2;\n');
    if (nombre.startsWith('cierre-front') || nombre.startsWith('cierre-ambas')) {
      // Escenarios del frontend: la sesión toca frontend/ (y backend/ en los de "ambas").
      anotarSesion('s1', 'frontend/src/b.ts', dir);
      if (nombre.startsWith('cierre-ambas')) {
        anotarSesion('s1', 'backend/src/a.ts', dir);
        escribirMarca('completa', { hash: hashBackend(dir) }, dir);
      }
      if (nombre === 'cierre-front-completa' || nombre === 'cierre-ambas-verificadas') {
        escribirMarca('completa', { hash: hashArea('frontend', dir) }, dir, 'frontend');
      }
      if (nombre === 'cierre-front-solo-marca-back') escribirMarca('completa', { hash: hashBackend(dir) }, dir);
      if (nombre.startsWith('cierre-front-rapida')) escribirMarca('rapida', { hash: hashArea('frontend', dir) }, dir, 'frontend');
      if (nombre === 'cierre-front-rapida-hu-en-curso') {
        archivo('.claude/plans/HU-99/progreso-front.md', 'Estado: paso 2 en curso\nPlan aprobado: sí (21/11/2026)\n');
      }
      if (nombre === 'cierre-front-rapida-hu-esperando') {
        archivo('.claude/plans/HU-99/progreso-front.md', 'Estado: esperando-aprobacion (paso 3)\nPlan aprobado: sí (21/11/2026)\n');
      }
      if (nombre === 'cierre-front-rapida-hu-back-en-curso') {
        archivo('.claude/plans/HU-99/progreso.md', 'Estado: paso 2 en curso\nPlan aprobado: sí (21/11/2026)\n');
      }
      if (nombre === 'cierre-front-archivo-nuevo') {
        escribirMarca('completa', { hash: hashArea('frontend', dir) }, dir, 'frontend');
        archivo('frontend/src/Nuevo.tsx', 'export const Nuevo = () => null;\n');
      }
      if (nombre === 'cierre-front-commit-despues') {
        escribirMarca('completa', { hash: hashArea('frontend', dir) }, dir, 'frontend');
        git('commit', '-q', '-am', 'lo verificado');
      }
      if (nombre === 'cierre-front-archivo-borrado') {
        escribirMarca('completa', { hash: hashArea('frontend', dir) }, dir, 'frontend');
        rmSync(path.join(dir, 'frontend/src/b.ts'));
      }
      return dir;
    }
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

function correr(hook, casos, args = []) {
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
    const proceso = spawnSync(process.execPath, [path.join(aqui, '..', hook), ...args], {
      input: entrada,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: proyecto },
      cwd: proyecto,
    });
    const obtenido = resultado(proceso);
    const ok = obtenido === espera;
    if (!ok) fallas++;
    console.log(`${ok ? '✅' : '❌'} ${[hook, ...args].join(' ')} · ${nombre}${ok ? '' : ` → esperaba ${espera}, dio ${obtenido}`}`);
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
    enviar({ tool_name: 'Edit', session_id: 'sesion-front-1', tool_input: { file_path: path.join(dir, 'frontend', 'src', 'y.tsx') } }),
  ];
  const sesionFront = path.join(dir, '.claude', 'state', 'sesiones', 'sesion-front-1.json');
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
    [
      'registrar marca que la sesión tocó frontend',
      existsSync(sesionFront) && JSON.parse(readFileSync(sesionFront, 'utf8')).archivos.join() === 'frontend/src/y.tsx',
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

/** scripts/lib/fuentes.mjs: contrato vigente, ruta de la HU y prototipo vigente, sobre carpetas temporales. */
function correrFuentes() {
  const dir = mkdtempSync(path.join(tmpdir(), 'harness-fuentes-'));
  const archivo = (rel) => {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), 'x');
  };
  for (const n of [1, 2, 9, 10]) archivo(`docs/api-contract/API_CONTRACT_SPRINT_${n}.md`);
  archivo('docs/api-contract/API_CONTRACT_V3.md');
  archivo('docs/dominio/historias-de-usuario/sprint2/hu-09-registrar-tipo.md');
  archivo('docs/dominio/historias-de-usuario/sprint3/hu-114-otra.md');
  archivo('docs/dominio/historias-de-usuario/sprint1/hu-05-a.md');
  archivo('docs/dominio/historias-de-usuario/sprint2/hu-05-b.md');
  archivo('docs/dominio/historias-de-usuario/sprint3/hu-14.3-condiciones.md');
  archivo('docs/dominio/historias-de-usuario/sprint3/hu-14.1-item.md');
  archivo('docs/prototipo/Castro Torneria - Prototipo (un solo archivo) V3.html');
  archivo('docs/prototipo/Castro Torneria - Prototipo (un solo archivo) V3.1.html');
  archivo('docs/prototipo/Castro Torneria - Prototipo (un solo archivo) 3.10.html');
  archivo('docs/prototipo/Castro Torneria - Prototipo (un solo archivo) 3.2.html');
  archivo('docs/prototipo/fuente/Castro Torneria - Prototipo 9.dc.html');
  writeFileSync(
    path.join(dir, 'docs/prototipo/Castro Torneria - Prototipo (un solo archivo) 3.10.html'),
    'x "Ver resumen y confirmar" y Ver resumen y confirmar\\u002Fok',
  );
  const busqueda = buscarEnPrototipo('Ver resumen', { contexto: 20, max: 1, base: dir });
  const intentar = (f) => {
    try {
      return f();
    } catch (e) {
      return `error: ${e.message}`;
    }
  };
  const chequeos = [
    ['contrato: SPRINT_10 le gana a SPRINT_9 (numérico, no alfabético)', contratoVigente(dir) === 'docs/api-contract/API_CONTRACT_SPRINT_10.md'],
    ['HU: "9" encuentra hu-09 en cualquier sprint', rutaHU('9', dir) === 'docs/dominio/historias-de-usuario/sprint2/hu-09-registrar-tipo.md'],
    ['HU: "CU-09" y "HU-9" son la misma', rutaHU('CU-09', dir) === rutaHU('HU-9', dir)],
    ['HU: "114" no confunde con "14"', rutaHU('14', dir) === null && rutaHU('114', dir) !== null],
    ['HU: inexistente → null', rutaHU('37', dir) === null],
    ['HU: duplicada → error con las dos rutas', /más de una HU-05/.test(intentar(() => rutaHU('5', dir)))],
    ['HU: texto que no es número → error', /no es un número/.test(intentar(() => rutaHU('abc', dir)))],
    ['numeroHU normaliza', numeroHU('hu-7') === '07' && numeroHU('037') === '37'],
    ['HU: "14.3" y "HU-14.3" encuentran hu-14.3 (sub-número)', rutaHU('14.3', dir) === 'docs/dominio/historias-de-usuario/sprint3/hu-14.3-condiciones.md' && rutaHU('HU-14.3', dir) === rutaHU('14.3', dir)],
    ['HU: "14.1" y "14.3" no se confunden entre sí ni con "14"', rutaHU('14.1', dir).includes('hu-14.1-') && rutaHU('14', dir) === null],
    ['HU: sub-número inexistente → null', rutaHU('14.9', dir) === null],
    ['HU: "14." y "14.x" → error', /no es un número/.test(intentar(() => rutaHU('14.', dir))) && /no es un número/.test(intentar(() => rutaHU('14.x', dir)))],
    ['numeroHU con sub-número', numeroHU('hu-14.3') === '14.3' && numeroHU('cu-014.03') === '14.3'],
    ['prototipo: 3.10 le gana a 3.2, V3.1 y V3 (numérico, con o sin V); fuente/ no cuenta', prototipoVigente(dir) === 'docs/prototipo/Castro Torneria - Prototipo (un solo archivo) 3.10.html'],
    ['prototipo: versionPrototipo lee "V3.1" y "3.2"', versionPrototipo('Prototipo V3.1.html').join('.') === '3.1' && versionPrototipo('Prototipo 3.2.html').join('.') === '3.2'],
    ['prototipo buscar: cuenta todas, muestra max y pasa \\u002F a /', busqueda.total === 2 && busqueda.resultados.length === 1 && /\/ok/.test(buscarEnPrototipo('confirmar', { contexto: 10, max: 5, base: dir }).resultados[1].texto)],
  ];
  rmSync(dir, { recursive: true, force: true });
  let fallas = 0;
  for (const [nombre, ok] of chequeos) {
    if (!ok) fallas++;
    console.log(`${ok ? '✅' : '❌'} fuentes.mjs · ${nombre}`);
  }
  return { fallas, total: chequeos.length };
}

/** Las plantillas reales de progreso.md y progreso-front.md tienen que ser legibles por los hooks (huActivas, Estado). */
function correrPlantillas() {
  const a = correrPlantilla('implementar-hu-backend', 'progreso.md');
  const b = correrPlantilla('implementar-hu-frontend', 'progreso-front.md');
  return { fallas: a.fallas + b.fallas, total: a.total + b.total };
}

function correrPlantilla(skill, nombreArchivo) {
  const plantilla = readFileSync(path.join(raizReal, '.claude', 'skills', skill, 'plantillas', nombreArchivo), 'utf8');
  const conEstado = (estado, aprobado) =>
    plantilla.replace(/^Estado: .+$/m, `Estado: ${estado}`).replace(/^Plan aprobado: .+$/m, `Plan aprobado: ${aprobado}`);
  const probar = (contenido) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'harness-plantilla-'));
    mkdirSync(path.join(dir, '.claude', 'plans', 'HU-99'), { recursive: true });
    writeFileSync(path.join(dir, '.claude', 'plans', 'HU-99', nombreArchivo), contenido);
    const activas = huActivas(dir, nombreArchivo);
    rmSync(dir, { recursive: true, force: true });
    return activas.join();
  };
  const chequeos = [
    ['plantilla recién creada: ninguna HU activa', probar(plantilla) === ''],
    ['plan aprobado y paso en curso: HU activa', probar(conEstado('paso 2 en curso', 'sí (23/11/2026)')) === 'HU-99'],
    ['plan aprobado y esperando aprobación: HU activa', probar(conEstado('esperando-aprobacion (paso 3)', 'sí (23/11/2026)')) === 'HU-99'],
    ['HU cerrada: no activa', probar(conEstado('cerrada', 'sí (23/11/2026)')) === ''],
    ['la plantilla trae exactamente una línea Estado: y una Plan aprobado:', (plantilla.match(/^Estado: /gm) || []).length === 1 && (plantilla.match(/^Plan aprobado: /gm) || []).length === 1],
  ];
  let fallas = 0;
  for (const [nombre, ok] of chequeos) {
    if (!ok) fallas++;
    console.log(`${ok ? '✅' : '❌'} plantilla ${nombreArchivo} · ${nombre}`);
  }
  return { fallas, total: chequeos.length };
}

/** scripts/lib/presupuesto.mjs: el cupo de pruebas de integración de cada archivo. */
function correrPresupuesto() {
  const reporte = (suites) => ({
    testResults: [
      {
        assertionResults: Object.entries(suites).flatMap(([suite, n]) =>
          Array.from({ length: n }, () => ({ ancestorTitles: [`[${suite}]`, 'GET /x'], duration: 100 })),
        ),
      },
    ],
  });
  const revisar = (suites, cupos = {}) => revisarCupos(contarPorSuite(reporte(suites)), cupos);
  const problemas = (suites, cupos) => revisar(suites, cupos).problemas.join('\n');
  const tira = (f) => {
    try {
      f();
      return false;
    } catch {
      return true;
    }
  };
  const chequeos = [
    ['cuenta las pruebas ejecutadas de cada suite', contarPorSuite(reporte({ a: 3, b: 1 })).a === 3],
    ['justo en el cupo: sin problemas ni avisos', problemas({ a: 40 }, { a: 40 }) === '' && revisar({ a: 40 }, { a: 40 }).avisos.length === 0],
    ['no hay tope fijo: un cupo grande vale', problemas({ a: 90 }, { a: 90 }) === ''],
    ['una prueba sobre el cupo falla y dice cuál es', /^a: ejecuta 4 pruebas y su cupo es 3/.test(problemas({ a: 4 }, { a: 3 }))],
    ['una suite sin cupo falla', /no tiene cupo/.test(problemas({ a: 1 }))],
    ['menos que el cupo: avisa y no falla', problemas({ a: 2 }, { a: 3 }) === '' && /2 de 3/.test(revisar({ a: 2 }, { a: 3 }).avisos.join())],
    ['un cupo sin pruebas falla', /no ejecuta ninguna/.test(problemas({ a: 1 }, { a: 1, viejo: 5 }))],
    ['la suite central de autorización está exenta', problemas({ 'identity/authorization': 90 }) === ''],
    ['informa los cupos que suben y los nuevos', cuposQueSuben({ a: 31, b: 4 }, { a: 30 }).join() === 'a 30 → 31,b nuevo (4)'],
    ['no informa los que bajan ni los borrados', cuposQueSuben({ a: 20 }, { a: 30, b: 16 }).length === 0],
    ['las más lentas salen primero', masLentas(reporte({ a: 1, b: 4 }), 1)[0].suite === 'b'],
    ['un reporte vacío es un error, no un visto bueno', tira(() => contarPorSuite({ testResults: [] }))],
    ['una prueba sin su suite es un error', tira(() => contarPorSuite({ testResults: [{ assertionResults: [{ ancestorTitles: ['GET /x'] }] }] }))],
  ];
  let fallas = 0;
  for (const [nombre, ok] of chequeos) {
    if (!ok) fallas++;
    console.log(`${ok ? '✅' : '❌'} presupuesto.mjs · ${nombre}`);
  }
  return { fallas, total: chequeos.length };
}

const registrar = correrRegistrar();
const fuentes = correrFuentes();
const plantilla = correrPlantillas();
const presupuesto = correrPresupuesto();
const fallas =
  correr('guardia.mjs', casosGuardia) +
  correrReglas(casosFronteras) +
  correr('fronteras.mjs', casosHookFronteras) +
  correr('verificacion-pendiente.mjs', casosCierre) +
  Object.entries(casosAcceso).reduce((n, [perfil, casos]) => n + correr('acceso-agente.mjs', casos, [perfil]), 0) +
  registrar.fallas +
  fuentes.fallas +
  plantilla.fallas +
  presupuesto.fallas;
const total =
  casosGuardia.length +
  casosFronteras.length +
  casosHookFronteras.length +
  casosCierre.length +
  Object.values(casosAcceso).reduce((n, casos) => n + casos.length, 0) +
  registrar.total +
  fuentes.total +
  plantilla.total +
  presupuesto.total;
console.log(`\n${total - fallas}/${total} casos OK`);
process.exit(fallas === 0 ? 0 : 1);
