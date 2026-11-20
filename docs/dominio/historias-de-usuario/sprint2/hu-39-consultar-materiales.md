# HU-39 — Consultar Materiales (CU-39)

**Jira:** DTC-118 · **Sprint:** 2

## Historia de usuario

- Como Encargado de Cotización (o Administrativo Técnico),
- Quiero consultar el catálogo de materiales con sus calidades,
- Para seleccionar el material correcto al cotizar.

## Escenarios

### Escenario 1: Consulta con filtros

- Dado que el usuario ingresa a "Materiales",
- Cuando elige "Acero" en el filtro "Todos los materiales" y escribe "10" en "Buscar por calidad",
- Entonces el sistema muestra los materiales que cumplen ambos criterios (por ejemplo "Acero 1010").

### Escenario 2: Listado del catálogo

- Dado que el usuario ingresa a "Materiales" sin filtros,
- Cuando se carga la pantalla,
- Entonces el sistema muestra las columnas "Material" y "Calidad", ordenadas por material y, dentro de cada uno, por calidad con orden natural de los números ("SAE 62" antes que "SAE 65", "1010" antes que "1045"),
  - Y el encabezado indica la cantidad ("13 materiales registrados"),
  - Y pagina el listado de a 20.

### Escenario 3: Sin resultados

- Dado que el usuario busca un material inexistente,
- Cuando se ejecuta la búsqueda,
- Entonces el sistema muestra el mensaje "No se encontraron materiales con ese criterio",
  - Y ofrece la acción "+ Nuevo material".

### Escenario 4: Opciones del filtro de materiales

- Dado que el usuario abre el filtro "Todos los materiales",
- Cuando se despliega,
- Entonces muestra los nombres de material distintos, en orden alfabético.

### Escenario 5: Usuario sin permiso

- Dado que el usuario solo tiene el rol "Jefe de Taller", "Encargado de Recepción", "Encargado de Reportes" o "Administrador del Sistema",
- Cuando intenta acceder al catálogo de materiales o a su servicio,
- Entonces el sistema deniega el acceso con "No tenés permisos para realizar esta operación."

### Escenario 6: Parámetros de consulta inválidos

- Dado que la consulta llega con `page=0`, `limit` fuera de 1 a 100, un filtro de más de 60 caracteres o un parámetro que no existe,
- Cuando se ejecuta,
- Entonces la API la rechaza.
