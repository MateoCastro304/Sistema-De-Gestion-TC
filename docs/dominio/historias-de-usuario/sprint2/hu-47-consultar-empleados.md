# HU-47 — Consultar Empleados (CU-47)

**Jira:** DTC-201 · **Sprint:** 2

## Historia de usuario

- Como Administrador del Sistema,
- Quiero consultar los empleados registrados, su estado y si tienen usuario,
- Para saber quién trabaja en la empresa y quién tiene acceso al sistema.

## Escenarios

### Escenario 1: Consulta del listado

- Dado que el Administrador del Sistema ingresa a "Empleados",
- Cuando la pantalla se carga,
- Entonces el sistema muestra los empleados activos ordenados por apellido y nombre, con su puesto y las columnas "Usuario" y "Roles" (vacías si no tiene usuario),
  - Y el encabezado indica la cantidad ("11 empleados activos"),
  - Y pagina el listado de a 20.

### Escenario 2: Búsqueda

- Dado que el Administrador del Sistema escribe en "Buscar por nombre, apellido, DNI o puesto",
- Cuando se ejecuta la búsqueda,
- Entonces el sistema lista solo los empleados que coinciden, sin distinguir mayúsculas ni acentos.

### Escenario 3: Sin resultados

- Dado que no hay empleados que cumplan el criterio,
- Cuando se ejecuta la búsqueda,
- Entonces el sistema muestra "No hay empleados que coincidan con la búsqueda."

### Escenario 4: Acceso denegado a otros roles

- Dado que un usuario sin rol de Administrador del Sistema intenta acceder al módulo,
- Cuando solicita la pantalla o el servicio,
- Entonces el sistema deniega el acceso con "No tenés permisos para realizar esta operación."

### Escenario 5: Incluir dados de baja

- Dado que el Administrador del Sistema tilda "Incluir dados de baja",
- Cuando se actualiza el listado,
- Entonces aparecen también los empleados dados de baja, en gris y con el estado "Inactivo".

### Escenario 6: Detalle del empleado

- Dado que el Administrador del Sistema selecciona un empleado,
- Cuando abre su detalle,
- Entonces el sistema muestra sus datos y el recuadro "Usuario del sistema" con el nombre de usuario, los roles y el estado,
  - Y si no tiene usuario, "Este empleado todavía no tiene usuario." con el enlace "Crear usuario", que abre el alta de usuario con el empleado ya elegido,
  - Y si está dado de baja, el aviso "Este empleado está dado de baja."

### Escenario 7: Empleado inexistente

- Dado que el empleado no existe (o el identificador de la URL no es un número),
- Cuando se abre su detalle,
- Entonces el sistema informa que no se encontró el empleado.

### Escenario 8: Buscador de empleados del alta de usuario

- Dado que el Administrador del Sistema está creando un usuario,
- Cuando escribe en el buscador de empleado,
- Entonces el sistema muestra hasta 8 empleados activos que coinciden, y los que ya tienen usuario llevan la etiqueta "Ya tiene usuario".

### Escenario 9: Filtro por usuario y parámetros inválidos

- Dado que la consulta pide solo los empleados con usuario (o sin usuario), o llega con un parámetro inválido,
- Cuando se ejecuta,
- Entonces la API filtra o rechaza la consulta.
