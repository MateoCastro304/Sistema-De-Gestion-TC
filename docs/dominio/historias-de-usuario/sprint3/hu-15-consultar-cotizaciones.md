# HU-15 — Consultar Cotizaciones (CU-15)

**Jira:** DTC-3 · **Sprint:** 3

## Historia de usuario

- Como Encargado de Cotización,
- Quiero consultar las cotizaciones registradas, filtrándolas por cliente, fábrica, número de plano, estado, responsable, descripción y fechas,
- Para encontrar rápido una cotización y conocer su situación sin tener que buscar en archivos o correos.

## Escenarios

### Escenario 1: Consulta inicial

- Dado que existen cotizaciones en distintos estados y de distintos responsables,
- Cuando un usuario con rol Encargado de Cotización o Encargado de Recepción abre la consulta sin aplicar filtros,
- Entonces el sistema muestra todas las cotizaciones, incluidos los borradores, ordenadas por fecha de solicitud de la más reciente a la más antigua,
  - Y de cada una muestra: número (por ejemplo, COT-123-1), fábrica y encargado cliente, fecha de solicitud, estado, responsable, moneda, precio final y fecha de vencimiento.

### Escenario 2: Filtro por cliente

- Dado que existen cotizaciones de solicitudes de distintos encargados cliente,
- Cuando el usuario filtra por un encargado cliente,
- Entonces el sistema muestra sólo las cotizaciones de las solicitudes de ese encargado.

### Escenario 3: Filtro por fábrica

- Dado que existen cotizaciones de distintas fábricas,
- Cuando el usuario filtra por una fábrica,
- Entonces el sistema muestra sólo las cotizaciones de esa fábrica.

### Escenario 4: Filtro por número de plano

- Dado que COT-1 tiene un ítem con la pieza P-450 revisión A, COT-2 un ítem con P-450 revisión B, COT-3 un ítem con P-4501 y COT-4 ninguno de esos planos,
- Cuando el usuario filtra por "p45",
- Entonces el sistema muestra COT-1, COT-2 y COT-3, y no COT-4,
  - Y la búsqueda es parcial, incluye todas las revisiones y variantes, y no distingue mayúsculas, espacios ni guiones.

### Escenario 5: Filtro por código interno

- Dado que existen cotizaciones con piezas sin plano de códigos OXY-0001 y OXY-0002,
- Cuando el usuario filtra por "OXY-00",
- Entonces el sistema muestra las cotizaciones que tienen al menos un ítem con esas piezas.

### Escenario 6: Filtro por estado

- Dado que existen cotizaciones en estado Borrador, Cotizado, Vencido, Adjudicado y Adjudicado parcial,
- Cuando el usuario filtra por uno de esos estados,
- Entonces el sistema muestra sólo las cotizaciones en ese estado.

### Escenario 7: Filtro por responsable

- Dado que la solicitud COT-123 está asignada al EC "A" y su cotización COT-123-1 fue creada por el EC "B",
- Cuando el usuario filtra por el responsable EC "B",
- Entonces el sistema muestra COT-123-1.

### Escenario 8: Filtro por descripción

- Dado que la solicitud de una cotización tiene la descripción del trabajo "Eje de transmisión",
- Cuando el usuario filtra la descripción por "eje",
- Entonces el sistema muestra esa cotización,
  - Y la búsqueda es parcial sobre la descripción del trabajo de la solicitud y no distingue mayúsculas.

### Escenario 9: Filtro por fechas

- Dado que existen cotizaciones de solicitudes con fecha 01/11, 15/11 y 30/11,
- Cuando el usuario filtra por fecha de solicitud desde el 15/11 hasta el 30/11,
- Entonces el sistema muestra las cotizaciones de las solicitudes del 15/11 y del 30/11 (límites inclusivos),
  - Y no muestra la del 01/11.

### Escenario 10: Rango de fechas invertido

- Dado que el usuario ingresa una fecha "desde" posterior a la fecha "hasta",
- Cuando aplica el filtro,
- Entonces el sistema indica que el rango es inválido y no realiza la búsqueda.

### Escenario 11: Combinación de filtros

- Dado que existen cotizaciones de distintas fábricas y estados,
- Cuando el usuario filtra por una fábrica y por el estado Cotizado,
- Entonces el sistema muestra sólo las cotizaciones que cumplen ambos filtros.

### Escenario 12: Sin resultados

- Dado que ninguna cotización cumple los filtros aplicados,
- Cuando el usuario realiza la consulta,
- Entonces el sistema informa que no hay cotizaciones para esos filtros.

### Escenario 13: Detalle de la cotización

- Dado el listado de cotizaciones,
- Cuando el usuario selecciona una cotización,
- Entonces el sistema abre su detalle en solo lectura, con todos sus datos: solicitud, datos generales, ítems, condiciones comerciales, precios, estado y fechas.

### Escenario 14: Retomar un borrador

- Dado el detalle de una cotización en estado Borrador,
- Cuando el EC selecciona "Retomar",
- Entonces el sistema continúa la carga de la cotización con todo lo registrado.

### Escenario 15: Sin "Retomar" en una cotización emitida

- Dado el detalle de una cotización en estado Cotizado, Vencido, Adjudicado o Adjudicado parcial,
- Cuando el usuario lo visualiza,
- Entonces el sistema no ofrece la opción "Retomar".

### Escenario 16: El Encargado de Recepción no retoma borradores

- Dado que un usuario con rol Encargado de Recepción abre el detalle de una cotización en Borrador,
- Cuando lo visualiza,
- Entonces el sistema no le ofrece la opción "Retomar".

### Escenario 17: Acceso restringido

- Dado un usuario sin rol Encargado de Cotización ni Encargado de Recepción (por ejemplo, el Jefe de Taller),
- Cuando intenta acceder a la consulta de cotizaciones,
- Entonces el sistema no se lo permite.

**Fuera de alcance:** otras acciones desde el detalle (eliminar borrador, generar informe, modificar una cotización emitida).
