# Revisión — HU-54 Cambiar contraseña

Escrito por: revisor-hu · 2026-12-08 (segunda vuelta, después de R1 y R2)
Archivos revisados: `identity/core/application/use-cases/change-password.use-case(.spec).ts`,
`identity/core/domain/errors/{invalid-current-password,password-policy-violation,password-reused}.error.ts`,
`identity/core/domain/ports/{session,user-auth}.repository.ts`, `identity/core/domain/value-objects/new-password.vo(.spec).ts`,
`identity/infrastructure/http/controllers/change-password.controller.ts`, `identity/infrastructure/http/dto/change-password.request.dto(.spec).ts`,
`identity/infrastructure/http/filters/change-password-exception.filter.ts`, `identity/infrastructure/identity.module.ts`,
`identity/infrastructure/persistence/{in-memory,prisma}/*-{session,user-auth}.repository.ts`,
`backend/test/modules/identity/{change-password,authorization}.int.spec.ts`

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | `fronteras.mjs --archivos` (18 archivos): "sin violaciones nuevas". Escrituras solo a `app_user`, `user_session` y `refresh_token`, tablas de `identity` (`014-subsistemas.md:52`); ningún acceso a otro subsistema |
| 2 | `rules/backend.md` (agregado, transiciones, `create`/`reconstruct`, errores, DTO, controller) | ✅ | R1 corregido: `password-policy-violation.error.ts:9` lleva `readonly code = 'VALIDATION_ERROR'` y el filtro usa `code: exception.code` (`change-password-exception.filter.ts:28`), igual que los otros dos errores (`invalid-current-password.error.ts:8`, `password-reused.error.ts:5`). Filtro tipado, no `@Catch()` genérico (`:16`). Política en el VO (`new-password.vo.ts`), caso de uso solo orquesta (`change-password.use-case.ts:41-63`), reloj por `ClockPort` (`:52`), hash calculado antes de abrir la transacción (`:51`, `:54-62`), DTO solo sintáctico, controller delgado, nombres de archivo de la tabla |
| 3 | Contrato: status, `code`, `details`, forma, orden de los chequeos, rechazo sin escritura | ✅ | Orden de `API_CONTRACT_SPRINT_3.md:756-760`: guard 401 → pipe → política (`change-password.use-case.ts:42`) → actual incorrecta (`:48`) → reutilizada (`:49`). Escrituras solo después de todos los chequeos (`:54-62`). Sobre de error completo (`change-password-exception.filter.ts:25-33`); `204` sin cuerpo. Sin `403`/`404` en el contrato para este endpoint |
| 4 | Máquina de estados: transiciones ilegales rechazadas por la entidad | ➖ | `06-maquinas-de-estado.md` no declara estados para esta HU (`escenarios.md:17`) |
| 5 | Tests (`rules/backend-tests.md`): falsos positivos, redundancia, límites, 70/30 | ✅ | R2 corregido: el test repetido "tal cual con espacios" ya no está en el spec del caso de uso; la regla queda una vez en el VO (`new-password.vo.spec.ts:23-25`) y su efecto de punta a punta en integración (`change-password.int.spec.ts:120`). El `it` de `change-password.use-case.spec.ts:71-75` es el escenario 13 (actual de solo espacios → `InvalidCurrentPassword`), comportamiento del caso de uso, no del VO. 5a resuelto con decisión registrada (`progreso.md:53`); el cambio de `authorization.int.spec.ts:113-122` solo serializa los pedidos y no cambia lo que se afirma. Integración: 5 `describe` (1 raíz + 4), máximo 4 `it` por `describe`, sin etiquetas de CU; forma exacta y base sin cambios después de los errores. Conteo real: U 30 (VO 8, caso de uso 12, DTO 10) · I 19 → 61/39 |
| 6 | Cada escenario de `escenarios.md` está en `tests.md`, ninguno borrado ni reescrito | ✅ | Los 33 escenarios en `tests.md:19-51` (7 sin test con motivo; 26 citado). Cita comprobada: 26 → 5, `change-password.int.spec.ts:197` afirma `400 INVALID_CURRENT_PASSWORD`. Muestra: 13 en `change-password.use-case.spec.ts:71-75`; 32 en `new-password.vo.spec.ts:51-58`; 6 en `change-password.int.spec.ts:211` |
| 7 | Ningún desvío nuevo ni entrada nueva en la línea base | ✅ | `git diff HEAD -- .claude/hooks/desvios-conocidos.json` vacío; sin filas nuevas en "Desvíos conocidos" de `docs/arquitectura/backend.md` |
| 8 | Esquema: migración nueva, sin editar las versionadas | ➖ | `git diff HEAD -- backend/prisma/` vacío y nada sin seguimiento ahí |
| 9 | Documentación descriptiva al día (`rules/docs.md`); la normativa sin editar | ➖ | `git diff HEAD -- docs/` vacío; la HU no cambia nada de lo que describen `backend.md`, `pruebas-backend.md` ni `backend/test/README.md` (`progreso.md:29`) |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

Observaciones (no bloquean):

- `NewPassword` sigue sin `equals` (`new-password.vo.ts`); `rules/backend.md` lo pide en los objetos de valor, aunque acá no se usa.
- Con `currentPassword` vacía y `newPassword` fuera de política, el pipe corta antes del dominio y `details` trae solo el campo vacío; ningún escenario lo exige.

**Veredicto:** lista para cerrar
