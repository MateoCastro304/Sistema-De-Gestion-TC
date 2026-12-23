# Progreso — HU-17 Registrar Ítem a partir de Cotización Anterior

Estado: cerrada
Plan aprobado: sí (2026-12-22)
Rama: feature/DTC-5-register-item-from-previous-quotation-backend
HU: `docs/dominio/historias-de-usuario/sprint4/hu-17-registrar-item-a-partir-de-cotizacion-anterior.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_4.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio: `active` del material (technical-catalog) y regla de material dado de baja en el ítem + specs | `technical-catalog/core/domain/entities/material.entity.ts` (+spec), `quoting/core/domain/entities/quote-item.entity.ts` (+spec) | `verificar.mjs --rapido` | ✅ | |
| 2 | Puertos y caso de uso: `MaterialRef.active`, fake en memoria, specs de registrar y consultar | `quoting/core/domain/ports/catalog-directory.port.ts`, `quoting/infrastructure/persistence/in-memory/quoting-fakes.ts`, `quoting/core/application/use-cases/*.spec.ts` | `verificar.mjs --rapido` | ✅ | |
| 3 | Persistencia y ACL: leer `isActive` del material y pasarlo por el adaptador | `technical-catalog/infrastructure/persistence/prisma/**` (mapper), `quoting/infrastructure/acl/catalog-directory.adapter.ts` | `verificar.mjs --rapido` | ✅ | |
| 4 | HTTP: `active` en `material` y en todos los `supplier` del recurso (versión EC) | `quoting/infrastructure/http/mappers/quotation.response.ts` | `verificar.mjs --rapido` | ✅ | |
| 5 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/modules/quoting/quote-item-as-base.int.spec.ts` | `verificar.mjs --rapido` | ✅ | |
| 6 | Verificación completa | — | `verificar.mjs` | ✅ | |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` si aplica | relectura contra el código | ✅ | |
| 8 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ | |
| 9 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-17/**` | — | ✅ | |

Sin cambio de esquema: no hay paso de migración (`Material.isActive` ya existe). Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-22 — Opción B para la modificación de un ítem (O4 de la revisión): el material se valida (rechazo `400` si está dado de baja) solo cuando el cambio trae un `materialId` distinto del actual. Conservar el mismo material dado de baja y modificar otro campo se permite; si el cambio no incluye el material, no se valida. Es el comportamiento aprobado en la planificación; el alta rechaza siempre un material dado de baja.
- 2026-12-23 — Aprobado el cierre administrativo de HU-17 (no autoriza merge ni integración) y un relevamiento de integración de solo lectura.

- 2026-12-22 — Plan aprobado con las condiciones de Pendientes.

- 2026-12-22 — Resoluciones de las 6 dudas (pegadas por el desarrollador):
  1. Material dado de baja en el POST: `400 VALIDATION_ERROR` con el error en `details` sobre `materialId`; no `404 MATERIAL_NOT_FOUND`. Mensaje específico: PENDIENTE DE DEFINICIÓN CONTRACTUAL.
  2. Proveedor dado de baja: `400 VALIDATION_ERROR`, distinguido del proveedor de tipo incorrecto; campo (p. ej. `spareParts[0].supplierId`) y mensaje específico que no confunda ambos errores. Texto del mensaje: PENDIENTE DE DEFINICIÓN CONTRACTUAL.
  3. `outsourcedProcesses[].supplier` también devuelve `active`.
  4. CU-17 sin ficha propia: se mantienen los 36 escenarios; no se inventan secuencias; los del cliente son comportamiento de interfaz, no endpoints nuevos.
  5. Fábrica/estado: se mantiene el contrato; HU-16 filtra las bases ofrecidas (emitidas, misma fábrica); `GET /quotations/{quotationId}` no suma restricciones no documentadas.
  6. El POST valida con las reglas normales de creación de ítems; no verifica procedencia ni coincidencia con la base ni crea vínculos.
  Restricción: no modificar contrato, ADR ni documentación normativa sin presentar antes los cambios y pedir aprobación.
- 2026-12-22 — "sigamos sin el cotejo": se sigue sin cotejar la HU con Jira (DTC-5 inaccesible desde el conector).

## Pendientes

- Condiciones del desarrollador (2026-12-22): (1) technical-catalog: solo exponer el `isActive` existente por entity y mapper, sin reglas ni esquema; (2) `material.materialId` es provisorio, no definición contractual; no tocar el contrato sin mostrar antes el diff; (3) proveedor inactivo y de tipo incorrecto diferenciados, cada uno con su test; (4) nada de HU-14.2; (5) NO ejecutar `make dev-up` ni operaciones de entorno sin autorización explícita (avisar antes); cada corte muestra archivos, diff completo, verificaciones y estado de Git; sin commits ni pushes.

- Definición contractual pendiente (puntos 1 y 2): `field` y `message` del 400 por material dado de baja y por proveedor dado de baja. Proponer el cambio al contrato, sin editarlo.
- Cotejo con Jira (DTC-5): NO VERIFICADO por decisión del desarrollador (el conector solo ve vittoclub.atlassian.net, sin proyecto DTC). Reportarlo en el resumen final.

## Bitácora

- 2026-12-22 — Arranque: HU y contrato resueltos, rama correcta. Cotejo con Jira bloqueado por conexión.
- 2026-12-22 — analista-spec: 36 escenarios y 6 dudas; se presentan al desarrollador.
- 2026-12-22 — Paso 1 escrito (Material.active + spec); sin verificar: Docker apagado. La regla de material inactivo en QuoteItem pasa al paso 2 (depende de MaterialRef.active del puerto).
- 2026-12-22 — autor-tests terminó: quote-item-as-base.int.spec.ts (12 it), helpers deactivateMaterial/deactivateSupplier en test/shared/factories; completó el esc. 9. Sin confirmar: citas de los esc. 26 y 27 (quotation-guards.int.spec.ts). Dudas: POST con painting null; contrato L5451-5452 sin active en tercerizados (alinear al proponer el diff del contrato).
- 2026-12-22 — Paso 1 verificado (--rapido en verde: tsc código y tests, 1589 unitarios, fronteras). Espera aprobación del paso 2.
- 2026-12-22 — Paso 2 hecho y verificado (--rapido verde, 1592 unitarios). Specs de registrar/consultar no se agregaron: la regla es de la entidad (backend-tests.md, sin redundancia). Espera aprobación del paso 3.
- 2026-12-22 — Paso 3 hecho y verificado (--rapido verde, 1592 unitarios): mapper Prisma y repo en memoria de Material propagan active. Documentado en tests.md que la regla de material inactivo se verifica en la entidad. Espera aprobación del paso 4.
- 2026-12-22 — Paso 4 hecho y verificado (--rapido verde): active en material y en todos los supplier del recurso EC. Riesgo: tests de integración existentes con forma exacta del recurso (get-quotation-detail, register-quote-item) pueden necesitar active; se ve en el paso 5/6. Espera aprobación del paso 5.
- 2026-12-22 — Paso 5: correcciones de cobertura aplicadas por el autor-tests (401 del POST de ítems, sin ITEM_KEYS por components/HU-14.2, proveedor de baja y de tipo incorrecto en it separados, painting omitido aclarado) y tests.md actualizado. --rapido verde (compila). Espera aprobación del paso 6.
- 2026-12-22 — Paso 5 cerrado y paso 6 hecho: verificar.mjs completo en verde (tsc, lint, format, 1592 unitarios, 769 integración, fronteras). Un fallo de format:check en el import de quote-item-as-base.int.spec.ts lo corrigió el autor-tests. tests.md con estados y conteo reales. Espera aprobación del paso 7.
- 2026-12-22 — Paso 7: backend/test/README.md actualizado (deactivateMaterial/deactivateSupplier); docs/testing/pruebas-backend.md sin cambios (nada quedó viejo); propuesta de backend.md (2 líneas) pendiente de aprobación, sin aplicar. Propuesta en $TEMP/backend.md.propuesto.
- 2026-12-22 — Paso 7 cerrado: backend.md (2 líneas, aprobado con ajuste de redacción) y backend/test/README.md; pruebas-backend.md sin cambios. Espera aprobación del paso 8.
- 2026-12-22 — Paso 8: revisor-hu: requiere cambios (punto 6, citas de tests.md: H1 a H4) y observaciones O1 a O4; ver revision.md. Sin correcciones aplicadas: se presentan al desarrollador.
- 2026-12-22 — Paso 8.1 (aprobado con opción B para O4): modify() valida el material solo si cambia a otro materialId; 3 unitarios nuevos, O1 sin fijar el mensaje; tests.md con citas H1 a H4 corregidas; --rapido verde (1594 unitarios). Pendiente: diff de backend.md (propuesta en $TEMP/backend.md.propuesto2), luego repetir verificación completa (6), docs (7) y revisión (8), vuelta 2 de 3.
- 2026-12-22 — Vuelta 2, paso 6: 1.ª corrida completa con 10 fallos de integración (759/769; visible get-employee.int.spec.ts:19, identity); 2.ª corrida idéntica en verde (tsc, lint, format, 1594 unitarios, 769 integración, fronteras). Causa del fallo de la 1.ª sin determinar (detalle no capturado). backend.md aplicado (aprobado). Pendiente decisión: seguir con paso 7 y revisión (vuelta 2) o investigar.
- 2026-12-22 — Vuelta 2, paso 6: hubo un fallo intermitente de integración en la primera corrida (10 de 769 fallaron, visible get-employee.int.spec.ts:19; detalle no capturado), no reproducido en las dos corridas siguientes (769/769 cada una, con tsc, lint, format, 1594 unitarios y fronteras en verde). Sin causa demostrada. Salidas en $TEMP/verificar-vuelta2.txt y verificar-vuelta2-control.txt. Siguiente: paso 7 y revisión independiente (vuelta 2).
- 2026-12-23 — Vuelta 2: paso 7 sin diferencias entre docs descriptivas y código; revisor-hu (vuelta 2): lista para cerrar, sin hallazgos bloqueantes (O1, O2 bajas; inconsistencias del contrato I1 a I5 informadas, sin editar). Espera aprobación del paso 9 (cierre).
- 2026-12-23 — Cierre (paso 9): O1 resuelto (el unitario comprueba que el cambio queda aplicado); verificar.mjs completo en verde (tsc, lint, format, 1594 unitarios, 769 integración, fronteras). Cotejo con Jira: NO VERIFICADO (conector sin acceso al proyecto DTC; decisión del desarrollador). Fallo intermitente de integración en la primera corrida de la vuelta 2 (10 de 769, visible identity/get-employee.int.spec.ts:19), no reproducido en las tres corridas siguientes; causa NO determinada. Sin cambios de esquema ni migraciones. Inconsistencias del contrato I1 a I5 informadas, sin editar. Pendientes por HU-14.2: escenarios 4, 5, 35 y 36. No se commiteó ni se hizo push (los commits los hace el desarrollador).
