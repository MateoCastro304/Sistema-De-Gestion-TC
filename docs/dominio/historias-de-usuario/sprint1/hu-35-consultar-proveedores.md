# HU-35 — Consultar Proveedores (CU-35)

**Jira:** DTC-108 · **Sprint:** 1

## Historia de usuario

- Como Administrativo Técnico,
- Quiero consultar el listado de proveedores activos, pudiendo filtrarlo por tipo y buscarlo por nombre,
- Para obtener un panorama general de los proveedores con los que opera la organización.

**Precondición:** el Administrativo Técnico está autenticado en el sistema

## Escenarios

### Escenario 1: Consulta general

- Dado que existen proveedores activos registrados
  - Y el Administrativo Técnico se encuentra en la sección de proveedores
- Cuando no aplica ningún filtro por tipo
- Entonces el sistema muestra todos los proveedores activos, listando para cada uno nombre, CUIT, teléfono, mail y tipo.

### Escenario 2: Consulta filtrada por tipo

- Dado que el Administrativo Técnico se encuentra en la sección de proveedores
- Cuando selecciona el filtro por tipo "Materiales"
- Entonces el sistema muestra únicamente los proveedores de Materiales, con nombre, CUIT, teléfono, mail y tipo.

### Escenario 3: Búsqueda por nombre dentro del conjunto listado

- Dado que el sistema muestra un conjunto de proveedores activos, con o sin filtro por tipo aplicado
- Cuando el Administrativo Técnico ingresa un texto en el campo de búsqueda por nombre
- Entonces el sistema reduce el listado a los proveedores de ese conjunto cuyo nombre coincide con el texto ingresado.

### Escenario 4: No existen proveedores activos

- Dado que no existe ningún proveedor activo registrado
- Cuando el Administrativo Técnico ingresa a la sección de proveedores
- Entonces el sistema muestra el listado vacío con un mensaje que informa que no hay proveedores activos para mostrar.
