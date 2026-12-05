// Hook PreToolUse (Bash | PowerShell | Edit | Write | MultiEdit | NotebookEdit).
//
// Bloquea lo irreversible y hace cumplir la propiedad de archivos entre agentes.
// Cada regla tiene un id (G1…G13) que se cita en el mensaje y en las pruebas
// (.claude/hooks/pruebas/guardia.casos.mjs).

import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { leerStdin, parsear, raiz, relativa, bloquear, preguntar, permitir, huActivas } from './lib/comun.mjs';

const SHELL = new Set(['Bash', 'PowerShell']);
const EDICION = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);

// ---------------------------------------------------------------------------
// Reglas sobre comandos de consola
// ---------------------------------------------------------------------------

/** [id, regex, mensaje] — si el comando coincide, se bloquea. */
const COMANDOS_BLOQUEADOS = [
  [
    'G1',
    /\bprisma\s+migrate\s+(?!status\b)\S|\bprisma\s+db\s+push\b|prisma:migrate|\bmake\b[^|;&\n]*\bmigrate-|\bmigrate\s+reset\b/i,
    'Las migraciones las corre el usuario. Modificá backend/prisma/schema.prisma y pedile `make migrate-create name=<nombre>` y después `make migrate-dev`. (`prisma migrate status` sí está permitido.)',
  ],
  [
    'G2',
    /\bdocker(?:-compose|\s+compose)\b[^|;&\n]*\bdown\b[^|;&\n]*\s(?:-v|--volumes)\b|\bmake\s+(?:dev-down-v|clean)\b|\bdocker\s+volume\s+(?:rm|prune)\b|\bdocker\s+system\s+prune\b/i,
    'Ese comando borra los volúmenes de Docker (la base de desarrollo). Si hace falta, pedíselo al usuario.',
  ],
  [
    'G3',
    /\bgit\s+reset\b[^|;&\n]*--hard\b|\bgit\s+push\b[^|;&\n]*(?:\s--force(?:-with-lease)?\b|\s-f\b|\s\+\S)|\bgit\s+clean\b[^|;&\n]*\s-[a-z]*f|\bgit\s+checkout\s+(?:\S+\s+)?--\s+\.(?=\s|$)|\bgit\s+checkout\s+\.(?=\s|$)|\bgit\s+restore\b[^|;&\n]*\s\.(?=\s|$)|\bgit\s+stash\s+(?:drop|clear)\b/i,
    'Ese comando de git descarta cambios o reescribe historia. Pedíselo al usuario.',
  ],
];

/** Zonas que no se escriben por consola (G4). */
const ZONAS_PROTEGIDAS = /prisma[\\/]+migrations|\.claude[\\/]+(?:state|hooks|settings)|desvios-conocidos/i;
const OPERADOR_ESCRITURA =
  /(?:^|[^<>=\d&])>{1,2}|\btee\b|\bsed\s+(?:-\w*\s+)*-i|\b(?:rm|mv|cp|del|rmdir|truncate|unlink)\b|\b(?:Set|Add|Clear)-Content\b|\bOut-File\b|\b(?:Remove|Move|Copy|New|Rename)-Item\b|\bwriteFile/i;

/** Redirecciones inofensivas que no cuentan como escritura. */
function sinRedireccionesInofensivas(comando) {
  return comando
    .replace(/\d?>\s*\/dev\/null/g, ' ')
    .replace(/\d?>\s*\$null/gi, ' ')
    .replace(/\d?>&\d/g, ' ')
    .replace(/\|\s*Out-Null\b/gi, ' ');
}

const LECTURA_ENV =
  /\b(?:cat|type|less|more|head|tail|bat|nl|strings|xxd|od|grep|rg|findstr|sed|awk|source|Get-Content|gc|Select-String)\b[^|;&\n]*\.env(?![A-Za-z0-9_])(?![\w.-]*\.example)/i;

const SEMILLA = /\bmake\s+seed\b|\bprisma\s+db\s+seed\b/i;

function revisarComando(comando) {
  if (typeof comando !== 'string' || !comando.trim()) return;

  for (const [id, regex, mensaje] of COMANDOS_BLOQUEADOS) {
    if (regex.test(comando)) bloquear(`[guardia ${id}] ${mensaje}`);
  }

  if (ZONAS_PROTEGIDAS.test(comando) && OPERADOR_ESCRITURA.test(sinRedireccionesInofensivas(comando))) {
    bloquear(
      '[guardia G4] No se escribe por consola en migraciones, .claude/state, .claude/hooks, .claude/settings* ni en la línea base de desvíos. ' +
        'Usá Edit/Write (que piden confirmación o aplican sus propias reglas) o pedíselo al usuario.',
    );
  }

  if (LECTURA_ENV.test(comando)) {
    bloquear('[guardia G5] Los archivos .env no se leen: tienen secretos. Usá el .env.example correspondiente.');
  }

  if (SEMILLA.test(comando)) {
    preguntar('[guardia G6] La semilla escribe en la base de desarrollo. ¿La corro?');
  }
}

// ---------------------------------------------------------------------------
// Reglas sobre archivos
// ---------------------------------------------------------------------------

function versionadoEnGit(rel, base) {
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', '--', rel], { cwd: base, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/** Contenido que tendría el archivo después de la edición, o null si no se puede calcular. */
function contenidoResultante(herramienta, entrada, absoluta) {
  if (herramienta === 'Write') return typeof entrada.content === 'string' ? entrada.content : null;
  const actual = existsSync(absoluta) ? readFileSync(absoluta, 'utf8') : '';
  const ediciones =
    herramienta === 'MultiEdit'
      ? entrada.edits || []
      : [{ old_string: entrada.old_string, new_string: entrada.new_string, replace_all: entrada.replace_all }];
  let texto = actual;
  for (const e of ediciones) {
    if (typeof e.old_string !== 'string' || typeof e.new_string !== 'string') return null;
    texto = e.replace_all ? texto.split(e.old_string).join(e.new_string) : texto.replace(e.old_string, () => e.new_string);
  }
  return texto;
}

function clavesDesvios(texto) {
  const datos = JSON.parse(texto);
  const lista = Array.isArray(datos) ? datos : datos.desvios;
  if (!Array.isArray(lista)) throw new Error('se esperaba una lista de desvíos');
  return new Set(lista.map((d) => `${d.archivo}|${d.chequeo}`));
}

function revisarArchivo(herramienta, entrada, agente) {
  const base = raiz();
  const archivo = entrada.file_path || entrada.notebook_path;
  const rel = relativa(archivo, base);
  if (!rel) return;

  // G7: migraciones ya versionadas.
  if (/^backend\/prisma\/migrations\//.test(rel) && versionadoEnGit(rel, base)) {
    bloquear(
      `[guardia G7] ${rel} ya está versionada: Prisma valida su checksum. Para corregir, se crea una migración nueva (la genera el usuario con \`make migrate-create\`).`,
    );
  }

  // G8: marcas de verificación.
  if (/^\.claude\/state\//.test(rel)) {
    bloquear('[guardia G8] .claude/state/ lo escriben solo los scripts del harness (verificar.mjs). No se edita a mano.');
  }

  // G9: escenarios de una HU.
  if (/^\.claude\/plans\/[^/]+\/escenarios\.md$/.test(rel) && agente !== 'analista-spec') {
    bloquear(
      '[guardia G9] escenarios.md lo escribe solo el analista-spec. Si hay que cambiar un escenario, se le re-delega o se le pregunta al usuario.',
    );
  }

  // G11: informe del revisor (backend: revision.md; frontend: revision-front.md).
  if (/^\.claude\/plans\/[^/]+\/revision\.md$/.test(rel) && agente !== 'revisor-hu') {
    bloquear('[guardia G11] revision.md lo escribe solo el revisor-hu.');
  }
  if (/^\.claude\/plans\/[^/]+\/revision-front\.md$/.test(rel) && agente !== 'revisor-front') {
    bloquear('[guardia G11] revision-front.md lo escribe solo el revisor-front.');
  }

  // G13: tests E2E del frontend (los reportes de Playwright no cuentan).
  if (/^frontend\/e2e\//.test(rel) && !/^frontend\/e2e\/\.(?:report|results)\//.test(rel) && agente !== 'autor-e2e') {
    const activas = huActivas(base, 'progreso-front.md');
    if (activas.length > 0) {
      bloquear(
        `[guardia G13] Con ${activas.join(', ')} (frontend) en curso, los tests E2E y frontend/e2e/support/ los escribe solo el autor-e2e. ` +
          'Si un test contradice al contrato o al prototipo, re-delegá al autor-e2e con la cita; si es ambiguo, preguntale al usuario.',
      );
    }
    preguntar(`[guardia G13] ${rel} es un test E2E o un helper de los tests. ¿Lo edito?`);
  }

  // G10: tests de integración y helpers compartidos.
  if ((/^backend\/test\/.*\.int\.spec\.ts$/.test(rel) || /^backend\/test\/shared\//.test(rel)) && agente !== 'autor-tests') {
    const activas = huActivas(base);
    if (activas.length > 0) {
      bloquear(
        `[guardia G10] Con ${activas.join(', ')} en curso, los tests de integración y backend/test/shared/ los escribe solo el autor-tests. ` +
          'Si un test contradice al contrato, re-delegá al autor-tests con la cita; si es ambiguo, preguntale al usuario.',
      );
    }
    preguntar(`[guardia G10] ${rel} es un test de integración o un helper compartido. ¿Lo edito?`);
  }

  // G12: la línea base de desvíos solo se achica.
  if (/^\.claude\/hooks\/desvios-conocidos\.json$/.test(rel)) {
    const absoluta = path.resolve(base, rel);
    if (!existsSync(absoluta)) return; // creación inicial
    const nuevo = contenidoResultante(herramienta, entrada, absoluta);
    if (nuevo === null) bloquear('[guardia G12] No se pudo calcular cómo queda la línea base; editala con Write completo.');
    let antes;
    let despues;
    try {
      antes = clavesDesvios(readFileSync(absoluta, 'utf8'));
      despues = clavesDesvios(nuevo);
    } catch (e) {
      bloquear(`[guardia G12] La línea base no queda como JSON válido: ${e.message}`);
    }
    const agregadas = [...despues].filter((k) => !antes.has(k));
    if (agregadas.length > 0) {
      bloquear(
        `[guardia G12] La línea base de desvíos solo se achica. Entradas nuevas: ${agregadas.join(', ')}. Corregí el desvío en vez de agregarlo.`,
      );
    }
  }
}

// ---------------------------------------------------------------------------

const crudo = leerStdin();
const evento = parsear(crudo);

if (!evento) {
  // Si no se puede leer el evento, se falla abierto salvo que el texto crudo tenga algo peligroso.
  if (/prisma\s+migrate|migrate-|reset\s+--hard|push\s+--force|down\s+-v/i.test(crudo)) {
    bloquear('[guardia] No se pudo leer el evento y el comando parece peligroso: se bloquea por las dudas.');
  }
  permitir();
}

const herramienta = evento.tool_name;
const entrada = evento.tool_input || {};
const agente = evento.agent_type || null;

if (SHELL.has(herramienta)) revisarComando(entrada.command);
else if (EDICION.has(herramienta)) revisarArchivo(herramienta, entrada, agente);

permitir();
