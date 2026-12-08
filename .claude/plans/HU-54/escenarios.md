# Escenarios — HU-54 Cambiar contraseña (CU-54)

Escrito por: analista-spec · 2026-12-07
HU: `docs/dominio/historias-de-usuario/sprint3/hu-54-cambiar-contrasena.md`
Contrato vigente: `docs/api-contract/API_CONTRACT_SPRINT_3.md`

> Qué se tiene que cumplir, tal como lo dicen las fuentes. Lo escribe solo el analista-spec, sin conocer el
> diseño. El principal no quita ni reescribe escenarios: solo los ubica en `tests.md`.

## Fuentes leídas

| Fuente | Sección / líneas | Qué se tomó |
| --- | --- | --- |
| HU | `hu-54-cambiar-contrasena.md` L11-41 | escenarios CA-3.1 a CA-3.5 |
| Caso de uso | `04-actores-y-casos-de-uso.md` L75 (CU-54, actor US) | solo objetivo; no hay flujo detallado |
| Reglas de negocio | `02-reglas-de-negocio.md` | sin RN de contraseña; la política viene de RNF08 (`03-requerimientos.md`, citado en DOC-13) |
| Máquina de estados | `06-maquinas-de-estado.md` | no aplica (sin estados) |
| Permisos | `07-matriz-rbac.md` L9, L24; `Matriz de permisos.md` L22 | cualquier rol autenticado (US) |
| Contrato | `API_CONTRACT_SPRINT_3.md` L729-859 (endpoint), L5481-5483 (sesión), L5826-5829 y L5873-5874 (códigos), D-55 L6168, D-56 L6169 | campos, orden de validaciones, efectos, errores |
| Inconsistencias | `inconsistencias-documentales.md` DOC-13 L119-121 | política de contraseña, decidida (D-56) |

## Escenarios

Endpoint: `POST /auth/change-password`, cuerpo `{ currentPassword, newPassword }`.

| # | Origen | Dado | Cuando | Entonces | Respuesta esperada |
| --- | --- | --- | --- | --- | --- |
| 1 | HU CA-3.1 | usuario autenticado | envía la actual correcta y una nueva válida y distinta | la contraseña se guarda con hash con sal | `204` sin cuerpo |
| 2 | HU CA-3.1 | cambio exitoso hecho | inicia sesión con la anterior / con la nueva | la anterior no sirve; la nueva sí | login con la anterior `401 INVALID_CREDENTIALS`; con la nueva, éxito |
| 3 | Contrato D-55 | usuario con otra sesión abierta | cambia la contraseña y la otra sesión hace una petición | la otra sesión se cerró con motivo `PASSWORD_CHANGED` | `401 UNAUTHENTICATED` |
| 4 | Contrato D-55 | cambio exitoso | la sesión que hizo el cambio sigue usando su `accessToken` y su refresh token | sigue abierta | petición aceptada, sin `401` |
| 5 | HU CA-3.2 | usuario autenticado | envía una actual incorrecta | rechaza; la contraseña vigente no cambia | `400 INVALID_CURRENT_PASSWORD`, `details` `[{ "field": "currentPassword", "message": "La contraseña actual es incorrecta" }]` |
| 6 | Contrato D-55 | actual incorrecta repetida 5 veces o más | luego intenta `POST /auth/login` con la contraseña correcta | no cuenta como intento fallido del login | login correcto, sin `423 USER_BLOCKED` |
| 7 | HU CA-3.3 | formulario | nueva y confirmación no coinciden | el cliente muestra "Las contraseñas nuevas no coinciden" y no llama a la API (la API solo recibe una nueva) | sin llamada a la API (escenario de cliente) |
| 8 | HU CA-3.4 | usuario autenticado | nueva de menos de 8 caracteres y sin número | rechaza indicando lo que falta | `400 VALIDATION_ERROR`, `details` en `newPassword` con "La contraseña no cumple con los requisitos establecidos. Falta: mínimo 8 caracteres y al menos un número." |
| 9 | HU CA-3.4 / RNF08 | usuario autenticado | nueva de 8 o más caracteres sin número | rechaza | `400 VALIDATION_ERROR`, `details` en `newPassword` ("...Falta: al menos un número.") |
| 10 | HU CA-3.4 | usuario autenticado | nueva de menos de 8 caracteres con número | rechaza | `400 VALIDATION_ERROR`, `details` en `newPassword` |
| 11 | Contrato L748 | usuario autenticado | nueva de exactamente 8 caracteres con un número | acepta (límite inferior) | `204` |
| 12 | Contrato L748, L815 | usuario autenticado | nueva de 73 caracteres | rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "newPassword", "message": "La contraseña admite como máximo 72 caracteres" }]` |
| 13 | Contrato L748 | usuario autenticado | nueva de exactamente 72 caracteres válida | acepta (límite superior) | `204` |
| 14 | Contrato L812 | usuario autenticado | `currentPassword` vacía | rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "currentPassword", "message": "Ingresá tu contraseña actual" }]` |
| 15 | Contrato L813 | usuario autenticado | `newPassword` vacía | rechaza | `400 VALIDATION_ERROR`, `details` `[{ "field": "newPassword", "message": "Ingresá la nueva contraseña" }]` |
| 16 | HU CA-3.5 | usuario autenticado | nueva igual a la actual (actual correcta, nueva cumple la política) | rechaza | `400 PASSWORD_REUSED`, `details` `[{ "field": "newPassword", "message": "La nueva contraseña tiene que ser distinta de la actual. Elegí otra." }]` |
| 17 | Contrato L756-760 | usuario autenticado | actual incorrecta y nueva fuera de política | gana la validación de formato (paso 1) | `400 VALIDATION_ERROR` (no `INVALID_CURRENT_PASSWORD`) |
| 18 | RBAC / contrato L733-734 | autenticado con cualquiera de JT, ERP, ER, EC, AT, AS | cambia su contraseña con datos válidos | permitido | `204` |
| 19 | Contrato L5436 | sin `Authorization` | llama al endpoint | rechaza | `401 UNAUTHENTICATED` |
| 20 | Contrato L858, L5827 | `accessToken` vencido con sesión abierta | llama al endpoint | rechaza | `401 ACCESS_TOKEN_EXPIRED` |
| 21 | Contrato L858, L5828 | sesión cerrada por inactividad o 7 días | llama al endpoint | rechaza | `401 SESSION_EXPIRED` |
| 22 | Contrato L5829 | usuario inactivo o sesión cerrada/revocada | llama al endpoint | rechaza | `401 UNAUTHENTICATED` |

No hay `403` (cualquier rol sirve) ni `404` propio del recurso (opera sobre el usuario de la sesión).

## Respuestas textuales del contrato

| Status | `error` | `code` | `details` (exacto) | `message` (informativo, no se compara) |
| --- | --- | --- | --- | --- |
| 204 | — | — | sin cuerpo | — |
| 400 | Bad Request | VALIDATION_ERROR | ver escenarios 8-10, 12, 14, 15 | "Los datos enviados no son válidos." |
| 400 | Bad Request | INVALID_CURRENT_PASSWORD | `[{ "field": "currentPassword", "message": "La contraseña actual es incorrecta" }]` | "La contraseña actual es incorrecta" |
| 400 | Bad Request | PASSWORD_REUSED | `[{ "field": "newPassword", "message": "La nueva contraseña tiene que ser distinta de la actual. Elegí otra." }]` | "La nueva contraseña tiene que ser distinta de la actual. Elegí otra." |
| 401 | Unauthorized | UNAUTHENTICATED / ACCESS_TOKEN_EXPIRED / SESSION_EXPIRED | — | |

## Forma del recurso de éxito

Sin cuerpo (`204`).

## Permisos

- Permitidos: cualquier usuario autenticado (actor US), con cualquier rol.
- Denegados (`403 FORBIDDEN`): ninguno.
- Sin sesión: `401 UNAUTHENTICATED`

## Datos fijos

- Reloj: no aplica.
- Otros: política de `newPassword`: mínimo 8, al menos un número, máximo 72 (solo en este endpoint, D-56). `currentPassword` se compara tal cual. Orden: 1 formato, 2 actual incorrecta, 3 reutilizada.

## Dudas e inconsistencias

1. Mensajes de la HU frente al contrato (solo `message`, informativo): `hu-54:35` (CA-3.4) dice "La contraseña no cumple con los requisitos establecidos" y `API_CONTRACT_SPRINT_3.md:814` agrega "Falta: …". `hu-54:41` (CA-3.5) dice "elegir una contraseña distinta" y el contrato (L846) "La nueva contraseña tiene que ser distinta de la actual. Elegí otra." Se tomó el contrato.
2. Máximo de 72 caracteres, sin respaldo en la HU ni en RNF08: `API_CONTRACT_SPRINT_3.md:748` lo exige; `hu-54:35` solo dice mínimo 8 y un número.
3. Si `currentPassword` y `newPassword` vienen ambas vacías o inválidas, el contrato no dice si `details` lista los dos campos — `API_CONTRACT_SPRINT_3.md:758` ("Campos vacíos y política") no lo precisa; L812-815 define un mensaje por campo.
4. `04-actores-y-casos-de-uso.md:75` define CU-54 solo con una línea de objetivo, sin flujo principal ni alternativos; los escenarios salen de la HU y el contrato.
5. DOC-13 (`inconsistencias-documentales.md:121`): RNF08 pide "al menos un número" y `POST /users` solo pide 8 caracteres. Ya registrada y decidida (D-56); no se reabre.
