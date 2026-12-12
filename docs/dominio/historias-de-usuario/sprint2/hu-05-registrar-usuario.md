# HU-05 — Registrar Usuario (CU-05)

**Jira:** DTC-129 · **Sprint:** 2

## Historia de usuario

- Como Administrador del Sistema,
- Quiero crear un usuario para un empleado ya registrado, asignándole un nombre único, una contraseña y uno o varios roles,
- Para que pueda acceder al sistema viendo únicamente la información que su función requiere.

## Escenarios

### Escenario 1: Alta exitosa

- Dado que el empleado "Matías Castro" está registrado y activo, y aún no tiene usuario,
- Cuando el Administrador del Sistema selecciona "+ Nuevo usuario", elige al empleado en el buscador, acepta el nombre de usuario propuesto "mcastro", ingresa la contraseña (o usa "Generar") y la repite, y asigna el rol "Encargado de Cotización",
  - Y selecciona "Confirmar",
- Entonces el sistema registra el usuario activo, que puede iniciar sesión de inmediato con esa contraseña,
  - Y su último acceso figura como "Nunca ingresó".

### Escenario 2: Asignación de varios roles

- Dado que en el taller una misma persona cumple más de una función,
- Cuando el Administrador del Sistema asigna a un mismo usuario los roles "Encargado de Cotización" y "Encargado de Reportes",
  - Y confirma el alta,
- Entonces el sistema registra ambos roles,
  - Y al iniciar sesión el usuario accede a las funciones de los dos.

### Escenario 3: Nombre de usuario duplicado

- Dado que ya existe un usuario con el nombre ingresado, activo o dado de baja, aunque cambien las mayúsculas ("MCastro" y "mcastro" son el mismo),
- Cuando el Administrador del Sistema confirma el alta,
- Entonces el sistema marca el campo "Nombre de usuario" con "El nombre de usuario ya está en uso",
  - Y no registra el usuario.

### Escenario 4: Empleado que ya tiene usuario

- Dado que el empleado elegido ya posee un usuario (activo o dado de baja),
- Cuando el Administrador del Sistema intenta crearle otro,
- Entonces el buscador de empleado muestra "Este empleado ya tiene el usuario «gtorres»" con el enlace al usuario existente,
  - Y no registra el duplicado.

### Escenario 5: Usuario sin rol asignado

- Dado que el Administrador del Sistema no asignó ningún rol,
- Cuando confirma el alta,
- Entonces el sistema informa "Asigná al menos un rol",
  - Y no registra el usuario, porque sin rol no podría acceder a ninguna función.

### Escenario 6: Empleado no registrado

- Dado que la persona a la que se quiere dar acceso no figura como empleado,
- Cuando el Administrador del Sistema no la encuentra en el buscador y selecciona "+ Registrar empleado",
- Entonces el sistema abre el alta de empleado en una ventana y, al registrarlo, lo deja elegido para el usuario nuevo sin perder los datos ya cargados.

### Escenario 7: Empleado dado de baja

- Dado que el empleado elegido está dado de baja,
- Cuando el Administrador del Sistema confirma el alta,
- Entonces el sistema avisa "El empleado está dado de baja: no se le puede crear un usuario." y no registra el usuario.

### Escenario 8: Contraseña inválida

- Dado que la contraseña tiene menos de 8 caracteres o más de 72, o "Repetir contraseña" no coincide,
- Cuando el Administrador del Sistema confirma,
- Entonces el sistema marca el campo ("La contraseña debe tener al menos 8 caracteres") y no registra el usuario.

### Escenario 9: Acceso denegado a otros roles

- Dado que un usuario sin rol de Administrador del Sistema intenta registrar un usuario,
- Cuando solicita la operación,
- Entonces el sistema deniega el acceso con "No tenés permisos para realizar esta operación."
