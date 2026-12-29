# HU-20 — Generar Informe de Cotización (CU-20)

**Jira:** DTC-8 · **Sprint:** 4

## Historia de usuario

- Como Encargado de Cotización,
- Quiero generar el informe de una cotización con el formato de Tornería Castro y el nivel de detalle que necesita cada cliente,
- Para comunicarle la oferta sin exponer nuestros costos internos.

## Escenarios

### Escenario 1: Contenido del informe

- Dado que la cotización COT-123-1 está emitida, con el ítem 1 (costo total 100.000, cantidad 1) y el ítem 2 (costo total 50.000, cantidad 4), un descuento general de 3 %, un descuento de 10 % al ítem 1, una seña de 30 % y 7 días hábiles de validez,
- Cuando el EC genera el informe,
- Entonces el informe es un PDF con el formato de Tornería Castro que muestra: número de cotización, fecha, vencimiento, condición de pago, seña de **40.740,00** y precio final de **135.800,00**,
  - Y por cada ítem: descripción, cantidad, precio unitario, precio total y plazo de entrega en días hábiles.

### Escenario 2: Identificación de la pieza

- Dado un ítem de la pieza P-450 revisión B y otro de una pieza sin plano con código interno OXY-0001,
- Cuando el EC genera el informe,
- Entonces el primero muestra "P-450 rev. B" y el segundo "OXY-0001",
  - Y ambos muestran el nombre de la pieza.

### Escenario 3: Observaciones

- Dado que la cotización tiene observaciones,
- Cuando el EC genera el informe,
- Entonces el informe las incluye.

### Escenario 4: Opciones de detalle

- Dado que el EC elige generar el informe,
- Cuando el sistema solicita el nivel de detalle,
- Entonces ofrece para los componentes de conjuntos y reparaciones: no mostrarlos, descripción sin precio o con precio,
  - Y para los descuentos: discriminados o incluidos.

### Escenario 5: La elección no se conserva

- Dado que el EC generó un informe con ciertas opciones,
- Cuando genera otro informe de la misma cotización,
- Entonces el sistema vuelve a solicitar el nivel de detalle.

### Escenario 6: Componentes no mostrados

- Dado un ítem de tipo conjunto con componentes,
- Cuando el EC elige no mostrar componentes,
- Entonces el informe muestra sólo el ítem de primer nivel con su precio.

### Escenario 7: Componentes con descripción y sin precio

- Dado un conjunto con los componentes "Eje" (6 unidades) y "Carcasa" (3 unidades),
- Cuando el EC elige mostrar descripción sin precio,
- Entonces el informe lista cada componente con su descripción y cantidad, sin importes,
  - Y el precio del ítem no cambia.

### Escenario 8: Componentes con precio

- Dado un conjunto de 3 reductores con el componente Eje (costo total 18.000), el componente Carcasa (15.000) y trabajos propios del conjunto (6.000),
- Cuando el EC elige mostrar componentes con precio,
- Entonces el informe muestra Eje 18.000, Carcasa 15.000 y una línea de trabajos propios del conjunto de 6.000, sin desglose,
  - Y al final del ítem muestra los descuentos discriminados y el total de 39.000, que es la suma de las líneas.

### Escenario 9: Combinación no admitida

- Dado que el EC eligió mostrar componentes con precio,
- Cuando intenta elegir descuentos incluidos,
- Entonces el sistema no lo permite e indica que esa opción exige descuentos discriminados.

### Escenario 10: Descuentos discriminados

- Dado el ítem 1 del escenario 1,
- Cuando el EC elige descuentos discriminados,
- Entonces el informe muestra 100.000,00, el descuento general de 3 % (−3.000,00), el descuento del ítem de 10 % (−9.700,00) y el total de **87.300,00**.

### Escenario 11: Descuentos incluidos

- Dado el mismo ítem 1,
- Cuando el EC elige descuentos incluidos,
- Entonces el informe muestra sólo el precio unitario y total de 87.300,00, sin mencionar los descuentos.

### Escenario 12: Nunca costos internos

- Dado cualquier combinación de opciones,
- Cuando el EC genera el informe,
- Entonces el informe no contiene material, horas, costo hora, procesos tercerizados ni proveedores.

### Escenario 13: Moneda y redondeo

- Dado una cotización en dólares,
- Cuando el EC genera el informe,
- Entonces los importes se expresan en esa moneda con dos decimales,
  - Y el total de cada ítem es el precio unitario por la cantidad.

### Escenario 14: Cotización en Borrador

- Dado una cotización en Borrador,
- Cuando el EC intenta generar el informe,
- Entonces el sistema no lo permite.

### Escenario 15: Informe tras modificar la cotización

- Dado una cotización modificada y re-emitida con nuevos precios y un nuevo vencimiento,
- Cuando el EC genera el informe,
- Entonces el informe refleja los datos vigentes.

### Escenario 16: Falla al generar

- Dado que el sistema no pudo generar el PDF,
- Cuando el EC lo solicita,
- Entonces informa la situación y permite reintentar,
  - Y la cotización no cambia.

### Escenario 17: Acceso restringido

- Dado un usuario sin rol Encargado de Cotización,
- Cuando intenta generar el informe,
- Entonces el sistema no se lo permite.
