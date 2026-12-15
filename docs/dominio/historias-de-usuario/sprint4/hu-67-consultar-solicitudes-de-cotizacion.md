# HU-67 — Consultar Solicitudes de Cotización (CU-67)

**Jira:** DTC-252 · **Sprint:** 4

## Historia de usuario

- Como Encargado de Cotización o Encargado de Recepción,
- Quiero consultar las solicitudes de cotización, buscarlas y ver su detalle,
- Para conocer su situación y acceder desde ahí a las acciones que admite cada una.

## Escenarios

### Escenario 1: Consulta inicial

- Dado que existen solicitudes registradas,
- Cuando un usuario con rol EC o ERP abre la opción Solicitudes,
- Entonces el sistema las muestra paginadas, de la más reciente a la más antigua,
  - Y de cada una muestra: número, cliente (encargado y fábrica), descripción, fecha de solicitud, estado y encargado de cotización asignado.

### Escenario 2: Búsqueda por número

- Dado las solicitudes COT-123 y COT-124,
- Cuando el usuario busca "COT-123",
- Entonces el sistema muestra sólo COT-123.

### Escenario 3: Búsqueda por encargado, fábrica, pedido o descripción

- Dado que existen solicitudes de distintos encargados y fábricas,
- Cuando el usuario busca por el nombre de un encargado, por el de una fábrica, por un número de pedido o por una palabra de la descripción,
- Entonces el sistema muestra las solicitudes que contienen el texto en alguno de esos campos.

### Escenario 4: Búsqueda a medida que se escribe

- Dado una solicitud con la descripción "Eje de transmisión",
- Cuando el usuario escribe "EJE" o "transmision",
- Entonces el sistema la muestra, sin distinguir mayúsculas ni acentos,
  - Y actualiza la lista a medida que se escribe.

### Escenario 5: Sin resultados

- Dado que ninguna solicitud coincide con el texto,
- Cuando el usuario busca,
- Entonces el sistema informa que no hay solicitudes que coincidan y ofrece limpiar la búsqueda.

### Escenario 6: Sin solicitudes registradas

- Dado que no hay solicitudes registradas,
- Cuando el usuario abre Solicitudes,
- Entonces el sistema lo informa,
  - Y si es ERP, ofrece registrar la primera.

### Escenario 7: Paginación

- Dado más solicitudes que las de una página,
- Cuando el usuario avanza de página,
- Entonces el sistema mantiene el orden y la búsqueda aplicada.

### Escenario 8: Detalle de la solicitud

- Dado una solicitud de la lista,
- Cuando el usuario la selecciona,
- Entonces el sistema muestra: número, estado, fecha, número de pedido, encargado asignado y descripción,
  - Y los datos del cliente (encargado, contacto, fábrica y código, rubro, CUIT y condición de pago),
  - Y la documentación agrupada (PDF de la solicitud, planos, fotografías de pieza patrón y diseños 3D),
  - Y sus cotizaciones con número, estado, responsable, cantidad de ítems, precio final y fecha de vencimiento.

### Escenario 9: Solicitud sin documentación ni cotizaciones

- Dado una solicitud registrada sin archivos, sin número de pedido y sin cotizaciones,
- Cuando el usuario abre su detalle,
- Entonces el sistema indica que no tiene documentación, número de pedido ni cotizaciones.

### Escenario 10: Ver la documentación

- Dado una solicitud con un PDF, una fotografía y un diseño STEP,
- Cuando el usuario selecciona cada archivo,
- Entonces el sistema muestra el PDF y la fotografía en un visor,
  - Y descarga el STEP sin alterarlo.

### Escenario 11: Ver una cotización

- Dado el detalle de una solicitud con cotizaciones,
- Cuando el usuario selecciona una,
- Entonces el sistema abre el detalle de esa cotización.

### Escenario 12: Acciones del EC

- Dado una solicitud Pendiente o En cotización,
- Cuando el EC abre su detalle,
- Entonces el sistema ofrece "Cotizar" si no tiene cotizaciones, o "Nueva cotización" si ya tiene,
  - Y ofrece desestimarla.

### Escenario 13: Acciones del ERP

- Dado una solicitud Pendiente o En cotización,
- Cuando el ERP abre su detalle,
- Entonces el sistema ofrece modificarla,
  - Y no ofrece cotizarla ni desestimarla.

### Escenario 14: Solicitud Concretada

- Dado una solicitud Concretada,
- Cuando el usuario abre su detalle,
- Entonces el sistema indica que no admite nuevas cotizaciones,
  - Y no ofrece acciones sobre la solicitud.

### Escenario 15: Solicitud Desestimada

- Dado una solicitud Desestimada,
- Cuando el usuario abre su detalle,
- Entonces el sistema muestra la fecha, el usuario y el motivo de la desestimación,
  - Y no ofrece acciones sobre la solicitud.

### Escenario 16: Ver al encargado cliente

- Dado el detalle de una solicitud,
- Cuando el usuario selecciona al encargado cliente,
- Entonces el sistema muestra sus datos de cliente.

### Escenario 17: El EC sólo consulta

- Dado un usuario con rol EC,
- Cuando consulta las solicitudes,
- Entonces no puede registrarlas ni modificarlas.

### Escenario 18: Solicitudes asignadas a mí (a confirmar)

- Dado que hay solicitudes asignadas al EC "A" y al EC "B",
- Cuando el EC "A" abre Solicitudes,
- Entonces el sistema muestra por defecto las asignadas a él,
  - Y puede quitar el filtro para ver todas.

### Escenario 19: Aviso de cotizaciones vencidas (a confirmar)

- Dado que el parámetro es de 5 días y una solicitud En cotización tiene todas sus cotizaciones vencidas hace más de 5 días,
- Cuando el EC abre Solicitudes,
- Entonces el sistema la señala para que decida entre crear una nueva cotización o desestimarla,
  - Y no señala las que tienen una cotización vigente o en borrador, ni las vencidas hace 5 días o menos.

### Escenario 20: Tiempo de respuesta

- Dado el conjunto completo de solicitudes,
- Cuando el usuario consulta o busca,
- Entonces el sistema responde en no más de 3 segundos.

### Escenario 21: Acceso restringido

- Dado un usuario sin rol EC ni ERP (por ejemplo, el Jefe de Taller),
- Cuando intenta acceder a la consulta de solicitudes,
- Entonces el sistema no se lo permite.
