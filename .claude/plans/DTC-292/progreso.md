# Progreso — DTC-292 Eliminar a las 24 h el documento de OC confirmado y sin usar (task técnica, backend)

Estado: esperando-usuario: cierre hecho sin la verificación completa; faltan las propuestas normativas y el commit de la documentación
Plan aprobado: sí (26/12/2026)
Rama: feature/DTC-292-delete-confirmed-unused-PO-document-after-24-hours
HU: no tiene. La especificación es la tarea de Jira DTC-292 (deriva de HU-23, DTC-10)
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md` (§3.15 y §3.16; D-89, D-109)

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - Con "Plan aprobado: sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Problema

El documento de una orden de compra (OC) se sube y se confirma **antes** de registrar la OC. Si la OC no se
registra (se cancela, se cierra la pantalla o se reemplaza el archivo), el documento queda para siempre en el
bucket definitivo y en la tabla `file`. El contrato (D-109) dice que se elimina a las 24 horas.
`PurgeUnconfirmedFiles` no lo alcanza: solo busca subidas sin confirmar.

## Criterios de aceptación (Jira)

1. Un documento de OC confirmado hace más de 24 h, que ninguna OC usa, se elimina del almacenamiento y de la base.
2. Uno usado por una OC no se toca.
3. Uno de menos de 24 h no se toca.
4. Si falla el borrado de uno, los demás siguen y se reintenta en la corrida siguiente.

## Diseño

- **Disparo en `quoting`** (cada hora): solo él sabe qué documentos usa una OC (`purchase_order`). Le pide a
  `files` la limpieza de los `PURCHASE_ORDER` confirmados antes del plazo y le pasa una función que responde
  cuáles están en uso. `files` no importa `quoting` (ADR-014).
- **La limpieza en `files`** (`PurgeUnusedFiles`): candidatos → los usados se dejan (y se libera el que hubiera
  quedado reservado) → reserva → vuelve a preguntar → borra objetos → borra el registro.
- **Carrera entre registrar la OC y la limpieza:** el registro de la OC bloquea el archivo dentro de su
  transacción (`HoldFile`). Si la limpieza lo reservó antes, responde `400` en `documentId` y no graba nada.
- **Una vez que se empieza a borrar contenido, la reserva no se deshace:** nadie puede usar un archivo
  incompleto y la corrida siguiente termina el borrado.
- **Plazo:** desde la confirmación (Jira), a las 24 h inclusive, como la limpieza de sin confirmar.
- Sin cambios de esquema, migraciones, contrato ni frontend.

## Pasos

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Base en `files`: claves a borrar en la entidad; buscar, reservar, bloquear y borrar confirmados en el repositorio | `stored-file.entity.ts` y su spec, `file.repository.ts`, `prisma-file.repository.ts`, `in-memory-file.repository.ts` | specs de la entidad, rápida | ✅ | 26/12/2026 |
| 2 | Casos de uso `PurgeUnusedFiles` y `HoldFile`, exportados | `purge-unused-files.use-case{,.spec}.ts`, `hold-file.use-case{,.spec}.ts`, `files.module.ts`, `file-storage.port.ts` (comentario) | specs unitarios, rápida | ✅ | 26/12/2026 |
| 3 | Tarea en `quoting`: plazo de 24 h, documentos en uso, caso de uso y *scheduler* | `purchase-order-document-policy.ts`, `purchase-order-documents.port.ts` y su adaptador, `purchase-order.repository.ts` y sus implementaciones, `purge-unused-purchase-order-documents.{use-case,scheduler}.ts`, `quoting-fakes.ts`, `quoting.module.ts`, specs | specs de política, caso de uso, *scheduler* y módulo | ✅ | 26/12/2026 |
| 4 | El registro de la OC bloquea el documento dentro de la transacción | `register-purchase-order.use-case.ts` y su spec | rápida | ✅ | 26/12/2026 |
| 5 | Integración: los cuatro criterios y la carrera. Los escribe el `autor-tests` (G10) | `test/modules/quoting/purge-unused-purchase-order-documents.int.spec.ts`, `file.factory.ts` | `make backend-test-int SUITE=purge-unused` | ✅ | 26/12/2026 |
| 6 | Documentación descriptiva | `docs/arquitectura/{backend,almacenamiento}.md` | relectura contra el código | ✅ | 26/12/2026 |
| 7 | Cierre | — | `node scripts/verificar.mjs` y revisión del diff | ✅ (ver Verificación) | 26/12/2026 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 26/12/2026 — «Apruebo el plan… Dejalo documentado en `.claude/plans/DTC-292`. Realizá pasos 1 y 2».
- 26/12/2026 — **Documentos que alguien descargó:** se conservan (es la recomendación incluida en el plan
  aprobado). La auditoría de descargas no se puede borrar (D-89) y su FK impide borrar el archivo. Solo pasa
  llamando a la API a mano: la pantalla ofrece la descarga recién con la OC registrada. Es una excepción al
  criterio 1.

## Verificación

- **Pasos 1 y 2 (26/12/2026):** `verificar.mjs --rapido` en verde, con el contenedor montando este worktree: los
  dos `tsc`, unitarios 2142/2142 y fronteras. Lint y formato, en verde en un contenedor temporal. Sin integración.
- **Pasos 3 a 5 (26/12/2026):** `verificar.mjs --rapido` en verde (unitarios 2150/2150), lint y formato en verde.
  `make backend-test-int SUITE="purge purchase-order"`: 5 suites, 83/83, con el bloqueo probado contra PostgreSQL.
  La integración completa queda para el paso 7.

- **Paso 7 (26/12/2026):** la integración completa se colgó. El desarrollador decidió no correr la verificación
  completa y probar solo las suites de `files` y `quoting`.
  - Antes del cuelgue, `verificar.mjs` había dado en verde los dos `tsc`, lint, formato y unitarios 2150/2150.
  - `make backend-test-int SUITE="modules/files modules/quoting --forceExit"`: 34 de 35 suites, 473/474. Venció
    a los 30 s el primer test de `quotations.int.spec.ts` (y su `afterAll`); sola, la suite pasa 15/15.
  - Sin correr: las otras suites de integración.
- **Revisión del diff:** sin correcciones. Queda un caso muy improbable: si alguien descarga por API un documento
  sin usar justo mientras se lo elimina, queda un registro oculto sin contenido.

## Novedades respecto del plan

- `FileRepository.releaseConfirmedFromPurge`: la limpieza libera los documentos usados que una corrida interrumpida
  hubiera dejado reservados. Cierra un caso que dejaba a una OC sin ver su documento.

## Pendientes fuera del código (se proponen, no se editan)

- Contrato §3.16 (líneas 6785-6787): precisar que las 24 h cuentan desde la confirmación. Propuesto el
  26/12/2026, sin respuesta todavía.
- ADR-025: sumar la tarea a la tabla de procesos automáticos.
- ADR-014: sumar la operación a la tabla de casos de uso de `files`.
