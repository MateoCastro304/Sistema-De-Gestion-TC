# HU-17 — Registrar Ítem a partir de Cotización Anterior (CU-17)

**Jira:** DTC-5 · **Sprint:** 4

## Historia de usuario

- Como Encargado de Cotización,
- Quiero reutilizar los datos de una cotización anterior de una pieza al cargar un ítem nuevo,
- Para no volver a cargar a mano material, procesos y repuestos que ya cotizamos.

## Escenarios

### Escenario 1: Usar la cotización anterior de la misma pieza

- Dado que el EC está cargando un ítem de la pieza P-450 revisión B y existe la cotización COT-98-2, emitida, con un ítem de esa pieza,
- Cuando selecciona esa cotización como base,
- Entonces el sistema precarga el material, los procesos propios, los procesos tercerizados, la pintura y los repuestos del ítem anterior,
  - Y el EC puede modificar cada dato precargado.

### Escenario 2: Base de otra revisión o variante

- Dado que el EC cotiza P-450 revisión B y la base es un ítem de P-450 revisión A,
- Cuando confirma el ítem,
- Entonces el ítem queda vinculado a la pieza P-450 revisión B,
  - Y no a la pieza de la cotización base,
  - Y lo mismo ocurre si la base es otra variante del mismo número de plano.

### Escenario 3: Conjunto con componentes

- Dado que la base es un conjunto con componentes y subcomponentes,
- Cuando el EC la selecciona,
- Entonces el sistema precarga todos sus componentes, en todos los niveles, con su cantidad por conjunto,
  - Y calcula las cantidades efectivas según la cantidad del ítem nuevo.

### Escenario 4: Importes tal como se cotizaron

- Dado que la base tiene un proceso propio con costo hora 20.000 y el catálogo hoy propone 25.000,
- Cuando el EC la usa como base,
- Entonces el sistema precarga 20.000 sin actualizarlo,
  - Y informa que los importes precargados deben revisarse.

### Escenario 5: Cantidad y plazo no se copian

- Dado una base de 5 ejes con costos de lote de 15.000 y costos por unidad de 10.000,
- Cuando el EC la usa como base e ingresa una cantidad de 10,
- Entonces el sistema solicita la cantidad y el plazo de entrega sin precargarlos,
  - Y calcula el costo total en 15.000 + 10 × 10.000 = **115.000**,
  - Y advierte que deben revisarse los costos de lote (material, tercerizados e insumo de pintura).

### Escenario 6: Modificar lo precargado

- Dado un ítem con datos precargados,
- Cuando el EC modifica o elimina procesos y confirma el ítem,
- Entonces el ítem nuevo queda con los cambios,
  - Y la cotización base no se modifica.

### Escenario 7: Se copian los costos cotizados, no los reales

- Dado que la base fue adjudicada y su trabajo finalizó con desvío,
- Cuando el EC la usa como base,
- Entonces el sistema precarga los importes cotizados,
  - Y no los costos reales, las compras ni los desvíos del trabajo.

### Escenario 8: Sólo cotizaciones emitidas de la misma fábrica

- Dado que la pieza figura en un Borrador y en una cotización de otra fábrica,
- Cuando el EC elige la cotización base,
- Entonces el sistema no ofrece el borrador ni la cotización de la otra fábrica.

### Escenario 9: Desde el historial

- Dado que el EC consultó el historial de la pieza (DTC-4),
- Cuando selecciona una cotización y elige "Usar como base",
- Entonces el sistema vuelve a la carga del ítem con los datos precargados.

### Escenario 10: Sin base

- Dado que el EC está cargando un ítem,
- Cuando decide no usar ninguna cotización anterior,
- Entonces el sistema continúa la carga sin precarga.

### Escenario 11: Cancelar el ítem

- Dado un ítem con datos precargados que el EC no confirmó,
- Cuando cancela,
- Entonces no se registra el ítem ni la pieza.

### Escenario 12: Material o proveedor dado de baja

- Dado que la base usa un material o un proveedor que fue dado de baja,
- Cuando el EC la usa como base,
- Entonces el sistema lo señala,
  - Y solicita elegir otro antes de confirmar el ítem.

### Escenario 13: Base en otra moneda

- Dado que la base estaba en dólares y la cotización actual está en pesos,
- Cuando el EC la usa como base,
- Entonces el sistema indica la moneda y el valor del dólar de la base,
  - Y advierte que los importes no están convertidos y que el EC debe convertirlos con el valor del dólar de la cotización.
