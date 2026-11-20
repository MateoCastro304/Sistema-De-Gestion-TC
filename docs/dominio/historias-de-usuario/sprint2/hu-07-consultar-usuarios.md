# HU-07 — Consultar Usuarios (CU-07)

**Jira:** DTC-131 · **Sprint:** 2

## Historia de usuario

- Como Administrador del Sistema,
- Quiero consultar los usuarios registrados con sus roles y su estado,
- Para verificar quién tiene acceso al sistema y, en particular, quién puede ver información económica.

## Escenarios

### Escenario 1: Consulta del listado

- Dado que el Administrador del Sistema ingresa a "Usuarios",
- Cuando la pantalla se carga,
- Entonces el sistema muestra los usuarios activos y bloqueados ordenados por nombre de usuario, con usuario, empleado, roles, estado y último acceso ("Nunca ingresó" si no tiene),
  - Y el encabezado indica la cantidad ("8 usuarios activos", que cuenta activos y bloqueados),
  - Y ofrece "Incluir dados de baja".

### Escenario 2: Filtrado por rol

- Dado que el Administrador del Sistema necesita auditar quiénes acceden a costos y márgenes,
- Cuando elige "Encargado de Cotización" en el filtro "Todos los roles",
- Entonces el sistema lista únicamente los usuarios que tienen ese rol asignado.

### Escenario 3: Sin resultados

- Dado que el Administrador del Sistema busca un usuario inexistente,
- Cuando se ejecuta la búsqueda,
- Entonces el sistema muestra "No se encontraron usuarios con ese criterio",
  - Y ofrece la acción "+ Nuevo usuario".

### Escenario 4: Acceso denegado a otros roles

- Dado que un usuario sin rol de Administrador del Sistema intenta acceder al módulo de usuarios,
- Cuando solicita la pantalla o el servicio,
- Entonces el sistema deniega el acceso con "No tenés permisos para realizar esta operación."

### Escenario 5: Búsqueda

- Dado que el Administrador del Sistema escribe en "Buscar por usuario o empleado",
- Cuando se ejecuta la búsqueda,
- Entonces el sistema lista los usuarios cuyo nombre de usuario, o el nombre o apellido de su empleado, coincide, sin distinguir mayúsculas ni acentos.

### Escenario 6: Incluir dados de baja

- Dado que el Administrador del Sistema tilda "Incluir dados de baja",
- Cuando se actualiza el listado,
- Entonces aparecen también los usuarios inactivos, con su estado.

### Escenario 7: Detalle del usuario

- Dado que el Administrador del Sistema selecciona un usuario,
- Cuando abre su detalle,
- Entonces el sistema muestra usuario, empleado, roles, estado, último acceso y fecha de alta,
  - Y si está inactivo, el aviso "Este usuario está inactivo: no puede ingresar al sistema.",
  - Y si está bloqueado, "Este usuario está bloqueado por 5 intentos fallidos de ingreso: no puede ingresar al sistema."

### Escenario 8: Usuario inexistente

- Dado que el usuario no existe (o el identificador de la URL no es un número),
- Cuando se abre su detalle,
- Entonces el sistema informa que no se encontró el usuario.
