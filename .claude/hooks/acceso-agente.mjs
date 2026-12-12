// Hook PreToolUse de los subagentes (va en el frontmatter de cada uno, no en settings.json):
//
//   node .claude/hooks/acceso-agente.mjs <perfil>
//   perfil: analista | autor | revisor (backend) · autor-e2e | revisor-front (frontend)
//
// Es una lista de lo PERMITIDO, no de lo prohibido: lo que no está en la lista se bloquea.
// Grep y Glob tienen que indicar la carpeta: sin `path` buscan en todo el repo y verían el código.

import { leerStdin, parsear, raiz, relativa, bloquear, permitir, CARPETA_PLAN_EN_RUTA } from './lib/comun.mjs';

const PLANTILLAS = /^\.claude\/skills\/implementar-hu-(?:backend|frontend)\/plantillas\//;
// Lo que el autor-e2e puede ver del frontend: los tests, los mocks y la configuración de Playwright.
// Nunca pantallas, componentes, hooks ni *.api.ts: el test se escribe contra el contrato y el prototipo.
const FRONT_PARA_E2E = (r) =>
  /^frontend\/e2e(?:\/|$)/.test(r) ||
  /^frontend\/src\/features\/.+\/api\/[^/]+\.(?:mocks|db)\.ts$/.test(r) ||
  /^frontend\/src\/(?:app|shared)\/mocks(?:\/|$)/.test(r) ||
  r === 'frontend/src/domain/roles.ts' ||
  r === 'frontend/playwright.config.ts' ||
  r === 'frontend/tsconfig.e2e.json' ||
  r === 'frontend/package.json';
// El OpenAPI no es fuente de verdad (manda el contrato .md vigente). Se excluye cualquier carpeta
// `openapi` dentro de docs/ (hoy docs/api-contract/openapi/), para que no dependa de dónde esté.
const DOCS_SIN_OPENAPI = (r) => /^docs\//.test(r) && !/(^|\/)openapi(\/|$)/i.test(r);
const PLANES = (r) => /^\.claude\/plans\//.test(r);
// Un archivo dado dentro de la carpeta de un plan: `.claude/plans/<HU-nn | HU-nn.n | DTC-nn>/<archivo>`.
const archivoDePlan = (archivo) => (r) =>
  new RegExp(`^\\.claude/plans/${CARPETA_PLAN_EN_RUTA}/${archivo.replace(/[.-]/g, '\\$&')}$`).test(r);
const ENV = (r) => /(^|\/)\.env(?![\w])(?![\w.-]*\.example)/.test(r);

export const PERFILES = {
  analista: {
    descripcion: 'el analista-spec lee solo docs/ (sin openapi), los planes y las plantillas, y escribe solo escenarios.md',
    leer: (r) => DOCS_SIN_OPENAPI(r) || PLANES(r) || PLANTILLAS.test(r),
    escribir: archivoDePlan('escenarios.md'),
    consola: () => false,
  },
  autor: {
    descripcion:
      'el autor-tests lee docs/ (sin openapi), los planes, backend/test/, schema.prisma y package.json, y escribe solo en backend/test/modules/ y backend/test/shared/; nunca ve backend/src/',
    leer: (r) =>
      DOCS_SIN_OPENAPI(r) ||
      PLANES(r) ||
      /^backend\/test(?:\/|$)/.test(r) ||
      r === 'backend/prisma/schema.prisma' ||
      r === 'backend/package.json',
    escribir: (r) => /^backend\/test\/(?:modules|shared)\//.test(r),
    consola: () => false,
  },
  revisor: {
    descripcion: 'el revisor-hu lee todo (salvo .env), escribe solo revision.md y en consola solo usa git diff/status/log/show y fronteras.mjs',
    leer: (r) => !ENV(r),
    escribir: archivoDePlan('revision.md'),
    consola: (comando) =>
      !/[;&|<>`$\n\r]/.test(comando) &&
      /^\s*(?:git\s+(?:diff|status|log|show)\b|node\s+\.claude\/hooks\/fronteras\.mjs\b)/.test(comando),
  },
  'autor-e2e': {
    descripcion:
      'el autor-e2e lee docs/ (sin openapi), los planes, frontend/e2e/, los mocks (*.mocks.ts, *.db.ts, app/mocks, shared/mocks), roles.ts y la configuración de Playwright, y escribe solo en frontend/e2e/; nunca ve pantallas, componentes, hooks ni *.api.ts',
    leer: (r) => DOCS_SIN_OPENAPI(r) || PLANES(r) || PLANTILLAS.test(r) || FRONT_PARA_E2E(r),
    escribir: (r) => /^frontend\/e2e\//.test(r) && !/^frontend\/e2e\/\.(?:report|results)(?:\/|$)/.test(r),
    consola: () => false,
  },
  'revisor-front': {
    descripcion: 'el revisor-front lee todo (salvo .env), escribe solo revision-front.md y en consola solo usa git diff/status/log/show',
    leer: (r) => !ENV(r),
    escribir: archivoDePlan('revision-front.md'),
    consola: (comando) => !/[;&|<>`$\n\r]/.test(comando) && /^\s*git\s+(?:diff|status|log|show)\b/.test(comando),
  },
};

function decidir(perfil, evento) {
  const reglas = PERFILES[perfil];
  if (!reglas) return `Perfil desconocido "${perfil}".`;
  const base = raiz();
  const herramienta = evento.tool_name;
  const entrada = evento.tool_input || {};
  const motivo = (que) => `[acceso ${perfil}] ${que}. Regla: ${reglas.descripcion}.`;

  if (herramienta === 'Read') {
    const r = relativa(entrada.file_path, base);
    return r && reglas.leer(r) ? null : motivo(`no podés leer ${entrada.file_path}`);
  }

  if (herramienta === 'Grep' || herramienta === 'Glob') {
    if (!entrada.path) {
      // El revisor puede buscar en todo el repo; los demás, no.
      if ((perfil === 'revisor' || perfil === 'revisor-front') && !/\.\./.test(entrada.pattern || '')) return null;
      return motivo(`${herramienta} sin "path" busca en todo el repo: indicá una carpeta permitida`);
    }
    const r = relativa(entrada.path, base);
    if (!r || !reglas.leer(r)) return motivo(`no podés buscar en ${entrada.path}`);
    if (herramienta === 'Glob' && /(^|[\\/])\.\.([\\/]|$)|^[\\/]|^[A-Za-z]:/.test(entrada.pattern || '')) {
      return motivo(`el patrón ${entrada.pattern} sale de la carpeta indicada`);
    }
    return null;
  }

  if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(herramienta)) {
    const archivo = entrada.file_path || entrada.notebook_path;
    const r = relativa(archivo, base);
    return r && reglas.escribir(r) ? null : motivo(`no podés escribir ${archivo}`);
  }

  if (herramienta === 'Bash' || herramienta === 'PowerShell') {
    return reglas.consola(String(entrada.command || '')) ? null : motivo(`no podés correr "${entrada.command}"`);
  }

  return null; // otras herramientas: las limita la lista `tools` del agente
}

const evento = parsear(leerStdin());
if (!evento) bloquear('[acceso] No se pudo leer el evento: se bloquea por las dudas.');
const problema = decidir(process.argv[2], evento);
if (problema) bloquear(problema);
permitir();
