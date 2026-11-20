# HU-43 — Consultar Rubro (CU-43)

**Jira:** DTC-95 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero consultar el listado de rubros registrados y las fábricas asociadas a cada uno,
- Para verificar la clasificación vigente antes de registrar un cliente o de solicitar un reporte por rubro.

## Escenarios

### Escenario 1: Consulta del listado completo

- Dado que el ERP ingresa al módulo "Administrar Rubros",
- Cuando la pantalla se carga,
- Entonces el sistema muestra todos los rubros activos con su nombre, descripción y cantidad de fábricas asociadas,
  - Y ofrece un filtro para incluir también los rubros dados de baja.

### Escenario 2: Búsqueda por nombre

- Dado que el ERP se encuentra en el listado de rubros,
- Cuando ingresa "auto" en el buscador,
- Entonces el sistema muestra únicamente los rubros cuyo nombre contiene ese texto.

### Escenario 3: Sin resultados

- Dado que el ERP busca un rubro inexistente,
- Cuando se ejecuta la búsqueda,
- Entonces el sistema muestra el mensaje "No se encontraron rubros con ese criterio",
  - Y ofrece la acción "+ Nuevo rubro".

### Escenario 4: Detalle del rubro

- Dado que el ERP selecciona el rubro "Autopartes",
- Cuando abre su detalle,
- Entonces el sistema lista las fábricas asociadas con su estado,
  - Y permite navegar al detalle de cada una.
