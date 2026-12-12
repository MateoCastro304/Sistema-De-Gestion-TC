# HU-37 — Registrar Material (CU-37)

**Jira:** DTC-116 · **Sprint:** 2

## Historia de usuario

- Como Administrativo Técnico (o Encargado de Cotización, que hereda sus permisos),
- Quiero dar de alta un material con su calidad,
- Para que el Encargado de Cotización pueda seleccionarlo al presupuestar una pieza sin tener que escribirlo a mano en cada cotización.

## Escenarios

### Escenario 1: Alta exitosa

- Dado que el Administrativo Técnico está en "Materiales",
- Cuando selecciona "+ Nuevo material", elige el material "Acero" e ingresa la calidad "4140",
  - Y confirma,
- Entonces el sistema registra el material,
  - Y aparece en el listado de materiales.

### Escenario 2: Material duplicado

- Dado que ya existe el material "Acero" con calidad "1045",
- Cuando el Administrativo Técnico intenta registrar "acero" con calidad " 1045 ",
- Entonces el sistema marca el campo "Calidad" con "Ya existe un material registrado con ese nombre y calidad" y no lo registra.

### Escenario 3: Campos vacíos o demasiado largos

- Dado que el Administrativo Técnico dejó vacío el material o la calidad, o alguno supera los 60 caracteres,
- Cuando confirma,
- Entonces el sistema marca el campo ("Ingresá el material", "Ingresá la calidad") y no registra el material.

### Escenario 4: Material nuevo escrito a mano

- Dado que el material que se quiere cargar no está en la lista,
- Cuando el Administrativo Técnico lo escribe en el campo "Material" ("Elegí uno de la lista o escribí uno nuevo") y confirma con su calidad,
- Entonces el sistema lo registra y el nombre nuevo aparece en el filtro "Todos los materiales".

### Escenario 5: Nombre existente escrito con otra grafía

- Dado que existe el material "Acero",
- Cuando el Administrativo Técnico escribe "acero" a mano con una calidad nueva,
- Entonces el material se guarda como "Acero", y el filtro no muestra "Acero" y "acero" como dos opciones.

### Escenario 6: Lista de materiales del formulario

- Dado que el Administrativo Técnico abre "Nuevo material",
- Cuando despliega el campo "Material",
- Entonces el sistema ofrece los nombres que ya existen, en orden alfabético.

### Escenario 7: Usuario sin permiso

- Dado que el usuario no tiene el rol Administrativo Técnico ni Encargado de Cotización,
- Cuando intenta registrar un material,
- Entonces el sistema lo deniega con "No tenés permisos para realizar esta operación."
