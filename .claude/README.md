# Harness de IA del proyecto

Guía para desarrolladores: qué es, cómo se usa, cómo funciona por dentro y qué restricciones impone.
Alcance: **backend y frontend**. Un solo harness, con una parte común y una parte propia de cada lado.

> Este archivo es para personas. Lo que lee la IA en cada sesión es `.claude/CLAUDE.md`.

Cómo leerla: la parte **común** (secciones 1 a 3) vale para todos. Después, la sección 4 es del **backend** y
la 5 del **frontend**: leé la de tu lado. Las secciones 6 a 9 (cómo funciona, restricciones, mantenimiento y
problemas) cubren los dos.

---

## 1. Qué es y para qué sirve

El harness es todo lo que rodea al asistente de IA (Claude Code) cuando trabaja en este repo: reglas,
controles automáticos, dos guiones para implementar historias de usuario (uno del back y otro del front) y
cinco agentes especializados.

Persigue cuatro cosas:

1. **Lo verificable se chequea con código, no se pide.** Migraciones, comandos destructivos, fronteras entre
   subsistemas y "no cerrar sin verificar" los controlan scripts que se ejecutan siempre, no un texto que la
   IA sigue casi siempre.
2. **Independencia.** Un agente extrae los escenarios de la documentación sin ver el código; otros escriben
   los tests sin poder leer la implementación (los de integración del back sin `backend/src/`, los E2E del
   front sin las pantallas); otros revisan sin haber implementado.
3. **El desarrollador conduce.** La IA planifica todos los pasos, espera tu aprobación y después avanza **un
   paso por vez**, mostrando qué cambió y pidiendo aprobación para el siguiente.
4. **Lo mismo para todo el equipo.** La configuración está versionada en `.claude/settings.json`.

### La fuerza de cada mecanismo

De más fuerte a más débil. Lo que se puede detectar mirando el código va arriba.

| Mecanismo | Dónde | Se cumple |
| --- | --- | --- |
| Hook | `.claude/hooks/*.mjs`, registrados en `settings.json` | siempre |
| Permiso | `permissions` en `settings.json` | siempre, por patrón de texto |
| Subagente con hooks propios | `.claude/agents/*.md` | siempre, dentro de ese agente |
| Skill | `.claude/skills/implementar-hu-backend/`, `.claude/skills/implementar-hu-frontend/` | casi siempre (es un guion) |
| Regla | `.claude/rules/*.md` | casi siempre (se carga al tocar ciertos archivos) |
| `CLAUDE.md` | `.claude/CLAUDE.md` | casi siempre (se carga en cada sesión) |

---

## 2. Requisitos y primera vez

Para todos:

- **Abrí Claude Code en la raíz del repo**, no en `backend/` ni en `frontend/`: el harness vive en
  `.claude/` de la raíz.
- **Node** instalado en tu máquina (no solo en el contenedor): los hooks corren en el host. Probado con
  Node 22 y 24.
- **Git Bash** en Windows: Claude Code lo usa para ejecutar los hooks.
- La primera vez que abrís Claude Code en el repo, **aceptá la confianza de la carpeta**. Sin eso no corren
  los hooks de los agentes (`.claude/agents/*.md`).
- Preferencias personales (permisos propios, por ejemplo): `.claude/settings.local.json`, que no se versiona.
  Lo que tiene que valer para todos va en `.claude/settings.json`.
- Si el repo está en una carpeta de OneDrive, marcala como **"Mantener siempre en este dispositivo"** (o
  sacala de OneDrive): un archivo que quedó solo en la nube no lo ven ni git, ni Playwright, ni los hooks.

Backend: **Docker** con el entorno de desarrollo arriba (`make dev-up`) para verificar y correr tests.

Frontend: `npm install` en `frontend/` y los navegadores de Playwright (`npx playwright install`, una vez).
No necesita Docker ni el backend: todo se prueba contra los mocks.

Para comprobar que el harness funciona:

```bash
node .claude/hooks/pruebas/correr.mjs
```

Tiene que terminar con `N/N casos OK`.

---

## 3. Uso diario (común)

### 3.1 Al abrir una sesión

El hook `SessionStart` corre `scripts/init.mjs --check` y la IA recibe un resumen como este, sin que se lo
pidas:

```
Entorno TC
✅ Docker 29.3.1 · Node 24.13.0
📄 Contrato vigente: docs/api-contract/API_CONTRACT_SPRINT_3.md
✅ backend arriba (Up 6 minutes (healthy))
✅ migraciones al día
✅ /health/db 200
📌 HU en curso (back): HU-37 · esperando-aprobacion (paso 3) · pendiente: aplicar migración (leé su progreso.md antes de seguir)
📌 HU en curso (front): HU-14 · paso 2 en curso (leé su progreso-front.md antes de seguir)
⚠️ backend/ con cambios sin verificar (último verde: 04/12 10:32)
⚠️ frontend/ con cambios sin verificar (último verde: 04/12 11:05)
```

Solo lee: nunca levanta servicios ni migra. Si trabajás solo en el front, los avisos de Docker y del backend
apagado no te afectan.

### 3.2 Cómo trabaja la IA: planificar todo, después paso a paso

Vale para cualquier tarea, del back o del front (una HU, un fix, un refactor, un cambio al propio harness):

1. **Lee y analiza** sin tocar nada.
2. **Propone el plan completo**: pasos numerados, qué archivos toca cada uno, cómo se verifica, riesgos y lo
   que no va a hacer.
3. ⏸ **Espera tu aprobación del plan.**
4. Hace **un solo paso** y se frena con el **corte de paso**:

   ```
   ✅ Paso 1/10 · Dominio — hecho
      material.entity.ts        (modificado: método deactivate() que rechaza la doble baja)
      material-inactive.error.ts (nuevo)
      material.entity.spec.ts   (modificado: 4 tests)
      Verificación del paso: tsc ✅ · unit 690/690 ✅ · fronteras ✅
      Novedades respecto del plan: ninguna
   ➡️ Paso 2/10 · Puerto y caso de uso
      material.repository.ts, deactivate-material.use-case.ts (+spec)
   ¿Aprobás el paso 2?
   ```

5. ⏸ Espera tu aprobación del paso siguiente. Si un paso descubre algo que cambia el plan (otro archivo,
   otra capa, una migración, una dependencia), se frena **antes** de hacerlo y te propone el ajuste.

El diff completo de cada paso lo ves en el panel de cambios. Si querés que corrija algo, decíselo en el corte:
lo hace dentro del mismo paso y vuelve a cortar.

### 3.3 Lo común a las dos skills

- **Solo las podés invocar vos** (`/implementar-hu-backend`, `/implementar-hu-frontend`): la IA no puede
  arrancarlas por su cuenta. Aceptan `HU-37`, `CU-37` o `37`, y también HU con
  sub-número: `HU-14.3` o `14.3` (su carpeta de planes es `.claude/plans/HU-14.3/`).
- **La HU tiene que estar cargada** en `docs/dominio/historias-de-usuario/sprint<n>/hu-<nn>-<slug>.md`. Si no
  está, la IA te la pide y no arranca. No arma una HU desde el caso de uso, Jira ni otra fuente.
- **Una carpeta por HU**: `.claude/plans/HU-<nn>/`, la misma para el back y el front. Los dos lados comparten
  `escenarios.md` (qué hay que cumplir); cada uno tiene su plan, su progreso y su revisión.
- **Documentación siempre al día.** Las dos skills tienen un paso **Documentación**: la IA actualiza los
  documentos *descriptivos* que la HU dejó viejos (arquitectura, pruebas, README) y te los muestra en el
  corte. Los *normativos* (dominio, decisiones, contrato) nunca los cambia para que coincidan con el código:
  te reporta la inconsistencia y te propone el cambio (`.claude/rules/docs.md`).
- **Retomar en otra sesión:** volvé a invocar la skill con la misma HU. La IA lee el progreso, repite el
  último corte y espera; no avanza sola.
- **Al terminar:** la IA no commitea ni pushea. Revisás el diff y commiteás vos.

| Archivo de `.claude/plans/HU-<nn>/` | Qué es | Lo escribe |
| --- | --- | --- |
| `escenarios.md` | Qué hay que cumplir, tal como lo dicen las fuentes (back y front) | analista-spec |
| `tests.md` · `tests-front.md` | Dónde se prueba cada escenario | IA principal |
| `progreso.md` · `progreso-front.md` | Estado, tabla de pasos, tus decisiones, pendientes, bitácora | IA principal |
| `revision.md` · `revision-front.md` | Tabla de cumplimiento y veredicto | revisor-hu · revisor-front |

### 3.4 Comandos útiles

| Acción | Comando |
| --- | --- |
| Estado del entorno | `node scripts/init.mjs --check` |
| Contrato vigente | `node scripts/lib/fuentes.mjs contrato` |
| Ruta de una HU | `node scripts/lib/fuentes.mjs hu 37` |
| Verificar el back | `node scripts/verificar.mjs [--rapido]` |
| Verificar el front | `node scripts/verificar.mjs --front [--rapido] [--e2e e2e/<area>/<feature>]` |
| Fronteras de todo el backend | `node .claude/hooks/fronteras.mjs --todo` |
| Fronteras de algunos archivos | `node .claude/hooks/fronteras.mjs --archivos <rutas…>` |
| Pruebas del propio harness | `node .claude/hooks/pruebas/correr.mjs` |

---

## 4. Backend

### 4.1 Implementar una HU de backend

```
/implementar-hu-backend HU-37
```

Qué pasa:

```
0. ARRANQUE      resuelve la HU y el contrato vigente; crea .claude/plans/HU-37/progreso.md
                 (o retoma la HU donde quedó, repitiendo el último corte)
A. ESPECIFICACIÓN  analista-spec ──► escenarios.md + dudas
                 ⏸ si hay dudas o inconsistencias en la documentación, te las muestra con las citas
B. PLAN          diseño + tests.md (dónde se prueba cada escenario, con motivo y casos de cada prueba
                 de integración, mínimo por endpoint y cupos) + tabla de pasos
                 ⏸ aprobás el plan y sus cupos · el autor-tests arranca en segundo plano
C. PASOS         uno por capa, cada uno con su corte ⏸:
                 1 dominio · 2 puertos y caso de uso · 3 esquema (⏸ migración, la corrés vos)
                 4 persistencia · 5 HTTP y módulo · 6 tests de integración (los muestra)
                 7 verificación completa · 8 documentación · 9 revisión independiente · 10 cierre
```

Puntos donde decidís vos: las dudas de especificación, el plan, cada corte y las migraciones.

### 4.2 Verificar el backend

`scripts/verificar.mjs` es **la única forma de verificar**. La usa la IA y la podés usar vos:

```bash
node scripts/verificar.mjs --rapido
```

```bash
node scripts/verificar.mjs
```

| Modo | Qué corre (dentro del contenedor `backend`) | Cuándo |
| --- | --- | --- |
| `--rapido` | `tsc` (código y tests) + unitarios + fronteras · ~1 min | en cada corte de paso |
| completo | lo anterior + `lint` + `format:check` + integración (`test:int:all`) + control de cupos · ~3-4 min | antes de revisar y de cerrar |

Corta en el primer error. Si todo da verde, guarda una marca en `.claude/state/` con un hash de los cambios de
`backend/` (incluye los archivos nuevos sin versionar). Al final lista lo que **no** verificó (sentido de
negocio, migraciones pendientes, contrato si se tocó HTTP).

### 4.3 Tests de integración

El harness decide **cuántos** tests de integración puede haber y **quién** los escribe. Cómo se escriben está
en `.claude/rules/backend-tests.md` y `backend/test/README.md`: si esto y la regla difieren, manda la regla.

#### Qué cambió en el harness

| Cambio | Dónde | Qué significa para vos |
| --- | --- | --- |
| La corrida ya no se cuelga | `infrastructure/docker/docker-compose.dev.yaml` (sin `TESTCONTAINERS_HOST_OVERRIDE`), `forceExit` en las configs de Jest | Si tu contenedor `backend` es anterior al cambio, recrealo con `make dev-up` |
| Límite de tiempo | `scripts/verificar.mjs` | La integración se corta a los 8 minutos y lo informa |
| Corrida en paralelo | `backend/test/jest-integration-all.config.ts`, `backend/test/int-all/` | Varios workers, cada uno con su propia copia de la base |
| Cada prueba tiene un motivo | `rules/backend-tests.md`, plantilla `tests.md` | Lo que no entra en un motivo va a unitario |
| Cupo por archivo | `scripts/presupuesto-integracion.json`, `scripts/lib/presupuesto.mjs`, `verificar.mjs` | La verificación completa falla si un archivo supera su cupo |
| Permisos en una sola suite | `backend/test/modules/identity/authorization.int.spec.ts` | Las demás suites no prueban `401` ni `403` por rol |
| Agentes y skill al día | `agents/autor-tests.md`, `agents/revisor-hu.md`, `implementar-hu-backend` | El plan de una HU trae motivos, mínimo y cupos; el revisor los controla |

#### Cómo correrlos

Con el backend arriba (`make dev-up`):

| Para | Comando | Controla cupos |
| --- | --- | --- |
| Verificar antes de revisar o cerrar | `node scripts/verificar.mjs` | sí |
| Correr toda la integración | `make backend-test-int` | no |
| Correr algunas suites mientras trabajás (en serie) | `make backend-test-int SUITE=<patrón>` | no |

`verificar.mjs --rapido` **no** corre integración.

```powershell
make backend-test-int SUITE=modules/supplier
```

Los workers son la mitad de los núcleos y como mucho 3; la variable `INT_WORKERS` lo cambia (de 1 a 4) y cada
worker suma unos 0,4 GB de memoria. Desde `make backend-shell`:

```bash
INT_WORKERS=1 npm run test:int:all
```

#### Qué va a integración

Solo lo que un unitario no puede demostrar. Cada prueba declara **un motivo**:

| Motivo | Cuántos |
| --- | --- |
| Éxito: forma exacta y lo guardado | 1 o 2 por endpoint |
| Regla que depende de la base | 1 por `code` |
| Comunicación entre módulos (puerto + ACL) | los que hagan falta |
| Transacción, concurrencia, restricción de la base | los que hagan falta |
| `400` de forma | 1 por endpoint; el resto, en el spec del DTO |
| `403` que depende del recurso o de su estado | los que hagan falta |
| `404` | 1 por recurso |
| Id de ruta inválido, orden entre errores | 1 por recurso |

Además, por cada endpoint que escribe, el plan responde (con una prueba o con «no aplica» y su razón): qué
guarda en cada tabla, qué errores dependen de los datos, con qué módulos habla, qué pasa si falla a mitad de
camino y si dos pedidos a la vez pueden chocar.

#### Cupos

`scripts/presupuesto-integracion.json` dice cuántas pruebas puede ejecutar cada archivo. La clave es la ruta
dentro de `backend/test/modules/` sin `.int.spec.ts` (`supplier/suppliers`), y cada fila de un `it.each`
cuenta una. No hay un número fijo para todos: sale del plan de tests aprobado, así un alta de rubro y el
registro de una cotización no tienen el mismo tope. `identity/authorization` está exenta.

| La verificación dice | Qué hacer |
| --- | --- |
| `ejecuta N pruebas y su cupo es M` | Sobran pruebas: quitarlas, o aprobar el cupo nuevo en un plan |
| `no tiene cupo` | Es un archivo nuevo: sumar su entrada, con un plan aprobado |
| `tiene cupo y no ejecuta ninguna prueba` | El archivo se borró o quedó vacío: quitar la entrada |
| `ejecuta N de M` (aviso, no falla) | Falta un caso del plan, o hay que bajar el cupo |
| `Cupos que suben respecto de develop` (aviso) | Comprobar que cada uno esté en un plan que aprobaste |

Subir o sumar un cupo lo decidís vos. Como está en `scripts/`, la IA te pide confirmación para editarlo.

#### Casos habituales

- **HU nueva:** `/implementar-hu-backend HU-<nn>`. En el plan revisás, por endpoint, cuántas pruebas hay y por
  qué motivo, y qué cupos cambian. Al aprobarlo, la IA los anota y el `autor-tests` escribe exactamente esos
  casos.
- **Ruta nueva:** sumar su fila (ruta → roles, según el contrato) en `identity/authorization.int.spec.ts`. Sin
  esa fila la suite falla y nombra la ruta.
- **Fix o refactor fuera de una HU:** decí en el plan qué pruebas se suman o se quitan y con qué cupo. Si hay
  alguna HU de backend con plan aprobado, los tests de integración y `backend/test/shared/` los escribe solo
  el `autor-tests` (G10), así que pedile a la IA que se lo delegue.
- **Quitar pruebas:** antes hay que poder citar dónde queda cubierto lo que se saca; si no lo cubre nada,
  primero va el unitario. Después se baja el cupo.

---

## 5. Frontend

### 5.1 Implementar una HU de frontend

```
/implementar-hu-frontend HU-14
```

El front trabaja **antes que el backend**, así que todo se prueba contra los mocks (MSW), que siguen el
contrato vigente. El orden es siempre **mocks → tests → pantalla**: los tests E2E nacen en rojo y la pantalla
los pone en verde.

```
0. ARRANQUE      resuelve la HU (y su id de Jira, DTC-xx), el contrato vigente y el sprint;
                 crea .claude/plans/HU-14/progreso-front.md (o retoma donde quedó)
A. ESPECIFICACIÓN  reutiliza escenarios.md si ya lo escribió el analista para el back;
                 si no, analista-spec ──► escenarios.md + dudas ⏸
B. PLAN          contrato + prototipo + feature parecida → tests-front.md + tabla de pasos
                 ⏸ si el contrato y el prototipo no coinciden, te pregunta
                 ⏸ aprobás el plan · desde acá frontend/e2e/ lo escribe solo el autor-e2e
C. PASOS         cada uno con su corte ⏸:
                 1 mocks al día con el contrato
                 2 tests E2E (autor-e2e, sin ver pantallas) · fallan en rojo por la razón correcta
                 3 API: tipos, *.api.ts, keys, queries · 4 componentes y schema
                 5 pantalla, ruta, tarjeta del panel, index.ts · los E2E de la feature en verde
                 6 verificación completa · 7 documentación · 8 revisión independiente · 9 cierre
```

Puntos donde decidís vos: las dudas de especificación, las diferencias entre contrato y prototipo, el plan,
cada corte, y cualquier dependencia o cambio de configuración (Vite, ESLint, Playwright, tsconfig).

Si un test E2E falla, la IA decide quién tiene razón citando el contrato o el prototipo. Nunca debilita un
test para que pase: si el test está mal, se lo devuelve al autor-e2e con la cita; si es ambiguo, te pregunta.

### 5.2 Verificar el frontend

Corre en tu máquina, en `frontend/`, contra los mocks:

```bash
node scripts/verificar.mjs --front --rapido --e2e e2e/catalogs/materials
```

```bash
node scripts/verificar.mjs --front
```

| Modo | Qué corre | Cuándo |
| --- | --- | --- |
| `--front --rapido` | `lint` + `build` (+ los E2E de la carpeta de `--e2e`, si se pasa) | en cada corte de paso |
| `--front` | `lint` + `build` + **todos** los E2E (los sprints cerrados siguen en verde) | antes de revisar y de cerrar |

Igual que el back: corta en el primer error, guarda su propia marca (`verificado-front*.json`) con un hash de
los cambios de `frontend/` y lista lo que **no** verificó. Si faltan `node_modules` o los navegadores de
Playwright, te lo dice.

### 5.3 Documentos del frontend

| Documento | Qué tiene |
| --- | --- |
| `docs/arquitectura/frontend.md` | Visión general, stack y estado |
| `docs/arquitectura/frontend-estructura.md` | Carpetas, reglas entre carpetas, nombres, rutas, paneles, roles |
| `docs/arquitectura/frontend-shared.md` | Componentes compartidos, `http`, `ApiError` |
| `docs/arquitectura/frontend-mocks.md` | Mocks, helpers, usuarios de prueba y decisiones de los mocks |
| `docs/testing/pruebas-frontend.md` | Cómo se escriben y se corren los E2E |
| `docs/prototipo/` | Las pantallas, sus textos y sus estilos: el HTML de un solo archivo con la versión más alta (`node scripts/lib/fuentes.mjs prototipo`, y `prototipo buscar <texto>` para buscar en él). `fuente/` puede estar desactualizada |

---

## 6. Cómo funciona

### 6.1 Mapa de archivos

```
.claude/
├── CLAUDE.md                  lo que lee la IA en cada sesión: fuentes, flujo, prohibiciones
├── README.md                  esta guía
├── settings.json              permisos y registro de hooks (versionado)
├── settings.local.json        preferencias personales (no versionado)
├── rules/
│   ├── backend.md             cómo queda el código del back   (al tocar backend/src, backend/prisma)
│   ├── backend-tests.md       cómo se escriben sus tests      (al tocar backend/test, *.spec.ts)
│   ├── frontend.md            cómo queda el código del front  (al tocar frontend/src)
│   ├── frontend-tests.md      cómo se escriben los E2E        (al tocar frontend/e2e, playwright.config.ts)
│   └── docs.md                normativa se propone, descriptiva se mantiene al día   (al tocar docs/, README)
├── skills/
│   ├── implementar-hu-backend/
│   │   ├── SKILL.md           guion del orquestador del back
│   │   └── plantillas/        escenarios.md, tests.md, progreso.md, revision.md
│   └── implementar-hu-frontend/
│       ├── SKILL.md           guion del orquestador del front
│       └── plantillas/        tests-front.md, progreso-front.md, revision-front.md
├── agents/
│   ├── analista-spec.md       docs → escenarios (back y front)                 (sonnet)
│   ├── autor-tests.md         escenarios + contrato → tests de integración      (sonnet)
│   ├── revisor-hu.md          diff del back vs docs → informe y veredicto       (opus)
│   ├── autor-e2e.md           escenarios + contrato + prototipo + mocks → E2E   (sonnet)
│   └── revisor-front.md       diff del front vs docs → informe y veredicto      (opus)
├── hooks/
│   ├── guardia.mjs            antes de cada acción: lo irreversible y quién escribe qué
│   ├── fronteras.mjs          después de cada edición: imports y capas del back (también CLI)
│   ├── registrar.mjs          después de cada edición: auditoría y qué área tocó la sesión
│   ├── verificacion-pendiente.mjs   al cerrar el turno, por área
│   ├── acceso-agente.mjs      qué puede leer y escribir cada subagente
│   ├── desvios-conocidos.json línea base de fronteras (solo se achica)
│   ├── lib/                   código compartido
│   └── pruebas/               casos de prueba de todo lo anterior
├── plans/
│   ├── HU-<nn>/               una carpeta por HU (back y front juntos)
│   └── _historico/            planes viejos, usados como casos de prueba del harness
├── state/                     marcas de verificación y sesiones (no versionado)
└── audit/                     registro diario de ediciones de la IA (no versionado)

scripts/
├── init.mjs                   estado del entorno
├── verificar.mjs              verificación rápida y completa, del back y del front (--front)
├── presupuesto-integracion.json   cupo de pruebas de cada archivo de integración
└── lib/
    ├── docker.mjs             el comando docker compose del entorno dev, en un solo lugar
    ├── fuentes.mjs            contrato vigente y ruta de una HU
    └── presupuesto.mjs        cuenta lo ejecutado y lo compara con los cupos
```

Todo en Node (`.mjs`) sin dependencias: funciona igual en Windows, Linux y macOS.

### 6.2 Fuentes de verdad que nunca se hardcodean

- **Contrato vigente:** el `docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto (comparado
  como número: 10 > 9). Cuando sale el contrato de un sprint nuevo, el harness lo toma solo.
- **HU:** se buscan por `docs/dominio/historias-de-usuario/**/hu-<nn>-*.md`, en cualquier carpeta de sprint.
  El id de Jira (`DTC-xx`) está en la línea 3 de la HU, y con él se **coteja** la HU contra su tarea de Jira
  al arrancarla (fase 0.5 de los skills): las dos tienen que decir lo mismo. Si difieren, se frena y el
  dictamen va a `.claude/plans/HU-<nn>/cotejo-jira.md`. Una HU que falta no se arma desde Jira.
- **Qué subsistemas, features o mocks existen:** no se listan; la IA lo verifica en `backend/src/` y
  `frontend/src/`.
- **OpenAPI** (`docs/api-contract/openapi/`): no es fuente de verdad; manda el contrato `.md` vigente. Los
  agentes que escriben especificación o tests no pueden leerlo (el hook bloquea cualquier carpeta `openapi`
  dentro de `docs/`, esté donde esté).

### 6.3 Los hooks

| Hook | Evento | Qué hace |
| --- | --- | --- |
| `init.mjs` | al abrir sesión | Informa entorno, contrato vigente, HU en curso (back y front) y cambios sin verificar por área |
| `guardia.mjs` | antes de Bash, PowerShell, Edit, Write | Bloquea lo irreversible y hace cumplir la propiedad de archivos (G1–G13) |
| `registrar.mjs` | después de cada edición | Anota la edición en `.claude/audit/<fecha>.md` y qué área (`backend/`, `frontend/`) tocó la sesión |
| `fronteras.mjs` | después de cada edición | Si el archivo de `backend/src` viola una regla de arquitectura, la IA lo corrige en el momento (F1–F6) |
| `verificacion-pendiente.mjs` | al cerrar el turno | No deja cerrar con cambios de `backend/` o `frontend/` sin verificar |
| `acceso-agente.mjs` | antes de cada acción de un subagente | Lista de lo que cada subagente puede leer, escribir y correr |

**`guardia.mjs`:**

| Id | Bloquea |
| --- | --- |
| G1 | Migraciones: `prisma migrate` (salvo `status`), `prisma db push`, `make migrate-*` |
| G2 | Borrar volúmenes: `down -v`, `make dev-down-v`, `make clean`, `docker volume rm`, `system prune` |
| G3 | Git destructivo: `reset --hard`, `push --force`, `clean -f`, `checkout -- .`, `restore .`, `stash drop/clear` |
| G4 | Escribir por consola en migraciones, `.claude/state`, `.claude/hooks`, `.claude/settings*` o la línea base |
| G5 | Leer archivos `.env` (los `.example` sí) |
| G6 | `make seed` / `prisma db seed`: no bloquea, pide confirmación |
| G7 | Editar una migración que ya está en git |
| G8 | Editar `.claude/state/` |
| G9 | Editar `escenarios.md` (salvo el analista-spec) |
| G10 | Editar tests de integración o `backend/test/shared/` (salvo el autor-tests) mientras hay una HU de back con plan aprobado; fuera de una HU, pide confirmación |
| G11 | Editar `revision.md` (salvo el revisor-hu) o `revision-front.md` (salvo el revisor-front) |
| G12 | Agregar entradas a la línea base de desvíos (solo se pueden quitar) |
| G13 | Editar `frontend/e2e/` (salvo el autor-e2e) mientras hay una HU de front con plan aprobado; fuera de una HU, pide confirmación. Los reportes de Playwright no cuentan |

**`fronteras.mjs`** (solo backend; complementa a ESLint resolviendo la ruta real de cada import):

| Id | Chequeo |
| --- | --- |
| F1 | Un subsistema importa de otro. Solo se permite desde `infrastructure/acl/` hacia un caso de uso del otro, y de `infrastructure/<x>.module.ts` al `infrastructure/<y>.module` del otro, nombrando solo clases `…Module` (sin alias, `*`, `default` ni `import()`) |
| F2 | `core/domain` importa `application`, `infrastructure`, NestJS, Prisma, class-validator… |
| F3 | `core/application` importa infraestructura, Prisma o excepciones HTTP de NestJS |
| F4 | Prisma fuera de `infrastructure/persistence/` |
| F5 | Puertos opcionales en un caso de uso (`puerto?:`, `@Optional()`) |
| F6 | `new Date()` o `Date.now()` en dominio o aplicación (se usa `ClockPort`) |

**El hook de cierre** revisa por separado cada área que tocó la sesión (`backend/`, `frontend/`), con su
propia marca. Deja cerrar si, para cada una, el hash coincide con su última verificación completa, o con su
última verificación rápida y es un corte de paso (no hay HU de ese lado en curso, o la que hay está esperando
tu aprobación: `progreso.md` para el back, `progreso-front.md` para el front). Si no, frena una vez y le pide a
la IA que verifique o que explique por qué se frena (por ejemplo, esperando una migración).

### 6.4 Los subagentes

Un subagente arranca sin el contexto de la conversación: recibe rutas de archivos en el mensaje de
delegación, nunca explicaciones del diseño.

| Agente | Modelo | Puede leer | Puede escribir | Consola | Por qué existe |
| --- | --- | --- | --- | --- | --- |
| `analista-spec` | sonnet | `docs/` (sin el OpenAPI), planes, plantillas | solo `escenarios.md` | no | Define qué cumplir sin conocer el diseño; lee mucho y devuelve poco |
| `autor-tests` | sonnet | `docs/` (sin el OpenAPI), planes, `backend/test/`, `schema.prisma` | `backend/test/modules/`, `backend/test/shared/` | no | Tests de integración contra el contrato, sin ver la implementación |
| `revisor-hu` | opus | todo (salvo `.env`) | solo `revision.md` | `git diff/status/log/show`, fronteras | Revisión independiente del back |
| `autor-e2e` | sonnet | `docs/` (sin el OpenAPI), prototipo, planes, `frontend/e2e/`, los mocks, `roles.ts`, la config de Playwright | `frontend/e2e/` (sin los reportes) | no | Tests E2E contra el contrato y el prototipo, sin ver las pantallas |
| `revisor-front` | opus | todo (salvo `.env`) | solo `revision-front.md` | `git diff/status/log/show` | Revisión independiente del front |

Los autores no tienen consola a propósito: con consola podrían leer el código con `cat` y saltear el
bloqueo.

### 6.5 Línea base de desvíos (backend)

`.claude/hooks/desvios-conocidos.json` lista los desvíos de arquitectura que ya existían (por ejemplo, los
casos de uso de `customers` que lanzan excepciones HTTP). `fronteras.mjs` los ignora para no bloquear cada
edición de esos archivos.

- Las entradas con `"ref": "backend.md#desvios-conocidos"` están en la tabla "Desvíos conocidos" de
  `docs/arquitectura/backend.md`; las `"sin-registrar"` no.
- **Solo se achica.** Cuando se corrige un desvío, `fronteras.mjs --todo` avisa que su entrada sobra y se
  borra. Agregar una entrada está bloqueado (G12): un desvío nuevo se corrige, no se registra.

---

## 7. Restricciones

### Lo que la IA nunca hace

- **Ejecutar migraciones.** Modifica `schema.prisma` y te pide `make migrate-create name=<nombre>` y
  `make migrate-dev`.
- Editar una migración ya versionada.
- Editar la documentación normativa (`docs/dominio/`, `docs/decisiones/`, `docs/api-contract/`) para que
  coincida con el código. Reporta la inconsistencia y propone el cambio; si lo autorizás, lo edita.
- Introducir infraestructura nueva sin un ADR.
- Instalar dependencias o cambiar configuración (Vite, ESLint, tsconfig, Playwright, Nest, Jest) sin
  preguntarte.
- Tocar el backend en una HU de frontend, o al revés, sin que el plan lo diga.
- Commitear o pushear sin que se lo pidas.
- Leer archivos `.env`.
- Encadenar dos pasos sin tu aprobación en el medio.
- Arrancar una skill de HU por su cuenta.

### Lo que te va a pedir confirmación

- `git commit` y `git push`.
- Editar `docs/dominio/`, `docs/decisiones/`, `docs/api-contract/` o `docs/arquitectura/`.
- Editar hooks, agentes, `settings.json` o `scripts/`.
- Correr la semilla de la base.
- Editar un test de integración o un test E2E fuera de una HU.

### Lo que tenés que hacer vos

- Levantar el entorno del back (`make dev-up`) e instalar las dependencias del front (`npm install`).
- Generar y aplicar migraciones.
- Cargar las HU en `docs/dominio/historias-de-usuario/`.
- Borrar archivos de `.claude/hooks/` (la IA no puede por consola, G4).
- Revisar el sentido de negocio del diff y commitear.

---

## 8. Mantener el harness

### Cambiar una regla, un hook o un agente

1. Hacé el cambio (la IA te pide confirmación para hooks, agentes y settings).
2. Si es un hook, agregá casos en `.claude/hooks/pruebas/*.casos.mjs`: los que tienen que bloquear **y** los
   que tienen que pasar. La lógica de los cupos (`scripts/lib/presupuesto.mjs`) se prueba en
   `.claude/hooks/pruebas/correr.mjs`.
3. Corré `node .claude/hooks/pruebas/correr.mjs` y `node .claude/hooks/fronteras.mjs --todo`.
4. Si cambiaste un agente o una skill, abrí una sesión nueva: se cargan al empezar la sesión.

### Dónde va cada corrección

El harness crece por fallas observadas, no por anticipación. Cuando un error se repite dos veces:

| Si el problema es… | La corrección va en… |
| --- | --- |
| detectable mirando el código | un hook (`guardia`, `fronteras`) |
| de criterio | una regla (`rules/`) o el cuerpo de un agente |
| que la IA tenía la información equivocada | `CLAUDE.md`, la skill, las plantillas o el mensaje de delegación |

### Casos de prueba del harness

`.claude/plans/_historico/README.md` describe HU de backend ya cerradas (HU-09, 10 y 11) con sus escenarios
difíciles y un desvío para plantar. Después de cambiar un agente o una regla, corré una y compará: ¿encontró
los desvíos? ¿cubrió los escenarios? ¿cuántos tokens usó? Para el front todavía no hay HU de referencia.

---

## 9. Problemas frecuentes

**"La IA no me deja cerrar el turno" / mensaje `[verificación pendiente]`.** Hay cambios en `backend/` o
`frontend/` sin verificar. El mensaje dice qué comando corresponde a cada área. Si se está frenando a
propósito (esperando una migración), alcanza con que lo diga: el hook bloquea una sola vez por turno.

**Mensaje `[guardia Gn]`.** La acción está prohibida o reservada. El mensaje dice qué hacer en su lugar. Si
la necesitás de verdad (borrar un volumen, por ejemplo), hacela vos.

**Mensaje `[fronteras]` al editar.** El archivo viola una regla de arquitectura del back. La IA lo corrige en
el momento. Si creés que es un falso positivo, revisá `lib/fronteras-reglas.mjs` y agregá el caso a las
pruebas.

**`❌ backend apagado` al abrir la sesión.** `make dev-up`. Sin el backend arriba no se puede verificar el
back. El front no lo necesita.

**Una skill no aparece, o un agente "no existe".** Los agentes y skills nuevos se cargan al abrir la sesión.
Abrí una nueva.

**Quiero editar un test.** Fuera de una HU, la IA te pide confirmación. Durante una HU con plan aprobado, los
de integración solo los escribe el autor-tests y los E2E solo el autor-e2e: si un test parece mal, la IA cita
el contrato (o el prototipo) y te pregunta.

**Playwright encuentra menos tests de los que hay, o "Executable doesn't exist".** Lo primero: archivos que
OneDrive dejó solo en la nube (ver sección 2). Lo segundo: faltan los navegadores, `npx playwright install` en
`frontend/`.

**La integración se corta a los 8 minutos (`superó los 480s`).** Algo se colgó. Acotalo con
`make backend-test-int SUITE=<patrón>`.

**La integración falla con `ENOMEM` o `No tests found`.** El contenedor no pudo leer la carpeta montada desde
Windows; se vio con muy poca RAM libre. Comprobá con `docker exec torneria-backend ls /app` y repetí; si
sigue, reiniciá Docker.

**`identity/authorization` falla nombrando una ruta.** Falta su fila en la tabla de roles, o quedó una fila de
una ruta que ya no existe (ver 4.3).

**`correr.mjs` marca dos casos `G10 sin HU activa`.** Esos casos suponen que no hay ninguna HU de backend
con plan aprobado en `.claude/plans/`. Cuando la hay, el hook bloquea en lugar de preguntar y los dos fallan.

---

## 10. Límites conocidos

- **G4 detecta la escritura por consola con patrones de texto.** Un comando rebuscado podría escaparse; la
  segunda capa son los permisos `ask`/`deny` y la auditoría.
- **El hook de cierre bloquea una sola vez por turno.** Claude Code no permite más sin quedar en un bucle; la
  segunda vez, la IA tiene que justificar por escrito por qué cierra sin verificar.
- **El corte entre pasos se pide por texto** (`CLAUDE.md` y las skills), no lo fuerza un hook. Si se observa
  que la IA encadena pasos, se agrega un hook "un paso por turno".
- **`fronteras.mjs` usa patrones, no un análisis completo de TypeScript**, y solo mira el back. Las reglas
  entre carpetas del front las revisa ESLint y el revisor-front. Pasar las fronteras del back a ESLint
  (`eslint-plugin-boundaries`) queda como mejora, para que también corran en el CI.
- **El CI no corre `fronteras.mjs`** todavía.
- **El CI no controla los cupos de integración:** solo lo hace `verificar.mjs` en tu máquina.
- **G10 cubre la edición de archivos, no la consola.** El `autor-tests` no puede borrar archivos, así que un
  borrado aprobado en un plan lo hace la IA principal por consola.
- **El `autor-tests` no puede leer `.claude/rules/backend-tests.md`**, aunque sus instrucciones se lo piden:
  `acceso-agente.mjs` no incluye esa ruta.
