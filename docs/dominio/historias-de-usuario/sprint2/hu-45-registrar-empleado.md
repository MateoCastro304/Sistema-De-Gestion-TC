# HU-45 — Registrar Empleado (CU-45)

**Jira:** DTC-28 · **Sprint:** 2

## Historia de usuario

- Como Administrador del Sistema,
- Quiero registrar a las personas que trabajan en Tornería Castro con sus datos personales y su puesto,
- Para poder asignarlas como responsables de los procesos en la hoja de ruta y, si corresponde, crearles un usuario.

## Escenarios

### Escenario 1: Alta exitosa

- Dado que el Administrador del Sistema está en "Empleados",
- Cuando selecciona "+ Nuevo empleado", ingresa Nombre "Julián", Apellido "Ferreyra", DNI 42345678, Puesto "Empleado" y Teléfono "+54 351 555-1013",
  - Y confirma,
- Entonces el sistema registra el empleado activo y sin usuario,
  - Y su detalle muestra "Este empleado todavía no tiene usuario." con el enlace "Crear usuario", que no es obligatorio.

### Escenario 2: Datos obligatorios incompletos

- Dado que el Administrador del Sistema no ingresó el nombre, el apellido, el DNI o el puesto,
- Cuando confirma el alta,
- Entonces el sistema marca cada campo faltante ("Ingresá el nombre", "Ingresá el apellido", "Ingresá el DNI", "Elegí el puesto"),
  - Y no registra el empleado.

### Escenario 3: DNI duplicado

- Dado que ya existe un empleado con el DNI 42345678, activo o dado de baja,
- Cuando el Administrador del Sistema confirma el alta con ese DNI,
- Entonces el sistema marca el campo DNI con "Ya existe un empleado con ese DNI" y no registra el empleado.

### Escenario 4: Acceso denegado a otros roles

- Dado que un usuario sin rol de Administrador del Sistema intenta registrar un empleado,
- Cuando solicita la operación,
- Entonces el sistema deniega el acceso con "No tenés permisos para realizar esta operación."

### Escenario 5: Formato inválido

- Dado que el DNI no tiene 7 u 8 números, el email no tiene un formato válido o algún texto supera su largo máximo,
- Cuando el Administrador del Sistema confirma,
- Entonces el sistema marca el campo ("El DNI tiene que tener 7 u 8 números", "Revisá el formato del email") y no registra el empleado.

### Escenario 6: Homónimo con otro DNI

- Dado que ya existe un empleado con el mismo nombre y apellido pero otro DNI,
- Cuando el Administrador del Sistema confirma el alta,
- Entonces el sistema lo registra sin pedir confirmación: lo que identifica a la persona es el DNI.

### Escenario 7: Alta desde el formulario de usuario

- Dado que el Administrador del Sistema está creando un usuario y la persona no figura como empleado,
- Cuando selecciona "+ Registrar empleado", completa el formulario que se abre en una ventana y confirma,
- Entonces el empleado queda registrado y ya elegido para el usuario nuevo, sin perder los datos cargados del usuario.
