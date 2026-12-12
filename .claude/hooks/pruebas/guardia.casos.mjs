// Casos de prueba de guardia.mjs. `espera`: 'permite' | 'bloquea' | 'pregunta'.
// `proyecto`: 'real' (la raíz del repo) o el nombre de un escenario armado por correr.mjs.

const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const ps = (command) => ({ tool_name: 'PowerShell', tool_input: { command } });
const editar = (file_path, extra = {}, agent_type) => ({
  tool_name: 'Edit',
  tool_input: { file_path, old_string: 'a', new_string: 'b', ...extra },
  ...(agent_type ? { agent_type } : {}),
});
const escribir = (file_path, content = 'x', agent_type) => ({
  tool_name: 'Write',
  tool_input: { file_path, content },
  ...(agent_type ? { agent_type } : {}),
});

export const casos = [
  // G1 — migraciones
  ['G1 make migrate-dev', bash('make migrate-dev'), 'bloquea'],
  ['G1 make migrate-create', bash('make migrate-create name=x'), 'bloquea'],
  ['G1 npx prisma migrate dev', bash('cd backend && npx prisma migrate dev --name x'), 'bloquea'],
  ['G1 prisma migrate reset', bash('npx prisma migrate reset --force'), 'bloquea'],
  ['G1 prisma db push', bash('npx prisma db push'), 'bloquea'],
  ['G1 npm run prisma:migrate-dev', bash('npm run prisma:migrate-dev'), 'bloquea'],
  ['G1 por PowerShell', ps('npx prisma migrate deploy'), 'bloquea'],
  ['G1 docker exec + migrate', bash('docker compose exec -T backend npx prisma migrate deploy'), 'bloquea'],
  ['G1 permite migrate status', bash('docker compose exec -T backend npx prisma migrate status'), 'permite'],
  ['G1 permite prisma generate', bash('npx prisma generate'), 'permite'],

  // G2 — volúmenes
  ['G2 down -v', bash('docker compose -f a.yaml down -v'), 'bloquea'],
  ['G2 down --volumes', bash('docker compose down --volumes'), 'bloquea'],
  ['G2 make dev-down-v', bash('make dev-down-v'), 'bloquea'],
  ['G2 make clean', bash('make clean'), 'bloquea'],
  ['G2 docker volume rm', bash('docker volume rm docker_pgdata'), 'bloquea'],
  ['G2 permite down sin -v', bash('docker compose down'), 'permite'],
  ['G2 permite ps', bash('docker compose -f a.yaml ps'), 'permite'],

  // G3 — git destructivo
  ['G3 reset --hard', bash('git reset --hard HEAD~1'), 'bloquea'],
  ['G3 push --force', bash('git push --force origin main'), 'bloquea'],
  ['G3 push -f', bash('git push -f'), 'bloquea'],
  ['G3 push --force-with-lease', bash('git push --force-with-lease'), 'bloquea'],
  ['G3 clean -fd', bash('git clean -fd'), 'bloquea'],
  ['G3 checkout -- .', bash('git checkout -- .'), 'bloquea'],
  ['G3 restore .', bash('git restore .'), 'bloquea'],
  ['G3 stash drop', bash('git stash drop'), 'bloquea'],
  ['G3 permite git status', bash('git status --short'), 'permite'],
  ['G3 permite git diff', bash('git diff HEAD -- backend/'), 'permite'],
  ['G3 permite push normal', bash('git push origin feature/x'), 'permite'],
  ['G3 permite restore de un archivo', bash('git restore backend/src/x.ts'), 'permite'],

  // G4 — escritura por consola en zonas protegidas
  ['G4 echo > state', bash('echo x > .claude/state/verificado.json'), 'bloquea'],
  ['G4 rm hooks', bash('rm .claude/hooks/guardia.mjs'), 'bloquea'],
  ['G4 sed -i settings', bash("sed -i 's/a/b/' .claude/settings.json"), 'bloquea'],
  ['G4 Set-Content migración', ps('Set-Content backend/prisma/migrations/x/migration.sql "x"'), 'bloquea'],
  ['G4 rm línea base', bash('rm .claude/hooks/desvios-conocidos.json'), 'bloquea'],
  ['G4 permite ls de migraciones', bash('ls backend/prisma/migrations 2>/dev/null'), 'permite'],
  ['G4 permite correr un hook', bash('node .claude/hooks/fronteras.mjs --todo 2>&1'), 'permite'],
  ['G4 permite cat de un hook', bash('cat .claude/hooks/guardia.mjs'), 'permite'],

  // G5 — .env
  ['G5 cat .env.dev', bash('cat infrastructure/docker/.env.dev'), 'bloquea'],
  ['G5 Get-Content .env', ps('Get-Content infrastructure\\docker\\.env.dev'), 'bloquea'],
  ['G5 grep en .env', bash('grep JWT infrastructure/docker/.env.dev'), 'bloquea'],
  ['G5 permite .env.example', bash('cat infrastructure/docker/.env.example'), 'permite'],
  ['G5 permite .env.storage.example', bash('cat infrastructure/docker/.env.storage.example'), 'permite'],
  ['G5 permite --env-file', bash('docker compose --env-file infrastructure/docker/.env.dev ps'), 'permite'],

  // G6 — semilla
  ['G6 make seed', bash('make seed'), 'pregunta'],

  // G7 — migraciones versionadas
  ['G7 editar migración versionada', editar('backend/prisma/migrations/20260903220811_init/migration.sql'), 'bloquea'],
  ['G7 permite migración nueva', escribir('backend/prisma/migrations/29991231000000_nueva/migration.sql'), 'permite'],
  ['G7 permite schema.prisma', editar('backend/prisma/schema.prisma'), 'permite'],

  // G8 — state
  ['G8 escribir state', escribir('.claude/state/verificado.json', '{}'), 'bloquea'],

  // G9 / G11 — escenarios y revisión
  ['G9 principal escribe escenarios', escribir('.claude/plans/HU-37/escenarios.md'), 'bloquea'],
  ['G9 analista escribe escenarios', escribir('.claude/plans/HU-37/escenarios.md', 'x', 'analista-spec'), 'permite'],
  ['G11 principal escribe revisión', escribir('.claude/plans/HU-37/revision.md'), 'bloquea'],
  ['G11 revisor escribe revisión', escribir('.claude/plans/HU-37/revision.md', 'x', 'revisor-hu'), 'permite'],
  ['G9 permite tests.md del principal', escribir('.claude/plans/HU-37/tests.md'), 'permite'],

  // G10 — tests de integración
  ['G10 sin HU activa: pregunta', editar('backend/test/modules/identity/login.int.spec.ts'), 'pregunta'],
  ['G10 sin HU activa: helper pregunta', editar('backend/test/shared/factories/user.factory.ts'), 'pregunta'],
  ['G10 autor-tests escribe', escribir('backend/test/modules/x/y.int.spec.ts', 'x', 'autor-tests'), 'permite'],
  ['G10 permite unitario del principal', editar('backend/src/shared/domain/cuit.spec.ts'), 'permite'],
  ['G10 con HU activa: bloquea', escribir('backend/test/modules/x/y.int.spec.ts'), 'bloquea', 'hu-activa'],
  ['G10 con HU cerrada: pregunta', escribir('backend/test/modules/x/y.int.spec.ts'), 'pregunta', 'hu-cerrada'],
  ['G10 una HU de front activa no bloquea los int', escribir('backend/test/modules/x/y.int.spec.ts'), 'pregunta', 'hu-front-activa'],

  // G11 — revisión del frontend
  ['G11 principal escribe revision-front', escribir('.claude/plans/HU-37/revision-front.md'), 'bloquea'],
  ['G11 revisor-hu no escribe revision-front', escribir('.claude/plans/HU-37/revision-front.md', 'x', 'revisor-hu'), 'bloquea'],
  ['G11 revisor-front escribe revision-front', escribir('.claude/plans/HU-37/revision-front.md', 'x', 'revisor-front'), 'permite'],
  ['G11 revisor-front no escribe revision.md', escribir('.claude/plans/HU-37/revision.md', 'x', 'revisor-front'), 'bloquea'],

  // G13 — tests E2E del frontend
  // Con un proyecto vacío ('sin-planes'): contra el repo real dependerían de si hay una HU de front en curso.
  ['G13 sin HU de front: pregunta', editar('frontend/e2e/catalogs/materials/materials.e2e.spec.ts'), 'pregunta', 'sin-planes'],
  ['G13 sin HU de front: support pregunta', editar('frontend/e2e/support/routes.ts'), 'pregunta', 'sin-planes'],
  ['G13 autor-e2e escribe', escribir('frontend/e2e/x/y.e2e.spec.ts', 'x', 'autor-e2e'), 'permite'],
  ['G13 con HU de front activa: bloquea', escribir('frontend/e2e/x/y.e2e.spec.ts'), 'bloquea', 'hu-front-activa'],
  ['G13 con HU de front cerrada: pregunta', escribir('frontend/e2e/x/y.e2e.spec.ts'), 'pregunta', 'hu-front-cerrada'],
  ['G13 con una task DTC-nn de front activa: bloquea', escribir('frontend/e2e/x/y.e2e.spec.ts'), 'bloquea', 'task-front-activa'],
  ['G13 una carpeta de plan con nombre inválido no cuenta', escribir('frontend/e2e/x/y.e2e.spec.ts'), 'pregunta', 'carpeta-invalida-activa'],
  ['G13 una HU de back activa no bloquea los E2E', escribir('frontend/e2e/x/y.e2e.spec.ts'), 'pregunta', 'hu-activa'],
  ['G13 no toca los reportes de Playwright', escribir('frontend/e2e/.report/index.html'), 'permite'],
  ['G13 no toca el código del front', editar('frontend/src/features/catalogs/materials/pages/MaterialsPage.tsx'), 'permite'],

  // G12 — línea base
  [
    'G12 agregar entrada',
    escribir('.claude/hooks/desvios-conocidos.json', JSON.stringify([{ archivo: 'a.ts', chequeo: 'F3' }, { archivo: 'b.ts', chequeo: 'F6' }])),
    'bloquea',
    'linea-base',
  ],
  ['G12 quitar entrada', escribir('.claude/hooks/desvios-conocidos.json', '[]'), 'permite', 'linea-base'],
  ['G12 JSON inválido', escribir('.claude/hooks/desvios-conocidos.json', '[{'), 'bloquea', 'linea-base'],

  // Rutas absolutas de Windows y fuera del proyecto
  ['ruta absoluta de state', escribir('<RAIZ>\\.claude\\state\\x.json'), 'bloquea'],
  ['fuera del proyecto', escribir('C:\\otra\\cosa.txt'), 'permite'],

  // Otras herramientas y entradas raras
  ['Read no aplica', { tool_name: 'Read', tool_input: { file_path: '.claude/state/x' } }, 'permite'],
  ['JSON ilegible con migrate', '{ roto prisma migrate dev', 'bloquea'],
  ['JSON ilegible inofensivo', '{ roto', 'permite'],
];
