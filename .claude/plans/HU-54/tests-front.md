# Plan de tests del front — HU-54 Cambiar contraseña

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**.

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › cambia la contraseña, cierra la ventana y avisa "Contraseña actualizada. La anterior ya no sirve para ingresar." | ✅ |
| 2 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › después del cambio, la contraseña anterior no sirve para ingresar y la nueva sí (cerrar sesión y reingresar sin recargar) | ✅ |
| 3 | — | sin test en el navegador: el mock tiene una sola sesión (una "cookie" en localStorage); cerrar las otras sesiones es del backend | — |
| 4 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › la sesión que hizo el cambio sigue abierta (se sigue navegando sin volver al ingreso) | ✅ |
| 5 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › con la contraseña actual incorrecta marca el campo y no cierra la ventana | ✅ |
| 6 | — | sin test en el navegador: el contador de intentos es del login, regla del backend (D-55) | — |
| 7 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › si la confirmación no coincide avisa "Las contraseñas nuevas no coinciden" y no llama a la API | ✅ |
| 8 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › nueva corta y sin número: "…Falta: mínimo 8 caracteres y al menos un número." | ✅ |
| 9 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › nueva sin número: "…Falta: al menos un número." | ✅ |
| 10 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › nueva corta con número: "…Falta: mínimo 8 caracteres." | ✅ |
| 11 | — | sin test en el navegador: límite de la política, la valida el backend (la pantalla solo muestra el error que llega) | — |
| 12 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › nueva de 73 caracteres: "La contraseña admite como máximo 72 caracteres" | ✅ |
| 13 | — | sin test en el navegador: límite superior, lo valida el backend | — |
| 14 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › con los campos vacíos marca cada uno y no llama a la API (cubre 14 y 15) | ✅ |
| 15 | E2E | ídem 14 | ✅ |
| 16 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña` › nueva igual a la actual: "La nueva contraseña tiene que ser distinta de la actual. Elegí otra." | ✅ |
| 17 | — | sin test en el navegador: orden de validaciones del servidor | — |
| 18 | E2E | `e2e/auth/change-password/change-password.e2e.spec.ts` › `[DTC-214][CU-54] Cambiar contraseña con un rol sin módulos` › un Jefe de Taller también cambia su contraseña desde el menú | ✅ |
| 19 | → | manejo genérico de sesión de `http.ts`, ya cubierto por `e2e/auth/session.e2e.spec.ts` › "sin sesión, cualquier pantalla lleva al ingreso" | — |
| 20 | → | ya cubierto por `e2e/auth/session.e2e.spec.ts` › "renueva el token vencido sin que se note, con un solo refresh" | — |
| 21 | → | ya cubierto por `e2e/auth/session.e2e.spec.ts` › "avisa cuando la sesión expiró por inactividad" y "a los 7 días del ingreso la sesión vence…" | — |
| 22 | → | ya cubierto por `e2e/auth/session.e2e.spec.ts` › "si el refresh token ya fue reemplazado, cierra la sesión sin mensaje" | — |

## Para el autor-e2e

- Archivo destino: `frontend/e2e/auth/change-password/change-password.e2e.spec.ts`
- Etiqueta: `@sprint3` · Jira: `DTC-214` · CU: `CU-54`
- Mocks de la feature: `frontend/src/features/auth/api/auth.mocks.ts` (`POST /api/auth/change-password`), `frontend/src/features/catalogs/users/api/users.db.ts` (contraseña de la semilla `Castro1977`; se reinicia al recargar)
- Usuarios de prueba: `fpaz` (EC) para el flujo principal, `rsanchez` (JT) para el escenario 18
- Ruta nueva: ninguna. Se abre desde el menú de usuario de la topbar ("Menú de usuario" → "Cambiar contraseña"), ventana "Cambiar contraseña" con "Contraseña actual", "Nueva contraseña", "Repetir nueva contraseña" y el botón "Cambiar contraseña"
- Validación en el cliente (sin llamar a la API): vacíos ("Ingresá tu contraseña actual", "Ingresá la nueva contraseña", "Repetí la nueva contraseña") y confirmación distinta. La política, la actual incorrecta y la reutilizada vienen de la API.
- Escenario 2: no recargar la página (los mocks se reinician)

## Faltan en los mocks

Nada (informe del autor-e2e, paso 2).

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 12 | 12 (+5 por las observaciones del equipo: 17) |
| Escenarios sin test (—) | 5 | 5 |
| Ya cubiertos (→) | 4 | 4 |

## Revisión manual

- Hecha en el paso 6 (navegador, mocks): menú con "Cambiar contraseña" y la ventana como el prototipo.

- Ojito de mostrar/ocultar en los tres campos y el aviso en vivo de "no coinciden" mientras se escribe.

## Observaciones del equipo (2026-12-11)

Describe `[DTC-214][CU-54] Cambiar contraseña: uso de la ventana y otras sesiones` y `… Cerrar sesión con la sesión cerrada desde otro lado`, en el mismo archivo:

| Observación | Test |
| --- | --- |
| 1. Seleccionar texto y soltar afuera cerraba la ventana | "seleccionar texto adentro y soltar el mouse afuera no cierra la ventana; un click en el fondo sí" |
| 1.1. Un ojo por campo | "cada ojo muestra solo su contraseña" |
| 1.2. Tab al siguiente campo, no al ojo | "Tab pasa de un campo al siguiente sin detenerse en el ojo" |
| 1.3. Otra sesión cambió la contraseña: la próxima petición lleva al ingreso | "si cambiaron la contraseña desde otra sesión, al enviar lleva al ingreso" y "cerrar sesión lleva al ingreso aunque la sesión ya no exista" (`changeSession(page, { closedElsewhere: true })`). En el mock, `POST /auth/logout` responde `204` aunque no haya sesión, así que el segundo test no ejercita el `401` del logout; el real lo cubre la regla de `http` |
