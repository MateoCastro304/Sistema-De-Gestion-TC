# Tornería Castro SRL — Sistema de Gestión

Monolito modular: backend NestJS + Prisma + PostgreSQL, SPA React (`frontend/`), servicio auxiliar de PDF en
Python.
Infra: Docker Compose sobre EC2, GitHub Actions, S3. Auth: JWT (access + refresh) y RBAC por Guards.

## Fuentes de verdad

Se leen bajo demanda; no se asume su contenido ni se copian acá.

| Qué | Dónde |
| --- | --- |
| Historias de usuario | `docs/dominio/historias-de-usuario/**/hu-<nn>-*.md` (HU-nn = CU-nn; el id de Jira, DTC-xx, está en la línea 3 de la HU) |
| Espejo de la HU en Jira | La tarea `DTC-xx` del sprint: sus criterios de aceptación están en la **descripción**. Se **coteja** con la HU al arrancarla (fase 0.5 de los skills) y las dos tienen que decir lo mismo. No se arma una HU desde Jira |
| Casos de uso, reglas, estados, permisos | `docs/dominio/` (`04-actores-y-casos-de-uso.md`, `02-reglas-de-negocio.md`, `06-maquinas-de-estado.md`, `07-matriz-rbac.md`, `Matriz de permisos.md`) |
| Contrato de la API | **el vigente**: `docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto. El OpenAPI (`docs/api-contract/openapi/`) no se consulta |
| Arquitectura del backend | `docs/arquitectura/backend.md` (anatomía del subsistema, errores, nombres, desvíos conocidos) |
| Arquitectura del frontend | `docs/arquitectura/frontend.md` y sus guías: `frontend-estructura.md` (carpetas, reglas entre carpetas, nombres, roles), `frontend-shared.md` (componentes, `http`, `ApiError`) y `frontend-mocks.md` (mocks y usuarios de prueba) |
| Pantallas, textos y estilos | **el prototipo vigente**: el HTML de un solo archivo de `docs/prototipo/` con la versión más alta (`node scripts/lib/fuentes.mjs prototipo`). Es enorme y casi sin saltos de línea: no se lee entero ni se le pasa grep; se busca con `node scripts/lib/fuentes.mjs prototipo buscar <texto>`. `docs/prototipo/fuente/` puede estar desactualizada: no se usa |
| Decisiones | `docs/decisiones/` — ADR-013 (hexágono por subsistema) y ADR-014 (subsistemas y dueño de cada tabla) para fronteras |
| Pruebas | Back: `docs/testing/pruebas-backend.md` y `backend/test/README.md`. Front: `docs/testing/pruebas-frontend.md` |

No asumir que un subsistema, módulo, puerto o modelo existe: verificarlo en `backend/src/` y en
`backend/prisma/schema.prisma`. Lo mismo con una feature, un componente o un mock del front: verificarlo en
`frontend/src/`. Si una decisión técnica contradice un ADR, avisar antes de implementar.

## Comandos

| Acción | Comando |
| --- | --- |
| Estado del entorno (lo corre solo al abrir la sesión) | `node scripts/init.mjs --check` |
| Verificación rápida del back (en cada corte de paso) | `node scripts/verificar.mjs --rapido` |
| Verificación completa del back (antes de revisar y de cerrar) | `node scripts/verificar.mjs` |
| Verificación rápida del front (en cada corte de paso) | `node scripts/verificar.mjs --front --rapido [--e2e e2e/<area>/<feature>] [--workers <n>]` |
| Verificación completa del front (una vez por HU, en su paso de verificación) | `node scripts/verificar.mjs --front [--workers <n>]` (con `--workers 1` si los E2E se cortan por tiempo) |
| Contrato vigente / ruta de una HU | `node scripts/lib/fuentes.mjs contrato` · `node scripts/lib/fuentes.mjs hu <nn>` |
| Prototipo vigente / buscar en él | `node scripts/lib/fuentes.mjs prototipo` · `node scripts/lib/fuentes.mjs prototipo buscar <texto> [--contexto <n>] [--max <n>]` |
| Fronteras de todo el backend | `node .claude/hooks/fronteras.mjs --todo` |
| Implementar una HU de backend | `/implementar-hu-backend HU-<nn>` |
| Levantar el entorno (usuario) | `make dev-up` |
| Crear migración (la corre el usuario) | `make migrate-create name=<nombre>` |
| Aplicar migraciones (la corre el usuario) | `make migrate-dev` |

`verificar.mjs` es la única forma de verificar. El back corre tsc, lint, formato y tests dentro del
contenedor `backend` (tiene que estar arriba). El front (`--front`) corre lint, build y los E2E en el host,
contra los mocks: no necesita Docker ni el backend. Cada uno deja su marca, que mira el hook de cierre: sin
ella no se cierra un turno con cambios en `backend/` o `frontend/`.

## Flujo de trabajo: planificar todo, después avanzar paso a paso

Vale para todo: una HU, un fix, un refactor y los cambios al propio harness.

Cada HU se trabaja en su propia rama, creada desde `develop` actualizado:
`feature/DTC-<xx>-<slug-en-inglés>-<frontend|backend>` (por ejemplo `feature/DTC-33-login-frontend`). La crea el
desarrollador; la IA no trabaja una HU sobre `develop` ni `main`.

1. **Comprender y analizar.** Solo se lee: objetivo, contexto, documentos y código involucrados.
2. **Plan completo**, con todos los pasos numerados. Por cada paso: qué hace, qué archivos toca, cómo se
   verifica. Además: qué encontraste, riesgos y lo que no se va a hacer.
3. ⏸ **Aprobación del plan.** Se espera una aprobación explícita.
4. Con el plan aprobado, se ejecuta **un solo paso**, tocando solo los archivos previstos, y se frena con el
   **corte de paso**. ⏸ Se espera la aprobación del paso siguiente. Nunca se encadenan dos pasos sin un
   mensaje del desarrollador en el medio.
5. Si un paso descubre algo que cambia el plan (otro archivo, otra capa, una migración, un desvío), se frena
   **antes** de hacerlo, se propone el ajuste y se espera aprobación.

**Corte de paso** (formato fijo):

```
✅ Paso N/M · <nombre> — hecho
   <archivo>  (<nuevo|modificado>: qué cambió, en una línea)
   Verificación del paso: <qué se corrió y su resultado>
   Novedades respecto del plan: ninguna | <cuál y por qué>
➡️ Paso N+1/M · <nombre>
   <archivos que va a tocar>
¿Aprobás el paso N+1?
```

Los cambios se listan con una línea por archivo; el diff completo se ve en el panel de cambios o si el
desarrollador lo pide.

## Cuándo se frena y se pregunta

- La HU, el CU y el contrato no coinciden, o falta un dato.
- La HU de `docs/` y su tarea de Jira no coinciden: se frena, se propone una resolución por diferencia y
  decide el desarrollador (lo que es del Product Owner se escala con la pregunta redactada).
- Una decisión contradice un ADR, `docs/arquitectura/backend.md` o `docs/arquitectura/frontend.md`.
- El contrato y el prototipo no coinciden en una pantalla y el contrato no lo resolvió (§8).
- No está claro qué subsistema es el dueño de algo, o haría falta un subsistema o una tabla nueva.
- Un test de integración o E2E contradice al código: ¿quién tiene razón, el código o el contrato?
- Cambia el esquema de la base.

## Lo que la IA nunca hace

- **Ejecutar migraciones**: ni `make migrate-*`, ni `prisma migrate` (salvo `status`), ni `prisma db push`.
  Se modifica `schema.prisma` y el usuario genera y aplica la migración.
- Editar una migración ya versionada (Prisma valida el checksum): para corregir, una migración nueva.
- Editar la documentación **normativa** (`docs/dominio/`, `docs/decisiones/`, `docs/api-contract/`) para que
  coincida con el código: se reporta la inconsistencia y se propone el cambio. La **descriptiva**
  (`docs/arquitectura/`, `docs/testing/`, los README) sí se actualiza, en la misma HU que la deja vieja
  (`rules/docs.md`).
- Introducir infraestructura nueva (Redis, colas, brokers) sin un ADR previo.
- Instalar dependencias o cambiar configuración (Vite, ESLint, tsconfig, Playwright, Nest, Jest) sin preguntar.
- Tocar el backend en una HU de frontend, o el frontend en una de backend, sin que el plan lo diga.
- Commitear o pushear sin que se lo pidan.
- Agregar líneas de autoría (`Co-Authored-By`, "Generated with Claude Code") a un commit o un PR.

## Convenciones

- Cómo queda el código: `.claude/rules/backend.md` y `.claude/rules/frontend.md`. Cómo se escriben las
  pruebas: `.claude/rules/backend-tests.md` y `.claude/rules/frontend-tests.md`. Se cargan solas al tocar
  esos archivos.
- Validación sintáctica en los DTO HTTP (class-validator); la semántica vive en el dominio.
- Las FK polimórficas de `file` (`entity_type` + `entity_id`) no tienen integridad en la base: se validan
  en la aplicación.
- Código en inglés; comentarios, documentación y mensajes al usuario (y textos de pantalla), en español.

## HU en curso

Cada HU vive en `.claude/plans/HU-<nn>/`. Al retomar una HU, leer primero su `progreso.md`.
