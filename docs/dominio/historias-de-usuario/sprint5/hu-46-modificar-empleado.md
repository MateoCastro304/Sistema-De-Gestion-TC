# HU-46 — Modificar Empleado (CU-46)

**Jira:** DTC-200 · **Sprint:** 5

## Historia de usuario

- Como Administrador del Sistema,
- Quiero actualizar los datos de un empleado registrado,
- Para corregir errores y mantener al día su puesto y sus datos de contacto.

## Escenarios

### Escenario 1: Modificación exitosa

- Dado el empleado activo Julián Ferreyra, DNI 42345678, con teléfono +54 351 555-1013,
- Cuando el AS cambia el teléfono a +54 351 555-2020 y confirma,
- Entonces el sistema guarda el cambio y muestra el detalle con el dato nuevo,
  - Y los demás datos quedan iguales.

### Escenario 2: Datos precargados

- Dado un empleado activo,
- Cuando el AS elige modificarlo desde su detalle,
- Entonces el sistema muestra sus datos actuales: nombre, apellido, DNI, puesto, dirección, correo y teléfono, todos editables.

### Escenario 3: Datos obligatorios

- Dado que el AS borró el nombre, el apellido, el DNI o el puesto,
- Cuando confirma,
- Entonces el sistema señala cada campo faltante y no guarda ningún cambio.

### Escenario 4: Formato inválido

- Dado un DNI que no tiene 7 u 8 números, un correo con formato inválido o un texto que supera su largo máximo,
- Cuando el AS confirma,
- Entonces el sistema señala el campo con error y no guarda ningún cambio.

### Escenario 5: DNI de otro empleado

- Dado que otro empleado, activo o eliminado, tiene el DNI 30111222,
- Cuando el AS cambia el DNI de Julián Ferreyra a 30111222 y confirma,
- Entonces el sistema informa que ya existe un empleado con ese DNI y conserva el anterior.

### Escenario 6: Conservar el propio DNI

- Dado que el AS cambia el apellido de un empleado y deja su DNI igual,
- Cuando confirma,
- Entonces el sistema guarda el cambio, sin tratar el DNI como repetido.

### Escenario 7: Borrar un dato opcional

- Dado un empleado con dirección, correo y teléfono cargados,
- Cuando el AS borra uno de ellos y confirma,
- Entonces el sistema lo guarda vacío.

### Escenario 8: El puesto no cambia los permisos

- Dado un empleado con puesto Empleado y un usuario con rol Encargado de Reportes,
- Cuando el AS cambia su puesto a Jefe de taller,
- Entonces el sistema actualiza el puesto,
  - Y el usuario conserva sólo el rol Encargado de Reportes.

### Escenario 9: Cambio de nombre o apellido

- Dado un empleado que tiene el usuario jferreyra y figura como responsable en hojas de ruta,
- Cuando el AS corrige su apellido,
- Entonces el sistema muestra el apellido corregido en su usuario y en esas hojas de ruta,
  - Y el nombre de usuario sigue siendo jferreyra.

### Escenario 10: Sin cambios

- Dado que el AS abrió la modificación y no cambió ningún dato,
- Cuando confirma,
- Entonces el sistema informa que no hay cambios para guardar.

### Escenario 11: Cancelar

- Dado que el AS cambió datos y no confirmó,
- Cuando cancela,
- Entonces el empleado conserva sus datos anteriores.

### Escenario 12: Empleado eliminado

- Dado un empleado eliminado,
- Cuando el AS abre su detalle,
- Entonces el sistema no ofrece modificarlo.

### Escenario 13: Falla al guardar

- Dado que ocurre un error al guardar,
- Cuando el sistema procesa la confirmación,
- Entonces el empleado conserva sus datos anteriores,
  - Y el sistema mantiene lo ingresado para reintentar.

### Escenario 14: Acceso restringido

- Dado un usuario sin rol Administrador del Sistema,
- Cuando intenta modificar un empleado,
- Entonces el sistema no se lo permite.
