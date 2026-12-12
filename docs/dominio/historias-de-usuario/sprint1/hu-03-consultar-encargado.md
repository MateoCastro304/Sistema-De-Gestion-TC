# HU-03 — Consultar Encargado (CU-03)

**Jira:** DTC-100 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero consultar los encargados de una fábrica y buscar un contacto por nombre o mail,
- Para identificar rápidamente con quién corresponde comunicarse ante una solicitud o una entrega.

## Escenarios

### Escenario 1: Consulta desde la ficha de la fábrica

- Dado que el ERP abre la ficha de "EDASA S.A.",
- Cuando accede a la solapa "Encargados",
- Entonces el sistema lista los encargados activos con nombre, mail, teléfono y contacto.

### Escenario 2: Búsqueda global por contacto

- Dado que llegó un mail de "[jperez@edasa.com](mailto:jperez@edasa.com)" y el ERP no recuerda a qué cliente corresponde,
- Cuando busca esa dirección en el buscador global de encargados,
- Entonces el sistema muestra el encargado y la fábrica a la que pertenece,
  - Y permite navegar a la ficha del cliente.

### Escenario 3: Fábrica sin encargados

- Dado que la fábrica recién registrada no tiene encargados,
- Cuando el ERP consulta la solapa,
- Entonces el sistema muestra el mensaje "Esta fábrica no tiene encargados registrados; no será posible enviar informes de cotización",
  - Y ofrece la acción "+ Agregar encargado".
