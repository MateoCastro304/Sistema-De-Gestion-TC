# HU-53 — Iniciar Sesión (CU-53)

**Jira:** DTC-33 · **Sprint:** 2

## Historia de usuario

- Como Usuario del sistema,
- Quiero ingresar con mi nombre de usuario y mi contraseña,
- Para acceder únicamente a las funciones de mis roles y que todo lo que registre quede a mi nombre.

## Escenarios

### Escenario 1: Inicio de sesión exitoso

- Dado que existe el usuario "dcastro", activo, con los roles "Encargado de Recepción" y "Encargado de Cotización",
- Cuando ingresa su nombre de usuario (sin importar mayúsculas) y su contraseña correctos y selecciona "Ingresar",
- Entonces el sistema abre una sesión nueva, vuelve a 0 su contador de intentos fallidos y registra ese momento como su "Último acceso",
  - Y muestra la primera pantalla que permiten sus roles, con el menú limitado a sus módulos,
  - Y si sus roles no tienen módulos en este sprint (Jefe de Taller, Encargado de Reportes), muestra "Todavía no hay módulos disponibles para tu rol".

### Escenario 2: Credenciales incorrectas

- Dado que el usuario ingresa un nombre de usuario inexistente o una contraseña incorrecta,
- Cuando selecciona "Ingresar",
- Entonces el sistema muestra "Usuario o contraseña incorrectos", sin indicar cuál de los dos falló,
  - Y suma un intento fallido, exista o no el usuario, para no revelar si existe,
  - Y conserva el nombre de usuario escrito y limpia el campo de contraseña.

### Escenario 3: Bloqueo temporal por intentos fallidos

- Dado que el usuario "mcastro" acumula 4 intentos fallidos consecutivos desde el mismo equipo,
- Cuando vuelve a ingresar una contraseña incorrecta,
- Entonces el sistema bloquea el ingreso por un tiempo e informa "Demasiados intentos fallidos. Esperá antes de volver a intentar.",
  - Y rechaza los intentos siguientes aunque la contraseña sea correcta, sin sumar más intentos,
  - Y el bloqueo se levanta solo pasado el tiempo; cada bloqueo nuevo dura más (90 segundos, 5, 15 y 30 minutos, 1 hora),
  - Y las sesiones que ya tenía abiertas en otros equipos **no se cortan**.

### Escenario 4: Usuario dado de baja

- Dado que el usuario está en estado _Inactivo_,
- Cuando intenta ingresar con sus credenciales,
- Entonces el sistema rechaza el ingreso con el mismo mensaje genérico del escenario 2,
  - Y no crea ninguna sesión ni suma intentos.

### Escenario 5: Renovación transparente del token de acceso

- Dado que el usuario tiene una sesión abierta y su `accessToken` ya cumplió 15 minutos,
- Cuando realiza cualquier acción,
- Entonces el sistema la completa sin que el usuario note nada.

### Escenario 6: Cierre automático por inactividad

- Dado que el usuario tiene una sesión abierta sin actividad durante 30 minutos,
- Cuando intenta realizar cualquier acción,
- Entonces el sistema cierra la sesión y lo lleva a la pantalla de ingreso con el mensaje "Tu sesión expiró por inactividad",
  - Y al volver a ingresar lo devuelve a la pantalla en la que estaba, si sus roles la permiten.

### Escenario 7: Acceso a una pantalla sin sesión

- Dado que no hay sesión iniciada,
- Cuando alguien abre una URL interna, por ejemplo la de Proveedores, o llama directamente a su servicio,
- Entonces el sistema lo redirige a la pantalla de ingreso sin mostrar datos,
  - Y después de ingresar lo lleva a la pantalla pedida si su rol la permite.

### Escenario 8: Acceso a una función fuera de su rol

- Dado que el usuario tiene únicamente el rol "Jefe de Taller",
- Cuando intenta abrir por URL "Empleados" o invoca directamente su servicio,
- Entonces el sistema deniega el acceso con "No tenés permisos para realizar esta operación.",
  - Y no devuelve ningún dato de la operación solicitada.

### Escenario 9: Datos incompletos

- Dado que el usuario dejó vacío el nombre de usuario o la contraseña,
- Cuando selecciona "Ingresar",
- Entonces el sistema marca el campo faltante ("Ingresá tu nombre de usuario", "Ingresá tu contraseña") y no intenta autenticar ni cuenta un intento fallido.

### Escenario 10: Recargar la página mantiene la sesión

- Dado que el usuario tiene una sesión abierta,
- Cuando recarga la página,
- Entonces sigue en la pantalla en la que estaba, sin volver a ingresar,
  - Y si el Administrador le cambió los roles, el menú ya refleja los nuevos.

### Escenario 11: Duración máxima de la sesión

- Dado que pasaron 7 días desde el ingreso, aunque el usuario haya usado el sistema sin parar,
- Cuando intenta realizar cualquier acción,
- Entonces el sistema lo lleva a la pantalla de ingreso con "Tu sesión expiró. Volvé a ingresar."

### Escenario 12: Reuso de un refresh token ya reemplazado

- Dado que el refresh token de una sesión ya fue rotado,
- Cuando alguien presenta el refresh token anterior pasados 30 segundos de la rotación,
- Entonces el sistema lo considera robado y cierra la sesión entera.
