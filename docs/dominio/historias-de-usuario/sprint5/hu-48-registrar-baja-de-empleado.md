# HU-48 — Registrar Baja de Empleado (CU-48)

**Jira:** DTC-202 · **Sprint:** 5

## Historia de usuario

- Como Administrador del Sistema,
- Quiero eliminar (dar de baja) a un empleado que ya no trabaja en la empresa,
- Para que no pueda usar el sistema ni recibir trabajos nuevos, sin perder lo que ya hizo.

## Escenarios

### Escenario 1: Baja de un empleado sin usuario

- Dado el empleado activo Julián Ferreyra, sin usuario,
- Cuando el AS elige eliminarlo, indica el motivo y confirma,
- Entonces el empleado queda **Inactivo**, sin borrarse del sistema,
  - Y el sistema registra el motivo, la fecha y quién hizo la baja.

### Escenario 2: Baja de un empleado con usuario

- Dado el empleado Germán Torres, con el usuario gtorres activo y una sesión abierta,
- Cuando el AS confirma su baja,
- Entonces el sistema desactiva también el usuario, en la misma operación, con la baja del empleado como motivo,
  - Y cierra su sesión,
  - Y gtorres no puede volver a iniciar sesión.

### Escenario 3: Aviso antes de confirmar

- Dado un empleado con usuario activo,
- Cuando el AS elige eliminarlo,
- Entonces el sistema muestra qué usuario se va a desactivar, con sus roles, y solicita confirmación.

### Escenario 4: Solicitudes de cotización asignadas

- Dado un Encargado de Cotización con dos solicitudes abiertas asignadas,
- Cuando el AS elige eliminarlo,
- Entonces el sistema advierte cuántas tiene y cuáles son, y que el Encargado de Recepción debe reasignarlas (CU-68),
  - Y permite confirmar la baja igual.

### Escenario 5: Motivo obligatorio

- Dado que el AS no indicó el motivo,
- Cuando intenta confirmar,
- Entonces el sistema lo solicita y no registra la baja.

### Escenario 6: Se conserva lo realizado

- Dado un empleado que figura como responsable en hojas de ruta y cuyo usuario registró cotizaciones,
- Cuando se lo elimina,
- Entonces esas hojas de ruta y cotizaciones siguen mostrando su nombre.

### Escenario 7: Deja de estar disponible

- Dado un empleado eliminado,
- Cuando un usuario busca un empleado para crearle un usuario o para asignarlo como responsable en una hoja de ruta,
- Entonces el sistema no lo ofrece.

### Escenario 8: Consulta de empleados eliminados

- Dado un empleado eliminado,
- Cuando el AS consulta los empleados,
- Entonces no aparece en la lista inicial,
  - Y aparece como Inactivo al incluir los eliminados.

### Escenario 9: El DNI no se libera

- Dado un empleado eliminado con el DNI 42345678,
- Cuando el AS intenta registrar otro empleado con ese DNI,
- Entonces el sistema informa que ya existe un empleado con ese DNI.

### Escenario 10: Único administrador activo

- Dado un empleado cuyo usuario es el único Administrador del Sistema activo,
- Cuando se intenta eliminarlo,
- Entonces el sistema lo rechaza e informa que debe quedar al menos un administrador activo,
  - Y no cambia ni el empleado ni su usuario.

### Escenario 11: Baja propia

- Dado que el AS abrió su propio registro de empleado,
- Cuando intenta eliminarse,
- Entonces el sistema lo rechaza e informa que debe hacerlo otro administrador.

### Escenario 12: Empleado ya eliminado

- Dado un empleado eliminado,
- Cuando el AS abre su detalle,
- Entonces el sistema no ofrece eliminarlo otra vez.

### Escenario 13: No confirmar

- Dado que el sistema solicitó la confirmación,
- Cuando el AS no confirma,
- Entonces el empleado y su usuario siguen activos.

### Escenario 14: Falla al registrar

- Dado un empleado con usuario,
- Cuando ocurre un error al desactivar uno de los dos,
- Entonces el sistema deshace la operación y ambos siguen activos,
  - Y permite reintentar.

### Escenario 15: Acceso restringido

- Dado un usuario sin rol Administrador del Sistema,
- Cuando intenta eliminar a un empleado,
- Entonces el sistema no se lo permite.
