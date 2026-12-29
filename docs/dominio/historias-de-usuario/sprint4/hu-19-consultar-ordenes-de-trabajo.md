# HU-19 — Consultar Órdenes de Trabajo (CU-19)

**Jira:** DTC-7 · **Sprint:** 4

## Historia de usuario

- Como Jefe de Taller,
- Quiero consultar las órdenes de trabajo, filtrándolas por estado y descripción,
- Para conocer la carga del taller y detectar demoras sin recorrerlo.

## Escenarios

### Escenario 1: Consulta inicial

- Dado que existen órdenes de trabajo en todos los estados,
- Cuando el usuario abre la consulta sin filtros,
- Entonces el sistema muestra las que no están facturadas ni canceladas, de la más reciente a la más antigua,
  - Y de cada una muestra: número de OT, cotización de origen (por ejemplo, COT-123-1), descripción del trabajo, cantidad de piezas, estado y fecha de entrega pactada.

### Escenario 2: Filtro por estado

- Dado que existen OT en distintos estados,
- Cuando el usuario filtra por En construcción,
- Entonces el sistema muestra sólo las OT en ese estado.

### Escenario 3: Estados que la consulta inicial oculta

- Dado que existen OT Facturadas y Canceladas,
- Cuando el usuario filtra por Facturado o por Cancelado,
- Entonces el sistema las muestra.

### Escenario 4: Filtro por descripción

- Dado una OT con la descripción "Eje de transmisión",
- Cuando el usuario filtra por "eje",
- Entonces el sistema muestra esa OT,
  - Y la búsqueda es parcial y no distingue mayúsculas.

### Escenario 5: Combinación de filtros

- Dado que existen OT de distintos estados y descripciones,
- Cuando el usuario filtra por estado Pendiente de Construcción y por la descripción "eje",
- Entonces el sistema muestra sólo las OT que cumplen ambos filtros.

### Escenario 6: Sin resultados

- Dado que ninguna OT cumple los filtros,
- Cuando el usuario consulta,
- Entonces el sistema informa que no hay órdenes de trabajo para esos filtros.

### Escenario 7: Orden de la lista

- Dado la lista de OT,
- Cuando el usuario elige ordenar de la más antigua a la más reciente,
- Entonces el sistema invierte el orden.

### Escenario 8: Trabajo demorado

- Dado una OT En construcción cuya fecha de entrega pactada fue superada,
- Cuando el usuario la visualiza,
- Entonces el sistema la muestra con la marca de demorada y los días de atraso,
  - Y conserva su estado En construcción.

### Escenario 9: Indicadores

- Dado que hay 1 OT Pendiente de Compra de Material, 1 Pendiente de Construcción, 3 En construcción y 1 demorada,
- Cuando el usuario abre la consulta,
- Entonces el sistema muestra los totales de cada grupo: por comprar material (1), por construir (1), en construcción (3) y demorados (1).

### Escenario 10: Detalle de la orden

- Dado una OT de la lista,
- Cuando el usuario selecciona "Ver",
- Entonces el sistema abre su detalle con las acciones que admite su estado.

### Escenario 11: Sin información económica

- Dado un usuario con rol Jefe de Taller,
- Cuando consulta las OT o abre su detalle,
- Entonces el sistema no muestra precios, descuentos, costos hora ni precio pactado,
  - Y esos datos no viajan en la respuesta del servidor.

### Escenario 12: Acceso por rol

- Dado un usuario con rol Jefe de Taller o Encargado de Recepción,
- Cuando accede a la consulta,
- Entonces el sistema se lo permite,
  - Y a cualquier otro rol no.
