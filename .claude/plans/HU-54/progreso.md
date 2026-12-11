# Progreso — HU-54 Cambiar contraseña

Estado: cerrada
Plan aprobado: sí (2026-12-08)
Rama: feature/DTC-214-change-password-backend
HU: `docs/dominio/historias-de-usuario/sprint3/hu-54-cambiar-contrasena.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Plan por capa. Se quitan los pasos que no aplican; nunca se juntan dos en uno.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio: VO `NewPassword`, errores `PasswordPolicyViolation`, `InvalidCurrentPassword`, `PasswordReused` + specs | `identity/core/domain/value-objects/new-password.vo(.spec).ts`, `identity/core/domain/errors/*.error.ts` | `verificar.mjs --rapido` | ✅ | |
| 2 | Puertos y caso de uso `ChangePassword` + spec (fakes en memoria) | `core/domain/ports/user.repository.ts`, `core/domain/ports/session.repository.ts`, `core/application/use-cases/change-password.use-case(.spec).ts`, `persistence/in-memory/in-memory-user.repository.ts`, `persistence/in-memory/in-memory-session.repository.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 3 | Persistencia: `changePasswordHash` y `endOthers` en Prisma | `persistence/prisma/prisma-user.repository.ts`, `persistence/prisma/prisma-session.repository.ts` | `verificar.mjs --rapido` | ✅ (hecho dentro del paso 2) | 2026-12-08 |
| 4 | HTTP y módulo: DTO + spec, controller, filtro de errores, wiring | `infrastructure/http/dto/change-password.request.dto(.spec).ts`, `infrastructure/http/controllers/change-password.controller.ts`, `infrastructure/http/filters/change-password-exception.filter.ts`, `infrastructure/identity.module.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 5 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/modules/identity/change-password.int.spec.ts` | `verificar.mjs --rapido` (compilan) | ✅ | 2026-12-08 |
| 6 | Verificación completa | — | `verificar.mjs` | ✅ (con 1 fallo previo en `authorization`) | 2026-12-08 |
| 7 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` (solo si cambiaron) | relectura contra el código | ✅ (ningún documento cambió) | 2026-12-08 |
| 8 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ✅ (requiere cambios: puntos 2 y 5) | 2026-12-08 |
| 9 | Corrección R1 (revisión, punto 2): `PasswordPolicyViolation` lleva `code = 'VALIDATION_ERROR'` y el filtro usa `exception.code` | `identity/core/domain/errors/password-policy-violation.error.ts`, `identity/infrastructure/http/filters/change-password-exception.filter.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 10 | Corrección R2 (revisión, punto 5b): quitar el test repetido de espacios en el spec del caso de uso | `identity/core/application/use-cases/change-password.use-case.spec.ts` | `verificar.mjs --rapido` | ✅ | 2026-12-08 |
| 11 | Verificación completa (repite el 6) | — | `verificar.mjs` | ✅ | 2026-12-08 |
| 12 | Revisión independiente (repite el 8) | `revision.md` | veredicto del revisor-hu | ✅ (lista para cerrar) | 2026-12-08 |
| 13 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-54/**` | — | ✅ | 2026-12-08 |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- 2026-12-08 — 1: "Basate en el contrato" (72 = lo que diga el contrato, `:748`/`:815`).
- 2026-12-08 — 2: "Cuando falta la longitud se pone que falta minimo 8 caracteres y listo".
- 2026-12-08 — 3: "Hace lo que dice el contrato" (sufijo "Falta: …").
- 2026-12-08 — 4: "Hace lo que dice el contrato" (D-55: se cierran las demás sesiones).
- 2026-12-08 — 5: "Una cadena de solo espacios cuenta como vacia" (currentPassword). — REEMPLAZADA por la decisión 10.
- 2026-12-08 — 8: "si se da de baja un usuario se deben dar de baja todas las [sesiones]".
- 2026-12-08 — 6: no se ordena `details` (sin algoritmo ni costo extra); queda en el orden natural de validación. El front accede por índice.
- 2026-12-08 — 7: "tratalos asi a los que faltan o los tipos incorrectos" (campo ausente o no string = vacío → 400 VALIDATION_ERROR con el mensaje "Ingresá…"). Campo de más: lo resuelve el ValidationPipe global (`forbidNonWhitelisted`, `app.setup.ts:33-34`) → 400 VALIDATION_ERROR.
- 2026-12-08 — 8 (confirmado): "Exacto" — sin escenario especial; la baja de usuario cierra sus sesiones (otra HU) y acá rige el 401 normal.
- 2026-12-08 — espacios: "A" — contrato como está (contraseñas "tal cual", se permiten espacios); `currentPassword` y `newPassword` de solo espacios cuentan como vacías. La regla "sin espacios" en toda la API queda como propuesta aparte (no se edita el contrato). Validación visual de espacios en el front: otra HU.
- 2026-12-08 — 10 (reemplaza 5 y la parte de "solo espacios = vacía" de espacios-A): "si me llega todo con espacios en cualquiera de los campos seria decirle que reglas le faltan [...] no deberia contabilizar como vacia". Solo `""` (o ausente / no string) está vacío. `newPassword` de solo espacios → política ("Falta: …" según largo y número). `currentPassword` de solo espacios → no vacía, se compara tal cual → `400 INVALID_CURRENT_PASSWORD`.

- 2026-12-08 — "dale arreglalo y apruebo el paso 8": el desarrollador autorizó arreglar `authorization.int.spec.ts` (pedidos en serie en vez de `Promise.all`, por `read ECONNRESET`) dentro de esta HU. Lo escribió el autor-tests (hook G10). Con ese cambio la verificación completa quedó en verde y con marca (437/437). Resuelve el punto 5a de la revisión.

## Pendientes

- (ninguno)

## Bitácora

- <fecha> — <qué se hizo en el corte y qué se aprobó>
- 2026-12-08 — plan aprobado ("OK"); autor-tests lanzado en segundo plano; arranca el paso 1.
- 2026-12-08 — paso 1 hecho: VO `NewPassword`, 3 errores y spec; `--rapido` en verde (tsc, 803 unitarios, fronteras). Esperando aprobación del paso 2. El autor-tests ya escribió `change-password.int.spec.ts` (14 `it`).
- 2026-12-08 — paso 2 aprobado, pero al leer el código aparece un ajuste de plan: la escritura del hash. Se frena antes de tocar nada.
- 2026-12-08 — paso 2 aprobado. Ajustes aprobados: la escritura del hash va en `UserAuthRepository` (opción A) y la persistencia Prisma (paso 3) se hizo dentro del paso 2 para que compile. `--rapido` en verde: 816/816 unitarios. Esperando aprobación del paso 4.
- 2026-12-08 — paso 4 (HTTP y módulo) hecho: DTO + spec, controller, filtro, wiring. `--rapido` en verde: 826/826 unitarios. Esperando aprobación del paso 5.
- 2026-12-08 — paso 5 hecho: `change-password.int.spec.ts` (14 `it`, uno con `it.each` de 6 roles) compila; `--rapido` en verde. Aún no corrió contra la base. Esperando aprobación del paso 6.
- 2026-12-08 — paso 6: completa con 826/826 unitarios y 436/437 de integración. Falla `authorization.int.spec.ts` › "401 UNAUTHENTICATED on every registered route" con `read ECONNRESET`, dos veces seguidas y también sola. Con `ChangePasswordController` quitado del módulo falla igual. Todos los tests de `change-password.int.spec.ts` pasan.
- 2026-12-08 — el desarrollador corrió la integración sobre `develop` (con mis cambios tracked en `stash@{0}`): `authorization.int.spec.ts` falla igual con `read ECONNRESET` → problema previo, no de la HU. Los 18 fallos de `change-password.int.spec.ts` ahí son 404 esperables (la ruta no existe en develop). Falta volver a la rama y hacer `git stash pop`.
- 2026-12-08 — paso 6 hecho: tsc, lint, formato, 826/826 unitarios y 436/437 de integración. El único fallo, `authorization.int.spec.ts` (`read ECONNRESET`), es previo: falla igual en `develop`. No quedó marca de verificación completa. Esperando aprobación del paso 7.
- 2026-12-08 — paso 7 aprobado y hecho: ningún documento descriptivo cambió (la HU no tocó nada de lo que describen). Observación: `docs/testing/pruebas-backend.md:182` dice que el módulo de sesión no existe; es previo a la HU. Pendiente aparte: el test de `authorization` falla con ECONNRESET; hipótesis de carrera en el test, sin verificar.
- 2026-12-08 — paso 8 hecho: revisor-hu devolvió *requiere cambios* (puntos 2 y 5). 5a queda resuelto con la decisión registrada arriba. Propuestos pasos 9 y 10 (R1, R2) y repetir verificación y revisión (11, 12). Esperando aprobación del paso 9.
- 2026-12-08 — paso 9 (R1) hecho: `PasswordPolicyViolation.code = VALIDATION_ERROR`, el filtro usa `exception.code`. `--rapido` en verde (826/826). Esperando aprobación del paso 10.
- 2026-12-08 — paso 10 (R2) hecho: quitado el test repetido de espacios del spec del caso de uso. `--rapido` en verde (825/825). Esperando aprobación del paso 11.
- 2026-12-08 — paso 11 hecho: verificación completa en verde y con marca (825/825 unitarios, 437/437 integración). Esperando aprobación del paso 12.
- 2026-12-08 — paso 12 hecho: revisor-hu, segunda vuelta: *lista para cerrar*, sin ❌. Dos observaciones sin bloqueo (VO sin `equals`; `details` con `currentPassword` vacía y política violada). Esperando aprobación del paso 13.
- 2026-12-08 — paso 13: HU-54 cerrada. 33 escenarios, 30 unitarias y 19 de integración. Verificación completa en verde (825/825 y 437/437). Sin migraciones. Sin commit ni push (los hace el desarrollador).
- 2026-12-08 — decisión 11 (posterior al cierre, reemplaza la 1): "Hace lo del limite y corregi la doc". El tope de 72 se mide en **bytes** (bcrypt trunca en el byte 72) y no en caracteres; el mensaje sigue siendo el del contrato ("La contraseña admite como máximo 72 caracteres"). El contrato (normativo, `:748` y `:815`) dice "72 caracteres": se propone cambiarlo a bytes; no se edita. Además se corrige `docs/testing/pruebas-backend.md` (sección de autenticación).
