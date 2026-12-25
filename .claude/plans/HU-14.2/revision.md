# Revisión — HU-14.2 Registrar Componentes de Conjunto

Escrito por: revisor-hu · 2026-12-25 · segunda vuelta
Archivos revisados: en la primera vuelta, los de `git diff --name-only 853c7c0 -- backend docs`. En esta, los cambios sin commitear de `backend`, `docs` y `.claude/plans/HU-14.2`, y los puntos 2, 3, 5, 6 y 9.

Rutas abreviadas: `Q/` = `backend/src/subsystems/quoting/`, `T/` = `backend/test/modules/quoting/`, `C4` = `docs/api-contract/API_CONTRACT_SPRINT_4.md`.

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | Primera vuelta: `fronteras.mjs --todo` sin violaciones nuevas. En esta no lo pude correr (la consola arranca en `backend/` y el hook no admite la ruta relativa); los cambios solo suman un import, de `shared/domain/errors/` |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | `AssemblyWithoutComponents` e `ItemWithoutCost` extienden `BusinessRuleError` (`Q/core/domain/errors/assembly-without-components.error.ts:4`, `item-without-cost.error.ts:4`) |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ❌ | 3.3, abajo. Resueltos el orden de las piezas (3.1) y `material: null` (3.2) |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ✅ | El ítem no tiene estados. Fuera de `DRAFT` rechaza la cotización (`assertDraft`, `removeItem`) |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ❌ | 5.1, abajo. Límites cumplidos, también en `T/quotation-guards.int.spec.ts` (3 `describe`, hasta 3 `it`). Conteo de lo agregado, a mano y con cada fila de `it.each` como un caso: unos 110 U y 26 I (81/19) |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | 52 y 67 a 69: citas corregidas y casos de `PATCH` y `DELETE` de ítems agregados (`T/quotation-guards.int.spec.ts:29-36`). 17, 37 y 71: tests agregados en los specs de la entidad, del alta y de la modificación. `escenarios.md` sin cambios |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `desvios-conocidos.json` y la tabla de desvíos de `backend.md`, sin cambios |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | `backend/prisma` sin cambios |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ✅ | `docs/arquitectura/backend.md:389` ya describe cómo el filtro usa `details`. Normativa sin cambios |

## Detalle de los ❌

**3.3 El 400 de un archivo sale antes que el 409 de otro.** Es el mismo problema que 3.1, en los archivos; **no lo informé en la primera vuelta**. `ItemPartsAndFiles.attach` vincula ítem por ítem y corta en el primer error (`Q/core/application/item-parts-and-files.ts`, `attach`). Un archivo de otra solicitud lanza `FileNotInRequest`, `400 VALIDATION_ERROR` (`backend/src/subsystems/files/core/domain/entities/stored-file.entity.ts:223-225`). Si un componente trae ese archivo y otro posterior trae uno de una pieza ajena, responde `400` en lugar de `409 FILE_BELONGS_TO_OTHER_PART`. Leído en el código, no ejecutado.

Regla: Dec. 2 (`progreso.md`: `409` de pieza, borrador y archivos → `400` que necesita la base) y escenario 79. Se puede diferir como el rechazo de las piezas. Dentro de un mismo ítem pasa igual, porque `LinkFilesToPart` revisa los archivos en orden (`link-files-to-part.use-case.ts:32`); eso es anterior a la HU y está en `files`.

**5.1 El desvío de los campos de adjudicación está nombrado, pero las pruebas quedan en verde.** `backend/test/shared/contract/quote-item.ts:1-9` ahora dice que faltan `awarded`, `agreedUnitPrice`, `agreedTotalPrice` y `workOrder` (`C4:5419`). Pero `backend/test/README.md:101-103` pide que, donde el backend se desvía del contrato, la prueba quede **en rojo a propósito**, y `rules/backend-tests.md:37-38` remite ahí. Las listas exactas siguen fijando la forma sin esos campos. **En la primera vuelta escribí que alcanzaba con nombrarlo: estaba mal**, no había contrastado el README. `progreso.md` ya lo deja abierto. **Decide el desarrollador:**

- devolver los cuatro campos en `null` desde ahora y sumarlos a las listas;
- dejar la prueba en rojo hasta HU-23;
- aceptar por escrito la excepción hasta HU-23, en "Decisiones del desarrollador" de `progreso.md`.

## Observaciones (no cuentan como ❌)

- **Comentario fuera de lugar.** `assertKeepsRequiredMaterial` quedó entre `filesAfter` y su JSDoc (`Q/core/domain/entities/quote-item.entity.ts:305-324`): el comentario de `filesAfter` encabeza el método equivocado.
- **Datos faltantes de una pieza nueva.** Sin nombre, plano o variante, el `VALIDATION_ERROR` lo da el dominio (`part.entity.ts:202-233`) y ahora también queda después de los `409`. Con el orden de `rules/backend.md:90` es contenido, porque no lo revisa el pipe; si se lo considera "de forma", tendría que ir primero.
- **Lint y formato** no se corrieron sobre estos cambios: `--rapido` no los incluye y la verificación completa se omitió por decisión del desarrollador. La CI los corre.
- **Tipo de ítem con condicionales** en `quote-item.entity.ts`, en lugar del polimorfismo de `rules/backend.md:68`: responde a la decisión del desarrollador de usar solo `QuoteItem`.
- **Orden de los componentes.** Es el de creación: un `PATCH` que los reordena no cambia `position`. El contrato no lo define.
- **Archivo compartido al quitar un componente.** Si el `PATCH` quita el componente dueño de la pieza y reenvía el archivo en otro componente, responde `409`, aunque esa pieza se vaya a eliminar. Es literal con DOC-54, pero conviene confirmarlo.

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

**Veredicto:** requiere cambios: 2 puntos (3, 5)
