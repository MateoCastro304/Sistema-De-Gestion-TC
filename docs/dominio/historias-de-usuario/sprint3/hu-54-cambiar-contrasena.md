# HU-54 — Cambiar Contraseña (CU-54)

**Jira:** DTC-214 · **Sprint:** 3

## Historia de usuario

- Como usuario,
- Quiero cambiar mi contraseña,
- Para reemplazar la contraseña inicial asignada por el administrador y mantener la seguridad de mi cuenta.

## Escenarios

### CA-3.1: Cambio exitoso de contraseña

- Dado un usuario autenticado,
- Cuando ingresa su contraseña actual correcta y una nueva contraseña válida con su confirmación coincidente,
- Entonces el sistema actualiza la contraseña, muestra un mensaje de confirmación y la contraseña anterior deja de ser válida para iniciar sesión.

### CA-3.2: Contraseña actual incorrecta

- Dado un usuario autenticado,
- Cuando ingresa una contraseña actual incorrecta,
- Entonces el sistema rechaza el cambio con el mensaje "La contraseña actual es incorrecta" y la contraseña vigente se mantiene sin modificaciones.

### CA-3.3: Confirmación no coincidente

- Dado el formulario de cambio de contraseña,
- Cuando la nueva contraseña y su confirmación no coinciden,
- Entonces el sistema lo señala en el cliente con el mensaje "Las contraseñas nuevas no coinciden" y no efectúa la llamada al servidor.

### CA-3.4: Política de complejidad

- Dado el ingreso de una nueva contraseña,
- Cuando no cumple la política definida (mínimo 8 caracteres, al menos un número),
- Entonces el sistema rechaza el cambio e indica qué requisitos no se cumplen, mediante el mensaje "La contraseña no cumple con los requisitos establecidos".

### CA-3.5: Reutilización de contraseña

- Dado un usuario que solicita el cambio,
- Cuando la nueva contraseña es igual a la actual,
- Entonces el sistema rechaza el cambio e informa que debe elegir una contraseña distinta.
