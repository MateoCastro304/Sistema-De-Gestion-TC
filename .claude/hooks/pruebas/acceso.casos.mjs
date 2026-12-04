// Casos de acceso-agente.mjs por perfil: [nombre, evento, espera].

const read = (file_path) => ({ tool_name: 'Read', tool_input: { file_path } });
const grep = (pattern, path) => ({ tool_name: 'Grep', tool_input: { pattern, ...(path ? { path } : {}) } });
const glob = (pattern, path) => ({ tool_name: 'Glob', tool_input: { pattern, ...(path ? { path } : {}) } });
const write = (file_path) => ({ tool_name: 'Write', tool_input: { file_path, content: 'x' } });
const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });

export const casosAcceso = {
  analista: [
    ['lee la HU', read('docs/dominio/historias-de-usuario/sprint2/hu-10-modificar-tipo-de-proceso.md'), 'permite'],
    ['lee el contrato', read('docs/api-contract/API_CONTRACT_SPRINT_2.md'), 'permite'],
    ['lee la plantilla', read('.claude/skills/implementar-hu-backend/plantillas/escenarios.md'), 'permite'],
    ['lee un plan', read('.claude/plans/HU-10/progreso.md'), 'permite'],
    ['no lee backend/src', read('backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.ts'), 'bloquea'],
    ['no lee tests', read('backend/test/modules/identity/login.int.spec.ts'), 'bloquea'],
    ['no lee openapi (ruta actual)', read('docs/api-contract/openapi/openapi.yaml'), 'bloquea'],
    ['no lee openapi (ruta vieja)', read('docs/openapi/openapi.yaml'), 'bloquea'],
    ['no busca dentro de openapi', grep('MATERIAL', 'docs/api-contract/openapi'), 'bloquea'],
    ['busca en api-contract', grep('MATERIAL', 'docs/api-contract'), 'permite'],
    ['no lee fuera del proyecto', read('C:\\Windows\\win.ini'), 'bloquea'],
    ['busca en docs', grep('PROCESS_TYPE', 'docs/dominio'), 'permite'],
    ['no busca sin carpeta', grep('ProcessType'), 'bloquea'],
    ['no busca en backend', grep('ProcessType', 'backend'), 'bloquea'],
    ['no busca en la raíz', grep('ProcessType', '.'), 'bloquea'],
    ['glob en docs', glob('**/hu-10-*.md', 'docs/dominio'), 'permite'],
    ['glob que sale con ..', glob('../backend/src/**/*.ts', 'docs'), 'bloquea'],
    ['escribe escenarios.md', write('.claude/plans/HU-10/escenarios.md'), 'permite'],
    ['no escribe tests.md', write('.claude/plans/HU-10/tests.md'), 'bloquea'],
    ['no escribe docs', write('docs/dominio/02-reglas-de-negocio.md'), 'bloquea'],
    ['no usa consola', bash('cat backend/src/main.ts'), 'bloquea'],
  ],
  autor: [
    ['lee escenarios', read('.claude/plans/HU-10/escenarios.md'), 'permite'],
    ['lee un test existente', read('backend/test/modules/technical-catalog/process-type/process-types.int.spec.ts'), 'permite'],
    ['lee schema.prisma', read('backend/prisma/schema.prisma'), 'permite'],
    ['no lee backend/src', read('backend/src/app.module.ts'), 'bloquea'],
    ['no lee migraciones', read('backend/prisma/migrations/20260903220811_init/migration.sql'), 'bloquea'],
    ['no lee openapi', read('docs/api-contract/openapi/openapi.yaml'), 'bloquea'],
    ['lee el contrato', read('docs/api-contract/API_CONTRACT_SPRINT_2.md'), 'permite'],
    ['busca en backend/test', grep('startTestApp', 'backend/test'), 'permite'],
    ['no busca en backend', grep('ProcessType', 'backend'), 'bloquea'],
    ['no busca sin carpeta', grep('ProcessType'), 'bloquea'],
    ['escribe un int spec', write('backend/test/modules/technical-catalog/material/materials.int.spec.ts'), 'permite'],
    ['escribe una factory', write('backend/test/shared/factories/material.factory.ts'), 'permite'],
    ['no escribe en backend/src', write('backend/src/subsystems/x.ts'), 'bloquea'],
    ['no escribe la config de jest', write('backend/test/jest-integration.config.ts'), 'bloquea'],
    ['no usa consola', bash('npm run test:int'), 'bloquea'],
  ],
  revisor: [
    ['lee backend/src', read('backend/src/app.module.ts'), 'permite'],
    ['lee tests', read('backend/test/modules/identity/login.int.spec.ts'), 'permite'],
    ['no lee .env', read('infrastructure/docker/.env.dev'), 'bloquea'],
    ['lee .env.example', read('infrastructure/docker/.env.example'), 'permite'],
    ['busca en todo el repo', grep('ProcessType'), 'permite'],
    ['escribe revision.md', write('.claude/plans/HU-10/revision.md'), 'permite'],
    ['no escribe código', write('backend/src/main.ts'), 'bloquea'],
    ['no escribe escenarios.md', write('.claude/plans/HU-10/escenarios.md'), 'bloquea'],
    ['git diff', bash('git diff HEAD -- backend/'), 'permite'],
    ['git log', bash('git log --oneline -5'), 'permite'],
    ['fronteras', bash('node .claude/hooks/fronteras.mjs --archivos backend/src/a.ts'), 'permite'],
    ['no encadena comandos', bash('git diff; rm -rf backend'), 'bloquea'],
    ['no redirige', bash('git diff > salida.txt'), 'bloquea'],
    ['no corre tests', bash('npm test'), 'bloquea'],
    ['no hace checkout', bash('git checkout main'), 'bloquea'],
    ['no sustituye comandos', bash('git show $(rm x)'), 'bloquea'],
  ],
};
