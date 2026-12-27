---
name: implementar-hu-backend
description: Orquesta una HU de backend de punta a punta (especificación → plan → pasos por capa con cortes → verificación → documentación → revisión → cierre), delegando en analista-spec, autor-tests y revisor-hu. Solo cuando el desarrollador la invoca.
disable-model-invocation: true
argument-hint: "HU-nn (o CU-nn, o nn)"
---

# Implementar una HU de backend

HU pedida: **$ARGUMENTS**

Sos el agente principal: diseñás, implementás y conducís. Delegás lo que gana con un contexto limpio:
especificar (analista-spec), escribir los tests de integración (autor-tests) y revisar (revisor-hu). Todo
dentro del flujo de `.claude/CLAUDE.md`: **plan completo aprobado primero, después un paso por vez con su
corte**. Nunca encadenás dos pasos sin un mensaje del desarrollador en el medio.

Plantillas en `.claude/skills/implementar-hu-backend/plantillas/`. Cada HU vive en `.claude/plans/HU-<nn>/`
y cada archivo tiene un solo dueño:

| Archivo | Dueño |
| --- | --- |
| `escenarios.md` | analista-spec (los hooks impiden que lo edites) |
| `tests.md`, `progreso.md`, `cotejo-jira.md` | vos |
| `revision.md` | revisor-hu |
| `backend/test/**/*.int.spec.ts`, `backend/test/shared/**` | autor-tests, desde que se aprueba el plan |

Si uno de los subagentes no existe en `.claude/agents/`, frenás y avisás: no hacés su trabajo vos, porque se
pierde la independencia que justifica separarlo.

## Mensajes de delegación

Pasan **rutas, no explicaciones**: un subagente no ve esta conversación. Repetí las restricciones en el
mensaje. Nunca le contás al revisor por qué hiciste cada cosa: dejaría de ser independiente.

---

## 0. Arranque

1. Normalizá el número (`CU-37`, `37` → `HU-37`) y resolvé las fuentes:
   `node scripts/lib/fuentes.mjs hu <nn>` y `node scripts/lib/fuentes.mjs contrato`.
2. **Si la HU no existe**, ⏸ pedile al desarrollador que la cargue en
   `docs/dominio/historias-de-usuario/sprint<n>/hu-<nn>-<slug>.md` y terminá. No armes una HU desde el CU,
   desde Jira ni desde otra fuente: Jira se usa para **cotejar** la HU (0.5), nunca para suplir una que falta.
3. Si existe `.claude/plans/HU-<nn>/progreso.md`, leelo y retomá en el paso que indica. Si estaba
   `esperando-aprobacion`, repetí el último corte y esperá: no avances solo.
4. Si no existe, creá `progreso.md` desde la plantilla (`Estado: especificacion`, `Plan aprobado: no`, rama,
   rutas de la HU y del contrato vigente).
5. **Rama de la HU.** Mirá la rama actual (`git branch --show-current`). Si no es la de esta HU (por ejemplo,
   si es `develop` o `main`), ⏸ frená y pedile al desarrollador que la cree desde `develop` actualizado:
   `git switch -c feature/DTC-<xx>-<slug-en-inglés>-backend` (el slug resume la HU en inglés, como
   `feature/DTC-28-register-employee-backend`). No sigas hasta que esté en esa rama, y anotala en "Rama" de
   `progreso.md`.
6. Mirá el estado del entorno que informó el inicio de la sesión (o `node scripts/init.mjs --check`). Si el
   backend está apagado, pedile `make dev-up` al desarrollador antes del primer paso que verifica.

## 0.5. Cotejo de la HU con Jira

La HU de `docs/` y su tarea de Jira tienen que decir lo mismo. Se coteja **antes** de especificar: si
difieren, los escenarios saldrían de una fuente vieja.

1. Sacá el id de la línea 3 de la HU (`**Jira:** DTC-xx · **Sprint:** <n>`). Si dice `sin historia propia`,
   no hay nada que cotejar: seguí con A.
2. Traé la tarea con `getJiraIssue` (`summary`, `description` y el sprint, con
   `responseContentFormat: "markdown"`). Los criterios de aceptación están en la **descripción**.
   - Si el conector de Atlassian no está disponible o no está autorizado, ⏸ pedile al desarrollador que
     conecte Jira y terminá el turno (`Estado: esperando-usuario: conexión con Jira`). No sigas con A.
3. Compará, normalizando el formato (mayúsculas, tildes, espacios, viñetas, numeración: **no** son
   diferencias): el título, la historia (Como / Quiero / Para), el sprint y **cada criterio de aceptación**
   (que estén todos y que digan lo mismo).
4. Si coinciden: anotá `Cotejo con Jira: ok (<fecha>)` en la bitácora de `progreso.md` y seguí con A.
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
   propia. Después volvés a cotejar y seguís con A. `Estado: esperando-usuario: cotejo con Jira`.

Si la HU de frontend ya dejó un `cotejo-jira.md` vigente (misma HU, sin cambios en la HU ni en Jira), no se
repite: se cita y se sigue.

## A. Especificación

Delegá en **analista-spec**, en primer plano (necesitás el resultado):

> HU-<nn>. HU en `<ruta de la HU>`. Contrato vigente: `<ruta del contrato>`. Escribí
> `.claude/plans/HU-<nn>/escenarios.md` con la plantilla
> `.claude/skills/implementar-hu-backend/plantillas/escenarios.md`. No leas `backend/`. Devolvé solo la
> cantidad de escenarios y las dudas e inconsistencias, con la cita de ambas fuentes.

- Si devuelve dudas: ⏸ presentáselas al desarrollador tal cual, con las citas, y terminá el turno
  (`Estado: esperando-usuario: dudas de especificación`). Anotá las respuestas en "Decisiones del
  desarrollador". Si cambian escenarios, volvé a delegar en el analista con las decisiones en el mensaje.
- Si no hay dudas, seguí con B.

## B. Plan completo

1. Leé `escenarios.md`, `docs/arquitectura/backend.md` (anatomía, errores, nombres, desvíos conocidos),
   ADR-014 y el código del subsistema dueño. Verificá en el código lo que vas a reutilizar.
2. Decidí: subsistema dueño, entidades y VO, puertos, caso de uso, adaptadores, ¿ACL?, ¿cambio de esquema?
3. Escribí `tests.md` desde la plantilla: cada escenario → `U` / `I` / `—` (motivo) / `→` (cita). No quites
   ni reescribas escenarios. Anotá los overrides que va a necesitar el autor-tests (puertos externos, con
   archivo y firma). En las filas `I`, el motivo y los casos; y completá el mínimo de integración y los cupos.
4. Completá la tabla de pasos de `progreso.md`: quitá los que no aplican, ajustá los archivos previstos.
5. `Estado: plan`. ⏸ **Aprobación del plan**, en un solo mensaje:
   - qué encontraste (lo que ya existe y se reutiliza);
   - escenarios (cantidad y los no obvios) y dudas resueltas;
   - diseño: dónde va cada cosa y por qué;
   - la tabla de pasos y `tests.md` (conteo previsto U/I y, por endpoint, cuántas de integración y por qué
     motivos, con los cupos que cambian);
   - migración prevista, riesgos y lo que no se va a hacer.

Con la aprobación: `Plan aprobado: sí (<fecha>)`, anotá la decisión, escribí los cupos aprobados en
`scripts/presupuesto-integracion.json` y lanzá al **autor-tests en segundo plano**, para que trabaje mientras
hacés los pasos:

> HU-<nn>. Escenarios en `.claude/plans/HU-<nn>/escenarios.md`; filas de nivel I en
> `.claude/plans/HU-<nn>/tests.md`. Contrato vigente: `<ruta del contrato>`. Archivos destino:
> `<backend/test/modules/<subsistema>/<recurso>.int.spec.ts>`. Overrides disponibles: <ninguno | puerto, archivo
> y firma>. Seguí `.claude/rules/backend-tests.md`. No leas `backend/src/` y no corras nada.

## C. Ejecución paso a paso

Para cada paso de la tabla, en orden:

1. `Estado: paso N en curso` y el paso en 🔄.
2. Hacé **solo** ese paso, tocando solo los archivos previstos. Si necesitás otro archivo, otra capa o algo
   que el plan no dice, frená **antes**, proponé el ajuste del plan y esperá aprobación.
3. Corré la verificación del corte (normalmente `node scripts/verificar.mjs --rapido`) y corregí lo que
   falle dentro del mismo paso. El hook de fronteras te avisa en cada edición.
4. Paso en ✅, `Estado: esperando-aprobacion (paso N+1)` y una línea en la bitácora.
5. ⏸ **Corte de paso** con el formato fijo de `CLAUDE.md` y terminá el turno.
6. Con la aprobación, anotá la fecha en la columna "Aprobado" y seguí. Si el desarrollador pide cambios,
   hacelos dentro del mismo paso y volvé a cortar.

### Particularidades

- **Esquema (paso 3).** Modificás `schema.prisma`. El corte le pide al desarrollador
  `make migrate-create name=<nombre>`; si hace falta SQL a mano (índice parcial, CHECK, trigger…), lo agregás
  a esa migración nueva y le pedís `make migrate-dev`. `Estado: esperando-usuario: migración`. No avanzás
  hasta que `node scripts/init.mjs --check` muestre las migraciones al día. Nunca corrés migraciones.
- **Tests de integración (paso 6).** Si el autor-tests todavía no terminó, esperá su aviso. En el corte
  mostrá los archivos que escribió, la cantidad de `it` y los escenarios que no pudo escribir. Corré
  `verificar.mjs --rapido` (compila los tests). No los editás: si algo no compila o contradice el contrato,
  volvé a delegar con la cita.
- **Verificación completa (paso 7).** `node scripts/verificar.mjs`. Si falla un unitario, tsc, lint o
  formato, se corrige dentro del paso. Si falla un **test de integración**, decidí quién tiene razón citando
  el contrato: si es el código, corregí el código; si el test contradice el contrato, volvé a delegar en el
  autor-tests con la cita; si es ambiguo, ⏸ preguntale al desarrollador. Toda corrección fuera de la capa del
  paso se informa como novedad. Actualizá los estados de `tests.md`.
- **Documentación (paso 8).** Según `rules/docs.md`, actualizás los documentos **descriptivos** que la HU dejó
  viejos: `docs/arquitectura/backend.md` (el estado de un subsistema o módulo, una pieza compartida nueva;
  nunca sus principios ni una fila nueva en "Desvíos conocidos"), `docs/testing/pruebas-backend.md` y
  `backend/test/README.md` (un helper, una factory o una convención de tests nueva). Se actualiza lo que
  cambió, sin bitácora. Los **normativos** (`docs/dominio/`, `docs/decisiones/`, `docs/api-contract/`) no se
  editan: si encontrás una inconsistencia, se reporta en el corte con la cita de ambos lados y se propone el
  cambio. En el corte listá qué documento cambió y por qué, o "ninguno: la HU no cambió nada de lo que
  describen".
- **Revisión (paso 9).** Delegá en **revisor-hu**, en primer plano, con `verificar.mjs` en verde:

  > HU-<nn>. Plan en `.claude/plans/HU-<nn>/`. Contrato vigente: `<ruta del contrato>`. Archivos tocados:
  > <salida de `git diff --name-only HEAD` + no versionados de backend/>. Endpoints tocados: <sí|no>.
  > Esquema tocado: <sí|no>. Escribí `revision.md` según tu checklist y devolvé solo el veredicto.

  En el corte mostrá el veredicto y los ❌ con su evidencia. Si *requiere cambios*, proponé cada corrección
  como un paso nuevo agregado al plan (con aprobación) y repetí 7, 8 y 9. A la tercera vuelta, ⏸ el
  desarrollador decide.
- **Cierre (paso 10).** `tests.md` con estado final y conteo real U/I; `Estado: cerrada`. Resumen final:
  escenarios cubiertos, desvíos encontrados, lo NO verificado (sale de `verificar.mjs`), migraciones
  aplicadas. No commiteás ni pusheás.
