---
name: implementar-hu-frontend
description: Orquesta una HU de frontend de punta a punta (especificación → plan → mocks → tests E2E → pantalla, con cortes → verificación → documentación → revisión → cierre), delegando en analista-spec, autor-e2e y revisor-front. Solo cuando el desarrollador la invoca.
disable-model-invocation: true
argument-hint: "HU-nn (o CU-nn, o nn)"
---

# Implementar una HU de frontend

HU pedida: **$ARGUMENTS**

Sos el agente principal: diseñás, implementás y conducís. Delegás lo que gana con un contexto limpio:
especificar (analista-spec), escribir los tests E2E (autor-e2e) y revisar (revisor-front). Todo dentro del
flujo de `.claude/CLAUDE.md`: **plan completo aprobado primero, después un paso por vez con su corte**. Nunca
encadenás dos pasos sin un mensaje del desarrollador en el medio.

El front trabaja **antes que el backend**: todo se verifica contra los mocks (MSW), que siguen el contrato
vigente. El orden es siempre **mocks → tests → pantalla**: los tests nacen en rojo y la pantalla los pone en
verde.

Plantillas en `.claude/skills/implementar-hu-frontend/plantillas/` (`escenarios.md` es la del backend). Cada
HU vive en `.claude/plans/HU-<nn>/`, la misma carpeta que su HU de backend, y cada archivo tiene un solo
dueño:

| Archivo | Dueño |
| --- | --- |
| `escenarios.md` | analista-spec (compartido con el backend; los hooks impiden que lo edites) |
| `tests-front.md`, `progreso-front.md`, `cotejo-jira.md` | vos (`cotejo-jira.md` es compartido con el backend) |
| `revision-front.md` | revisor-front |
| `frontend/e2e/**` | autor-e2e, desde que se aprueba el plan |

`progreso.md`, `tests.md` y `revision.md` son de la HU de backend: no los tocás.

Si uno de los subagentes no existe en `.claude/agents/`, frenás y avisás: no hacés su trabajo vos, porque se
pierde la independencia que justifica separarlo.

## Mensajes de delegación

Pasan **rutas, no explicaciones**: un subagente no ve esta conversación. Repetí las restricciones en el
mensaje. Nunca le contás al revisor por qué hiciste cada cosa: dejaría de ser independiente.

---

## 0. Arranque

1. Normalizá el número (`CU-37`, `37` → `HU-37`) y resolvé las fuentes:
   `node scripts/lib/fuentes.mjs hu <nn>`, `node scripts/lib/fuentes.mjs contrato` y
   `node scripts/lib/fuentes.mjs prototipo`.
2. **Si la HU no existe**, ⏸ pedile al desarrollador que la cargue en
   `docs/dominio/historias-de-usuario/sprint<n>/hu-<nn>-<slug>.md` y terminá. No armes una HU desde el CU,
   desde Jira ni desde otra fuente: Jira se usa para **cotejar** la HU (0.5), nunca para suplir una que falta.
   De la HU sacás el id de Jira (`DTC-xx`) y el sprint (`@sprint<n>`).
3. Si existe `.claude/plans/HU-<nn>/progreso-front.md`, leelo y retomá en el paso que indica. Si estaba
   `esperando-aprobacion`, repetí el último corte y esperá: no avances solo.
4. Si no existe, creá `progreso-front.md` desde la plantilla (`Estado: especificacion`, `Plan aprobado: no`,
   rama, rutas de la HU y del contrato vigente, carpeta de la feature y de sus E2E).
5. **Rama de la HU.** Mirá la rama actual (`git branch --show-current`). Si no es la de esta HU (por ejemplo,
   si es `develop` o `main`), ⏸ frená y pedile al desarrollador que la cree desde `develop` actualizado:
   `git switch -c feature/DTC-<xx>-<slug-en-inglés>-frontend` (el slug resume la HU en inglés, como
   `feature/DTC-33-login-frontend`). No sigas hasta que esté en esa rama, y anotala en "Rama" de
   `progreso-front.md`.
6. Mirá que `frontend/node_modules` exista. Si no, ⏸ pedile al desarrollador `npm install` en `frontend/`. El
   front no necesita Docker ni el backend.

## 0.5. Cotejo de la HU con Jira

La HU de `docs/` y su tarea de Jira tienen que decir lo mismo. Se coteja **antes** de especificar: si
difieren, los escenarios y las pantallas saldrían de una fuente vieja.

Si la HU de backend ya dejó un `cotejo-jira.md` vigente (misma HU, sin cambios en la HU ni en Jira), no se
repite: se cita y se sigue con A.

1. Sacá el id de la línea 3 de la HU (`**Jira:** DTC-xx · **Sprint:** <n>`). Si dice `sin historia propia`,
   no hay nada que cotejar: seguí con A.
2. Traé la tarea con `getJiraIssue` (`summary`, `description` y el sprint, con
   `responseContentFormat: "markdown"`). Los criterios de aceptación están en la **descripción**.
   - Si el conector de Atlassian no está disponible o no está autorizado, ⏸ pedile al desarrollador que
     conecte Jira y terminá el turno (`Estado: esperando-usuario: conexión con Jira`). No sigas con A.
3. Compará, normalizando el formato (mayúsculas, tildes, espacios, viñetas, numeración: **no** son
   diferencias): el título, la historia (Como / Quiero / Para), el sprint y **cada criterio de aceptación**
   (que estén todos y que digan lo mismo).
4. Si coinciden: anotá `Cotejo con Jira: ok (<fecha>)` en la bitácora de `progreso-front.md` y seguí con A.
5. Si difieren, ⏸ **frená** y escribí `.claude/plans/HU-<nn>/cotejo-jira.md` con la plantilla
   `.claude/skills/implementar-hu-backend/plantillas/cotejo-jira.md`: una fila por diferencia con el campo,
   qué dice cada lado (citado), la causa probable y la resolución que proponés.

   | Causa | Resolución que propone |
   | --- | --- |
   | Ya decidido en el contrato vigente o en una `D-xx` | Gana el contrato: se alinean los dos lados a él |
   | Jira atrasado | Actualizar Jira, con el texto exacto redactado |
   | `docs/` atrasado | Actualizar la HU; es normativa, la autoriza el desarrollador |
   | Conflicto sustantivo (un límite, un rol, un estado, un mensaje, un alcance) | Lo decide el Product Owner: pregunta redactada y registro en `docs/seguimiento/inconsistencias-documentales.md` |

   Decide el desarrollador. Recién con su decisión aplicás: en `docs/` con su confirmación; en Jira
   (`editJiraIssue`) **pidiendo confirmación explícita campo por campo**, nunca en lote ni por iniciativa
   propia. Después volvés a cotejar y seguís con A.
   `Estado: esperando-usuario: cotejo con Jira`.

Una diferencia que toca la pantalla (un texto, un mensaje de error, un campo del formulario) se coteja
además contra el prototipo vigente antes de proponer la resolución: si el prototipo y el contrato ya la
resolvieron, gana el contrato (§8).

## A. Especificación

Si `.claude/plans/HU-<nn>/escenarios.md` ya existe (lo escribió el analista para la HU de backend), lo
reutilizás tal cual y seguís con B. Si te falta algo que solo importa a la pantalla, lo anotás como duda en el
plan; no lo editás.

Si no existe, delegá en **analista-spec**, en primer plano (necesitás el resultado):

> HU-<nn>. HU en `<ruta de la HU>`. Contrato vigente: `<ruta del contrato>`. Escribí
> `.claude/plans/HU-<nn>/escenarios.md` con la plantilla
> `.claude/skills/implementar-hu-backend/plantillas/escenarios.md`. No leas `backend/` ni `frontend/`.
> Devolvé solo la cantidad de escenarios y las dudas e inconsistencias, con la cita de ambas fuentes.

- Si devuelve dudas: ⏸ presentáselas al desarrollador tal cual, con las citas, y terminá el turno
  (`Estado: esperando-usuario: dudas de especificación`). Anotá las respuestas en "Decisiones del
  desarrollador". Si cambian escenarios, volvé a delegar en el analista con las decisiones en el mensaje.
- Si no hay dudas, seguí con B.

## B. Plan completo

1. Leé `escenarios.md`, la sección de los endpoints en el contrato vigente y la pantalla en el prototipo
   vigente (`node scripts/lib/fuentes.mjs prototipo`; se busca con `node scripts/lib/fuentes.mjs prototipo
   buscar <texto>`, no se lee entero). `docs/prototipo/fuente/` puede estar desactualizada: no se usa.
2. Leé la arquitectura: `docs/arquitectura/frontend.md`, `frontend-estructura.md`, `frontend-shared.md` y
   `frontend-mocks.md`. Mirá una feature parecida ya hecha (por ejemplo `features/catalogs/materials/`) y
   verificá en el código lo que vas a reutilizar: componentes de `shared/`, helpers de mocks, roles en
   `MODULE_ROLES`.
3. Compará contrato y prototipo. Si no coinciden en la pantalla y el contrato no lo resolvió (§8), es una duda:
   ⏸ va al desarrollador con las dos citas.
4. Decidí: área y feature, ruta, tarjeta del panel, roles, qué mocks faltan o están viejos, componentes.
5. Escribí `tests-front.md` desde la plantilla: cada escenario → `E2E` / `—` (motivo) / `→` (cita). No quites
   ni reescribas escenarios. Completá "Para el autor-e2e".
6. Completá la tabla de pasos de `progreso-front.md`: quitá los que no aplican, ajustá los archivos previstos.
7. `Estado: plan`. ⏸ **Aprobación del plan**, en un solo mensaje:
   - qué encontraste (lo que ya existe y se reutiliza; mocks que están viejos respecto del contrato);
   - escenarios (cantidad y los no obvios) y dudas resueltas;
   - diseño: ruta, panel, roles, componentes y dónde va cada cosa;
   - la tabla de pasos y `tests-front.md` (conteo previsto de E2E);
   - riesgos y lo que no se va a hacer (y que no se toca el backend).

Con la aprobación: `Plan aprobado: sí (<fecha>)` y anotá la decisión. Desde ahí `frontend/e2e/` queda
reservado al autor-e2e (hook guardia, G13).

## C. Ejecución paso a paso

Para cada paso de la tabla, en orden:

1. `Estado: paso N en curso` y el paso en 🔄.
2. Hacé **solo** ese paso, tocando solo los archivos previstos. Si necesitás otro archivo, otra carpeta,
   una dependencia, un cambio de configuración o algo que el plan no dice, frená **antes**, proponé el ajuste
   del plan y esperá aprobación.
3. Corré la verificación del corte (`node scripts/verificar.mjs --front --rapido`, con `--e2e
   e2e/<area>/<feature>` cuando el paso lo dice) y corregí lo que falle dentro del mismo paso.
4. Paso en ✅, `Estado: esperando-aprobacion (paso N+1)` y una línea en la bitácora.
5. ⏸ **Corte de paso** con el formato fijo de `CLAUDE.md` y terminá el turno.
6. Con la aprobación, anotá la fecha en la columna "Aprobado" y seguí. Si el desarrollador pide cambios,
   hacelos dentro del mismo paso y volvé a cortar.

### Particularidades

- **Mocks (paso 1).** Siguen el contrato vigente, no la pantalla: status, `code`, `details` y forma de cada
  respuesta, con los helpers de `shared/mocks/` y `authorize` con `MODULE_ROLES` (`frontend-mocks.md`). Se
  registran en `app/mocks/handlers.ts` y no se exportan por el `index.ts`. Si un mock existente está viejo
  respecto del contrato y la HU lo usa, se pone al día acá.
- **Tests E2E (paso 2).** Delegá en **autor-e2e**, en primer plano:

  > HU-<nn> (Jira DTC-<xx>, CU-<nn>). Plan en `.claude/plans/HU-<nn>/` (`escenarios.md` y las filas E2E de
  > `tests-front.md`). Contrato vigente: `<ruta del contrato>`. Prototipo vigente: `<ruta del prototipo>`
  > (buscalo con Grep en modo `-o`, no lo leas entero). Archivo destino:
  > `frontend/e2e/<area>/<feature>/<feature>.e2e.spec.ts`. Etiqueta: `@sprint<n>`. Mocks de la feature:
  > `<archivos>`. Ruta nueva: `<ruta>` | ninguna. Seguí `.claude/rules/frontend-tests.md`. No leas pantallas
  > ni componentes y no corras nada.

  Corré `verificar.mjs --front --rapido --e2e e2e/<area>/<feature>`: los tests tienen que **fallar en rojo
  por la razón correcta** (la pantalla o la ruta todavía no existen), no por un error de sintaxis, un
  selector imposible o un dato que la semilla no tiene. En el corte mostrá los archivos, la cantidad de tests,
  por qué fallan, los escenarios sin test y lo que "Faltan en los mocks". No editás los tests: si algo está
  mal o contradice el contrato o el prototipo, volvé a delegar con la cita. Si faltan datos en los mocks,
  proponé el ajuste del paso 1.
- **API, componentes y pantalla (pasos 3 a 5).** Según `rules/frontend.md`: componentes de `shared/`,
  `http` (nunca `axios`), errores como `ApiError` decididos por `code`, roles con `canAccess()`, textos del
  prototipo. Al terminar el paso 5 los E2E de la feature tienen que estar en verde.
- **Un test que falla.** Decidí quién tiene razón citando el contrato o el prototipo: si es la pantalla,
  corregí la pantalla; si el test los contradice, volvé a delegar en el autor-e2e con la cita; si es ambiguo,
  ⏸ preguntale al desarrollador. Nunca debilitás un test para que pase. Actualizá los estados de
  `tests-front.md`.
- **Verificación completa (paso 6).** `node scripts/verificar.mjs --front`: lint, build y **todos** los E2E
  (los sprints cerrados siguen en verde). Es la **única** corrida de la suite completa de la HU (tarda ~5 min):
  en los demás cortes va la rápida con los E2E de la feature, y no se corren `tsc`, `eslint` ni `playwright`
  sueltos para repetir lo que `verificar.mjs` ya hizo (si algo falla, se lee su salida). Si se rompe un test de otra feature, es una novedad: se informa y se
  corrige dentro del paso si es por esta HU.
- **Documentación (paso 7).** Según `rules/docs.md`, actualizás los documentos **descriptivos** que la HU dejó
  viejos: `frontend-estructura.md` (estado de la feature, rutas, paneles), `frontend-shared.md` (un componente
  o helper nuevo), `frontend-mocks.md` (decisiones de los mocks), `pruebas-frontend.md` (conteo, sprint) y el
  README de la feature. Los **normativos** (`docs/dominio/`, `docs/decisiones/`, `docs/api-contract/`) no se
  editan: si encontrás una inconsistencia, se reporta en el corte y se propone el cambio. En el corte listá
  qué documento cambió y por qué, o "ninguno: la HU no cambió nada de lo que describen".
- **Revisión (paso 8).** Delegá en **revisor-front**, en primer plano, con `verificar.mjs --front` en verde (en
  una vuelta después de una corrección, con la verificación que pidió esa corrección):

  > HU-<nn>. Plan en `.claude/plans/HU-<nn>/`. Contrato vigente: `<ruta del contrato>`. Archivos tocados:
  > <salida de `git diff --name-only HEAD` + no versionados de frontend/ y docs/>. Escribí
  > `revision-front.md` según tu checklist y devolvé solo el veredicto.

  En el corte mostrá el veredicto y los ❌ con su evidencia. Si *requiere cambios*, proponé cada corrección
  como un paso nuevo agregado al plan (con aprobación). Al terminar la corrección:
  - verificación rápida con los E2E de la feature (`--front --rapido --e2e e2e/<area>/<feature>`);
  - la completa (paso 6) se repite **solo** si la corrección tocó algo fuera de la feature: `shared/`, `app/`,
    `domain/`, `styles/`, otra feature, `e2e/support/` o la configuración;
  - la documentación (paso 7), solo si la corrección cambió algo de lo que describe;
  - la revisión (paso 8), siempre.

  A la tercera vuelta, ⏸ el desarrollador decide.
- **Cierre (paso 9).** `tests-front.md` con estado final y conteo real; `Estado: cerrada`. Resumen final,
  **criterio por criterio** de la HU: cómo se cumple y con qué test; lo que falta en los mocks o queda para el
  backend; lo NO verificado (sale de `verificar.mjs --front`). No commiteás ni pusheás.
