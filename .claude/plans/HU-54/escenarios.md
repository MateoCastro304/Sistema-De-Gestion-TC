# Escenarios — HU-54 Cambiar Contraseña (CU-54)

Escrito por: analista-spec · 2026-12-08 (actualizado con las decisiones 1-11 del desarrollador de `progreso.md`)
HU: `docs/dominio/historias-de-usuario/sprint3/hu-54-cambiar-contrasena.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-54-cambiar-contrasena.md` L13-41 | CA-3.1 a CA-3.5 |
| Caso de uso | `04-actores-y-casos-de-uso.md` L75 (CU-54) | "Cambiar la contraseña propia ingresando la actual y la nueva." Actor US. No hay flujo detallado en ese archivo |
| Reglas de negocio | `02-reglas-de-negocio.md` | Sin reglas de negocio sobre contraseñas (la política es RNF08, citado por el contrato) |
| Máquina de estados | `06-maquinas-de-estado.md` | Sin estados aplicables a esta HU (la sesión y sus motivos de cierre están en el contrato) |
| Permisos | `07-matriz-rbac.md` L9, L24; `Matriz de permisos.md` L22 | Todos los roles (JT, ERP, ER, EC, AT, AS) permitidos |
| Contrato | `API_CONTRACT_SPRINT_3.md` L729-858 (endpoint), L5481-5483 (sesión), L5873-5874 (catálogo), D-55 L6168, D-56 L6169 | campos, orden de validaciones, efectos, respuestas |
| Inconsistencias | `inconsistencias-documentales.md` DOC-13 (L21, L121) | RNF08 vs `POST /users`; resuelta por D-56 |
| Decisiones del desarrollador | `.claude/plans/HU-54/progreso.md` L39-51 y L78 | decisiones 1-11 (ver "Decisiones aplicadas"); la 10 (L51) reemplaza la 5 y la parte "solo espacios = vacía" de la 9; la 11 (L78) reemplaza la 1 |

## Decisiones aplicadas

- 1: reemplazada por la 11 (ya no rige "72 caracteres" del contrato `:748`, `:815` como unidad de medida).
- 2: si falta solo la longitud, el texto es "Falta: mínimo 8 caracteres."
- 3 y 4: rige el contrato (sufijo "Falta: …"; D-55 cierra las demás sesiones).
- 5: reemplazada por la 10 (ya no rige "`currentPassword` de solo espacios cuenta como vacía").
- 6: `details` sin orden impuesto; solo se exige que estén los errores.
- 7: campo ausente o no string = vacío (`400 VALIDATION_ERROR`, mensaje "Ingresá…"); campo extra: `400 VALIDATION_ERROR`.
- 8: sin escenario especial de usuario dado de baja; rige el `401` normal.
- 9 (espacios: A, `progreso.md` L50): las contraseñas no se recortan ni se les quitan espacios ("tal cual"); con espacios internos o en los extremos y con un número, son válidas. La parte "solo espacios = vacía" fue reemplazada por la 10.
- 10 (`progreso.md` L51; reemplaza la 5 y la parte "solo espacios = vacía" de la 9): solo `""` (o campo ausente / no string) está vacío. Una cadena de solo espacios no es vacía en ninguno de los dos campos. `currentPassword` de solo espacios se compara tal cual y no coincide: `400 INVALID_CURRENT_PASSWORD`. `newPassword` de solo espacios se evalúa por la política (largo y número) y el mensaje dice qué falta.
- 11 (`progreso.md` L78; reemplaza la 1): el máximo de 72 de `newPassword` se mide en bytes (UTF-8), no en caracteres (bcrypt ignora lo que pasa del byte 72). El mensaje no cambia: "La contraseña admite como máximo 72 caracteres". El mínimo de 8 sigue en caracteres (la decisión no lo toca).

## Escenarios

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU CA-3.1; contrato L764-765 | Usuario autenticado con contraseña "Castro1977" | `POST /auth/change-password` con `currentPassword` correcta y `newPassword` "Torno2026x" | La contraseña se guarda con el mismo hash con sal del alta; la anterior deja de servir para iniciar sesión y la nueva sirve | `204`, sin cuerpo |
| 2 | HU CA-3.1; contrato L764-765 | Cambio exitoso del escenario 1 | `POST /auth/login` con la contraseña anterior | Rechazo de ingreso | `401 INVALID_CREDENTIALS` |
| 3 | contrato L766-768; D-55 | Usuario con otra sesión abierta (otro equipo) | Cambia la contraseña desde la sesión A | La otra sesión se cierra con motivo `PASSWORD_CHANGED`; su petición siguiente responde `401 UNAUTHENTICATED` | `204` al cambio; `401 UNAUTHENTICATED` en la otra sesión |
| 4 | contrato L768-769; D-55 | Cambio exitoso desde la sesión A | Se usa el mismo `accessToken` y el mismo refresh token de A | La sesión A sigue abierta | peticiones siguientes de A OK |
| 5 | HU CA-3.2; contrato L817-831 | Usuario autenticado | `currentPassword` incorrecta (no vacía), `newPassword` válida | Rechazo; la contraseña vigente no cambia | `400 Bad Request`, `code: INVALID_CURRENT_PASSWORD`, `details: [{ "field": "currentPassword", "message": "La contraseña actual es incorrecta" }]` |
| 6 | contrato L770-771; D-55 | Usuario con contador de intentos fallidos de ingreso en N | Envía `currentPassword` incorrecta | El contador de `POST /auth/login` no cambia | `400 INVALID_CURRENT_PASSWORD` |
| 7 | HU CA-3.3; contrato L750-754 | Formulario con nueva y repetición distintas | — | Lo resuelve el cliente ("Las contraseñas nuevas no coinciden"); no llama a la API. A la API llega una sola contraseña nueva | Sin escenario de backend |
| 8 | HU CA-3.4; contrato L810-814 | Usuario autenticado | `newPassword` de 8+ caracteres sin ningún número | Rechazo, con el requisito que falta | `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "La contraseña no cumple con los requisitos establecidos. Falta: al menos un número." }]` |
| 9 | HU CA-3.4; contrato L748, L814; decisión 2 | Usuario autenticado | `newPassword` con menos de 8 caracteres y con número (ej. "Torno1") | Rechazo, indica solo la longitud | `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres." }]` |
| 10 | HU CA-3.4; contrato L814 | `newPassword` con menos de 8 caracteres y sin número | — | Rechazo, indica ambos requisitos | `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres y al menos un número." }]` |
| 11 | contrato L813 | `newPassword` vacía (`""`) | — | Rechazo | `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "Ingresá la nueva contraseña" }]` |
| 12 | contrato L812 | `currentPassword` vacía (`""`) | — | Rechazo | `400 VALIDATION_ERROR`, `details: [{ "field": "currentPassword", "message": "Ingresá tu contraseña actual" }]` |
| 13 | decisión 10 (`progreso.md` L51); contrato L817-831 | `currentPassword` de solo espacios (ej. `"   "`), `newPassword` válida | — | No cuenta como vacía: se compara tal cual con la contraseña vigente y no coincide; la contraseña no cambia | `400 Bad Request`, `code: INVALID_CURRENT_PASSWORD`, `details: [{ "field": "currentPassword", "message": "La contraseña actual es incorrecta" }]` |
| 14 | decisión 6; contrato L810-813 | `currentPassword` y `newPassword` vacías | — | Rechazo con los dos errores; sin orden exigido entre los elementos de `details` | `400 VALIDATION_ERROR`, `details` contiene `{ "field": "currentPassword", "message": "Ingresá tu contraseña actual" }` y `{ "field": "newPassword", "message": "Ingresá la nueva contraseña" }` (en cualquier orden) |
| 15 | decisión 7; contrato L812 | Cuerpo sin `currentPassword`, `newPassword` válida | — | Ausente = vacía | `400 VALIDATION_ERROR`, `details: [{ "field": "currentPassword", "message": "Ingresá tu contraseña actual" }]` |
| 16 | decisión 7; contrato L813 | Cuerpo sin `newPassword`, `currentPassword` presente | — | Ausente = vacía | `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "Ingresá la nueva contraseña" }]` |
| 17 | decisión 7; contrato L812 | `currentPassword` no string (ej. número `123`), `newPassword` válida | — | No string = vacía | `400 VALIDATION_ERROR`, `details: [{ "field": "currentPassword", "message": "Ingresá tu contraseña actual" }]` |
| 18 | decisión 7; contrato L813 | `newPassword` no string (ej. número `12345678`), `currentPassword` presente | — | No string = vacía | `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "Ingresá la nueva contraseña" }]` |
| 19 | decisión 7 | Cuerpo con un campo de más (ej. `confirmPassword`) además de los dos campos válidos | — | Rechazo; la contraseña no cambia | `400 Bad Request`, `code: VALIDATION_ERROR` (solo status y `code`; `details` no se compara) |
| 20 | contrato L748, L815; decisión 11 | `newPassword` de 73 caracteres ASCII (73 bytes), válida por política | — | Rechazo (supera 72 bytes) | `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "La contraseña admite como máximo 72 caracteres" }]` |
| 21 | contrato L748 (límites); decisión 11 | `newPassword` de exactamente 8 caracteres con un número, y otra ASCII de exactamente 72 caracteres (72 bytes) con un número | — | Se aceptan | `204` |
| 22 | HU CA-3.5; contrato L833-850 | `currentPassword` correcta y `newPassword` igual a ella (cumple política) | — | Rechazo; la contraseña no cambia | `400 Bad Request`, `code: PASSWORD_REUSED`, `details: [{ "field": "newPassword", "message": "La nueva contraseña tiene que ser distinta de la actual. Elegí otra." }]` |
| 23 | contrato L756-760 | `currentPassword` incorrecta y `newPassword` fuera de política | — | Gana la validación de campos | `400 VALIDATION_ERROR` |
| 24 | contrato L756-760 | `currentPassword` incorrecta y `newPassword` igual a ella | — | Gana la contraseña actual incorrecta | `400 INVALID_CURRENT_PASSWORD` |
| 25 | contrato L756-760 | `currentPassword` correcta, `newPassword` igual a la actual pero fuera de política | — | Gana la política | `400 VALIDATION_ERROR` |
| 26 | contrato L852-854 | Cualquier error de contraseña actual | — | Es `400`, nunca `401` | `400` |
| 27 | contrato L733-734; RBAC L24 | Usuario autenticado con rol JT, ERP, ER, EC, AT o AS (uno por rol) | Cambio válido | Se permite a todos los roles | `204` |
| 28 | contrato L856-858 | Sin `Authorization: Bearer` | — | Rechazo | `401 Unauthorized`, `code: UNAUTHENTICATED` |
| 29 | contrato L856-858 | `accessToken` vencido | — | Rechazo | `401`, `code: ACCESS_TOKEN_EXPIRED` |
| 30 | contrato L856-858 | Sesión vencida o cerrada | — | Rechazo | `401`, `code: SESSION_EXPIRED` |
| 31 | contrato D-56 (L772-773, L6169) | `POST /users` | Contraseña de 8 caracteres sin número | Sigue aceptándose; la regla "al menos un número" solo aplica a change-password | Comportamiento de `POST /users` sin cambios |
| 32 | decisión 10 (`progreso.md` L51); contrato L810-815 | `currentPassword` correcta; `newPassword` de solo espacios: (a) 8 espacios (`"        "`), (b) 3 espacios (`"   "`) | — | No cuenta como vacía: no se recorta y se evalúa por la política según largo (los espacios cuentan) y número. (a) tiene largo 8 y le falta el número; (b) le faltan largo y número | (a) `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "La contraseña no cumple con los requisitos establecidos. Falta: al menos un número." }]`; (b) `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres y al menos un número." }]` |
| 33 | decisión 9 (espacios: A) | `newPassword` con espacios internos o en los extremos y con un número (ej. `" Torno 2026 "`), `currentPassword` correcta | — | Se toma tal cual, sin recortar ni quitar espacios; es válida (el largo cuenta los espacios) | `204`; la nueva contraseña guardada es exactamente la enviada, con sus espacios |
| 34 | decisión 11 (`progreso.md` L78); contrato L748, L815 | `currentPassword` correcta; `newPassword` con acentos y un número: (a) 37 caracteres y 73 bytes UTF-8 (ej. 36 "é" y un "1"); (b) 72 bytes exactos con número (ej. 35 "é" y "12": 37 caracteres, 72 bytes; ver duda 1 sobre "36 caracteres") | — | El máximo se mide en bytes UTF-8, no en caracteres: (a) pasa de 72 bytes y se rechaza aunque tenga menos de 73 caracteres; (b) tiene 72 bytes y se acepta | (a) `400 VALIDATION_ERROR`, `details: [{ "field": "newPassword", "message": "La contraseña admite como máximo 72 caracteres" }]`; (b) `204` |

Sin escenario `404`: el endpoint no tiene parámetros de ruta ni recurso buscado; el contrato no declara `404` ni `403` para él.
Sin escenario de usuario dado de baja con sesión vigente (decisión 8): la baja cierra sus sesiones en otra HU y acá rige el `401` normal.

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 204 | — | — | sin cuerpo | — |
| 400 | Bad Request | VALIDATION_ERROR | `[{ "field": "currentPassword", "message": "Ingresá tu contraseña actual" }]` / `[{ "field": "newPassword", "message": "Ingresá la nueva contraseña" }]` (solo con `""`, campo ausente o no string; una cadena de solo espacios no es vacía, decisión 10) / `[{ "field": "newPassword", "message": "La contraseña no cumple con los requisitos establecidos. Falta: …" }]` (variantes: "mínimo 8 caracteres." / "al menos un número." / "mínimo 8 caracteres y al menos un número."; también para `newPassword` de solo espacios: 8 espacios → "al menos un número."; 3 espacios → "mínimo 8 caracteres y al menos un número.") / `[{ "field": "newPassword", "message": "La contraseña admite como máximo 72 caracteres" }]` (el máximo se mide en bytes UTF-8, decisión 11; el texto no cambia). Con varios campos inválidos, un elemento por campo, sin orden exigido | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_CURRENT_PASSWORD | `[{ "field": "currentPassword", "message": "La contraseña actual es incorrecta" }]` (también para `currentPassword` de solo espacios, decisión 10) | "La contraseña actual es incorrecta" |
| 400 | Bad Request | PASSWORD_REUSED | `[{ "field": "newPassword", "message": "La nueva contraseña tiene que ser distinta de la actual. Elegí otra." }]` | "La nueva contraseña tiene que ser distinta de la actual. Elegí otra." |
| 401 | Unauthorized | UNAUTHENTICATED / ACCESS_TOKEN_EXPIRED / SESSION_EXPIRED | — | |

Sobre de error: `statusCode`, `error`, `code`, `message`, `path` (`/api/auth/change-password`), `timestamp`, `details`.

## Forma del recurso de éxito

Sin cuerpo (`204 No Content`). La contraseña no se devuelve en ninguna respuesta.

## Permisos

- Permitidos: JT, ERP, ER, EC, AT, AS (cualquier usuario autenticado; actor US).
- Denegados (`403 FORBIDDEN`): ninguno.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: no aplica.
- Otros: ejemplo del contrato `currentPassword` "Castro1977", `newPassword` "Torno2026x". Límites: mínimo 8 caracteres, máximo 72 bytes UTF-8 (decisión 11), al menos un número. Motivo de cierre de las otras sesiones: `PASSWORD_CHANGED`.

## Dudas e inconsistencias

1. Escenario 34 (b), aritmética — el pedido dice "36 caracteres y exactamente 72 bytes con número"; con acentos de 2 bytes y un dígito ASCII de 1 byte, 36 caracteres dan como máximo 71 bytes con número (35 "é" + 1 dígito) o 72 bytes sin número (36 "é"). Se usó 35 "é" + "12" (37 caracteres, 72 bytes). Confirmar el ejemplo.
2. Inconsistencia con el contrato (normativo, no se edita) — `API_CONTRACT_SPRINT_3.md:748` ("máximo 72") y `:815` ("La contraseña admite como máximo 72 caracteres") hablan de caracteres; la decisión 11 (`progreso.md:78`) mide en bytes. Se propone cambiar el contrato a "72 bytes" (L748 y la condición de L815); el mensaje puede quedar igual. Pendiente de autorización del usuario para editarlo.
3. Cerrada: `message` de CA-3.4 — `hu-54…md:35` sin sufijo; `API_CONTRACT_SPRINT_3.md:804` con "Falta: …". Compatible; decisión 3.
4. Cerrada: campo de más (escenario 19) exige solo status y `code` (`progreso.md:48`).
5. Cerrada: espacios (decisiones 9 y 10, `progreso.md:50-51`); escenarios 13, 32 y 33.
