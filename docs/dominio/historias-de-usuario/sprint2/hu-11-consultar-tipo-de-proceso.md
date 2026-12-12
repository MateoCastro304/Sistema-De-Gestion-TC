# HU-11 — Consultar Tipo de Proceso (CU-11)

**Jira:** DTC-205 · **Sprint:** 2

## Historia de usuario

- Como Encargado de Cotización (o Administrativo Técnico),
- Quiero consultar el catálogo de tipos de proceso con su precio hora vigente,
- Para elegir el tipo correcto al cotizar y conocer el costo actual de cada hora de taller.

## Escenarios

### Escenario 1: Listado del catálogo

- Dado que el usuario ingresa a "Tipos de proceso",
- Cuando se carga la pantalla,
- Entonces el sistema muestra los tipos de proceso ordenados por nombre, con nombre y descripción, "Precio hora en pesos", "Precio hora en dólares" y "Última actualización",
  - Y el encabezado indica la cantidad ("7 tipos de proceso registrados"),
  - Y pagina el listado de a 20.

### Escenario 2: Búsqueda

- Dado que el usuario escribe "torno" en "Buscar por nombre",
- Cuando se ejecuta la búsqueda,
- Entonces el sistema muestra los tipos cuyo nombre contiene "torno", sin distinguir mayúsculas ni acentos.

### Escenario 3: Detalle con historial

- Dado que el usuario selecciona un tipo del listado,
- Cuando abre su detalle,
- Entonces el sistema muestra el bloque "Datos del tipo de proceso", el recuadro "Registro" (alta y última actualización) y la tabla "Historial de precios",
  - Y si nunca cambió de precio, "Todavía no hubo cambios en este tipo de proceso."

### Escenario 4: Sin resultados

- Dado que la búsqueda no encuentra coincidencias,
- Cuando se ejecuta,
- Entonces el sistema muestra "No se encontraron tipos de proceso con ese criterio",
  - Y ofrece "+ Nuevo tipo de proceso".

### Escenario 5: El Encargado de Reportes no accede

- Dado que el usuario solo tiene el rol "Encargado de Reportes",
- Cuando intenta acceder al catálogo o a su servicio,
- Entonces el sistema deniega el acceso con "No tenés permisos para realizar esta operación." (D-13: manda el prototipo y la matriz de permisos).

### Escenario 6: Usuario sin acceso a costos

- Dado que el usuario solo tiene el rol "Jefe de Taller", "Encargado de Recepción" o "Administrador del Sistema",
- Cuando intenta acceder al catálogo o a su servicio,
- Entonces el sistema deniega el acceso, porque el precio hora es información interna (RN42, RN43).

### Escenario 7: Tipo de proceso inexistente

- Dado que el tipo de proceso no existe (o el identificador de la URL no es un número),
- Cuando el usuario abre su detalle,
- Entonces el sistema informa que no se encontró.

### Escenario 8: Parámetros de consulta inválidos

- Dado que la consulta llega con `page=0`, `limit` fuera de 1 a 100 o un parámetro que no existe,
- Cuando se ejecuta,
- Entonces la API la rechaza.
