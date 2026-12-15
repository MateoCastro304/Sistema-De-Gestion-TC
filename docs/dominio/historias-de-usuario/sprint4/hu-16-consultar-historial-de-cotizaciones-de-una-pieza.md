# HU-16 — Consultar Historial de Cotizaciones de una Pieza (CU-16)

**Jira:** DTC-4 · **Sprint:** 4

## Historia de usuario

- Como Encargado de Cotización,
- Quiero consultar las cotizaciones anteriores de un número de plano, con todas sus revisiones y variantes,
- Para reutilizar lo que ya cotizamos y cotizar más rápido y con el mismo criterio.

## Escenarios

### Escenario 1: Acceso desde la carga del ítem

- Dado que el EC está cargando un ítem de la cotización COT-123-1 e ingresó el número de plano P-450,
- Cuando selecciona "Consultar historial",
- Entonces el sistema muestra el historial de ese número de plano en la fábrica de la solicitud.

### Escenario 2: Agrupado por pieza

- Dado que la fábrica tiene las piezas P-450 revisión A, P-450 revisión B y P-450 revisión B variante "con chaveta",
- Cuando el sistema muestra el historial,
- Entonces presenta un grupo por pieza, con su número de plano, revisión, variante y nombre,
  - Y dentro de cada grupo ordena las cotizaciones de la más reciente a la más antigua.

### Escenario 3: Datos de cada cotización

- Dado que la pieza P-450 revisión A fue cotizada en COT-98-2,
- Cuando el EC visualiza el grupo,
- Entonces el sistema muestra, de cada cotización: número de plano, revisión, variante, fecha de cotización, cotización a la que perteneció, si el ítem fue adjudicado, valor del dólar de ese momento, desvío de costo y observaciones.

### Escenario 4: Adjudicado y no adjudicado

- Dado que el ítem de P-450 revisión A fue adjudicado en COT-98-2 y no fue adjudicado en COT-120-1 (vencida),
- Cuando el EC consulta el historial,
- Entonces COT-98-2 figura como adjudicado y COT-120-1 como no adjudicado.

### Escenario 5: Desvío sólo si el trabajo se realizó

- Dado que el trabajo de COT-98-2 fue finalizado con desvío y el de COT-120-1 nunca se realizó,
- Cuando el EC consulta el historial,
- Entonces COT-98-2 muestra su desvío de costo,
  - Y COT-120-1 indica que no tiene desvío en lugar de mostrar un valor.

### Escenario 6: Sólo cotizaciones emitidas

- Dado que la pieza figura en un ítem de una cotización en Borrador y en otro de una cotización Cotizada,
- Cuando el EC consulta el historial,
- Entonces el sistema muestra únicamente la cotización emitida,
  - Y incluye también las cotizaciones vencidas y las no adjudicadas.

### Escenario 7: Detalle de la cotización

- Dado una cotización del historial,
- Cuando el EC selecciona ver su detalle,
- Entonces el sistema la abre en solo lectura con sus ítems, costos y condiciones comerciales,
  - Y el EC vuelve al historial sin perder la consulta.

### Escenario 8: Acceso a la hoja de ruta

- Dado que el ítem de COT-98-2 generó una orden de trabajo con hoja de ruta, y el de COT-120-1 no generó ninguna,
- Cuando el EC consulta el historial,
- Entonces COT-98-2 ofrece acceder a la hoja de ruta para analizar el trabajo,
  - Y COT-120-1 no ofrece esa opción.

### Escenario 9: Comparación del número de plano

- Dado que existe la pieza P-450 en la fábrica,
- Cuando el EC busca "p450", "P 450" o "P-450 ",
- Entonces el sistema muestra el historial de la misma pieza, sin distinguir mayúsculas, espacios ni guiones.

### Escenario 10: Mismo número de plano en otra fábrica

- Dado que el plano P-450 existe también en otra fábrica,
- Cuando el EC consulta el historial desde una cotización de la fábrica de la solicitud,
- Entonces el sistema no muestra las piezas ni las cotizaciones de la otra fábrica.

### Escenario 11: Pieza sin plano

- Dado una pieza sin número de plano cuyo código interno es OXY-0001,
- Cuando el EC consulta el historial por ese código,
- Entonces el sistema muestra sus cotizaciones anteriores igual que para un número de plano.

### Escenario 12: Sin antecedentes

- Dado un número de plano sin cotizaciones emitidas,
- Cuando el EC consulta el historial,
- Entonces el sistema informa que no hay cotizaciones anteriores,
  - Y el EC vuelve a la carga del ítem sin cambios.

### Escenario 13: Usar una cotización como base

- Dado el historial de una pieza,
- Cuando el EC selecciona "Usar como base" en una cotización,
- Entonces el sistema continúa en la carga del ítem con los datos precargados (DTC-5).

### Escenario 14: Volver sin elegir

- Dado que el EC consultó el historial,
- Cuando vuelve sin seleccionar ninguna cotización como base,
- Entonces regresa al paso de la carga del ítem en que estaba, con lo ya ingresado.

### Escenario 15: Acceso restringido

- Dado un usuario sin rol Encargado de Cotización (por ejemplo, el Jefe de Taller),
- Cuando intenta consultar el historial de una pieza,
- Entonces el sistema no se lo permite.
