# Plan de tests — HU-54 Cambiar contraseña

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

## Escenario → test

Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar (`rules/backend-tests.md`).

Archivos (rutas dentro de `backend/`):

- VO: `src/subsystems/identity/core/domain/value-objects/new-password.vo.spec.ts`
- Caso de uso: `src/subsystems/identity/core/application/use-cases/change-password.use-case.spec.ts`
- DTO: `src/subsystems/identity/infrastructure/http/dto/change-password.request.dto.spec.ts`
- Integración: `test/modules/identity/change-password.int.spec.ts`

| # | Nivel | Archivo › describe › it | Estado |
| --- | --- | --- | --- |
| 1 | I | `change-password.int.spec.ts` › `POST /auth/change-password` › cambia la contraseña y responde 204 | ✅ |
| 2 | I | `change-password.int.spec.ts` › la contraseña anterior ya no sirve para ingresar | ✅ |
| 3 | I | `change-password.int.spec.ts` › cierra las otras sesiones con `PASSWORD_CHANGED` | ✅ |
| 4 | I | `change-password.int.spec.ts` › la sesión desde la que se cambió sigue abierta | ✅ |
| 5 | I | `change-password.int.spec.ts` › contraseña actual incorrecta → 400 `INVALID_CURRENT_PASSWORD` | ✅ |
| 6 | I | `change-password.int.spec.ts` › una contraseña actual incorrecta no cuenta como intento de login | ✅ |
| 7 | — | sin test: lo resuelve el cliente (CA-3.3); la API recibe una sola contraseña nueva | — |
| 8 | I | `change-password.int.spec.ts` › nueva sin número → 400 `VALIDATION_ERROR` (forma completa del error de punta a punta) | ✅ |
| 9 | U | `new-password.vo.spec.ts` › falta solo la longitud → "Falta: mínimo 8 caracteres." | ✅ |
| 10 | U | `new-password.vo.spec.ts` › faltan ambos requisitos → "Falta: mínimo 8 caracteres y al menos un número." | ✅ |
| 11 | U | `change-password.request.dto.spec.ts` › `newPassword` vacía | ✅ |
| 12 | U | `change-password.request.dto.spec.ts` › `currentPassword` vacía | ✅ |
| 13 | U | `change-password.use-case.spec.ts` › `currentPassword` de solo espacios no es vacía: se compara tal cual → `InvalidCurrentPassword` | ✅ |
| 14 | U | `change-password.request.dto.spec.ts` › ambos vacíos: los dos errores, sin orden | ✅ |
| 15 | U | `change-password.request.dto.spec.ts` › falta `currentPassword` | ✅ |
| 16 | U | `change-password.request.dto.spec.ts` › falta `newPassword` | ✅ |
| 17 | U | `change-password.request.dto.spec.ts` › `currentPassword` no string | ✅ |
| 18 | U | `change-password.request.dto.spec.ts` › `newPassword` no string | ✅ |
| 19 | U | `change-password.request.dto.spec.ts` › campo de más (misma configuración del pipe que `app.setup.ts`) | ✅ |
| 20 | U | `new-password.vo.spec.ts` › 73 caracteres → "La contraseña admite como máximo 72 caracteres" | ✅ |
| 21 | U | `new-password.vo.spec.ts` › límites: 8 y 72 caracteres se aceptan | ✅ |
| 22 | I | `change-password.int.spec.ts` › nueva igual a la actual → 400 `PASSWORD_REUSED` | ✅ |
| 23 | U | `change-password.use-case.spec.ts` › gana la política sobre la contraseña actual incorrecta | ✅ |
| 24 | U | `change-password.use-case.spec.ts` › gana la contraseña actual incorrecta sobre la reutilizada | ✅ |
| 25 | U | `change-password.use-case.spec.ts` › gana la política sobre la reutilizada | ✅ |
| 26 | → | ya cubierto por 5 (`change-password.int.spec.ts` › contraseña actual incorrecta → 400) | — |
| 27 | I | `change-password.int.spec.ts` › lo permite cada uno de los 6 roles (`it.each`) | ✅ |
| 28 | I | `change-password.int.spec.ts` › sin `Authorization` → 401 `UNAUTHENTICATED` | ✅ |
| 29 | I | `change-password.int.spec.ts` › `accessToken` vencido → 401 `ACCESS_TOKEN_EXPIRED` | ✅ |
| 30 | I | `change-password.int.spec.ts` › sesión vencida o cerrada → 401 `SESSION_EXPIRED` | ✅ |
| 31 | I | `change-password.int.spec.ts` › `POST /users` sigue aceptando 8 caracteres sin número | ✅ |
| 32 | U | `new-password.vo.spec.ts` › `newPassword` de solo espacios: la política dice qué falta (8 espacios y 3 espacios) | ✅ |
| 33 | I | `change-password.int.spec.ts` › la contraseña con espacios se guarda tal cual (se ingresa con ella exacta) | ✅ |
| 34 | U | `new-password.vo.spec.ts` › el tope de 72 se mide en bytes: 72 bytes exactos se aceptan y 73 bytes (37 caracteres) se rechazan | ✅ |

Niveles: **U** unitario · **I** integración (lo escribe el autor-tests) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · ✅ pasa · ❌ falla · 👀 revisión manual.

## Overrides para el autor-tests

Ninguno. El endpoint no llama a puertos externos: el hasher es el real y las sesiones se abren con
`POST /auth/login` como en `login.int.spec.ts`.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~22 (VO 7, DTO 8, caso de uso 7) | 30 (VO 8, DTO 10, caso de uso 12) |
| Integración | ~19 (14 escenarios; el de roles son 6 `it.each`) | 19 (8 + 4 + 4 + 3 en `change-password.int.spec.ts`) |

## Revisión manual

- Escenario 7: lo cubre el E2E del frontend, no esta HU.
- Proporción real 30/19 (61 % / 39 %), dentro de la referencia 70/30.
- Además de los tests de la HU, `authorization.int.spec.ts` se arregló (pedidos en serie) por un `read ECONNRESET` previo; su cambio lo escribió el autor-tests.
