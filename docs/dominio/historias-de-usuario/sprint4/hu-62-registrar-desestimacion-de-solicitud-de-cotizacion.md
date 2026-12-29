# HU-62 — Registrar Desestimación de Solicitud de Cotización (CU-62)

**Jira:** DTC-231 · **Sprint:** 4

## Historia de usuario

- Como Encargado de Cotización,
- Quiero registrar que una solicitud terminó sin trabajo, indicando el motivo,
- Para cerrar las solicitudes que no prosperaron y que quede registro de la demanda perdida.

## Escenarios

### Escenario 1: Desestimar una solicitud Pendiente

- Dado que la solicitud COT-123 está Pendiente y sin cotizaciones,
- Cuando el EC selecciona desestimar, ingresa el motivo "El cliente canceló el pedido" y confirma,
- Entonces la solicitud pasa a **Desestimada**,
  - Y registra la fecha y hora, el motivo y el EC responsable.

### Escenario 2: Desestimar una solicitud En cotización con borradores

- Dado que COT-123 está En cotización con el borrador COT-123-1 y la cotización vencida COT-123-2,
- Cuando el EC la desestima y confirma,
- Entonces se elimina el borrador COT-123-1,
  - Y COT-123-2 permanece Vencido,
  - Y la solicitud pasa a Desestimada.

### Escenario 3: Piezas de los borradores

- Dado un borrador cuyo ítem usa una pieza que sólo existe por ese ítem y otra que figura en un ítem de otra cotización,
- Cuando el EC desestima la solicitud,
- Entonces se elimina la primera pieza y se conserva la segunda.

### Escenario 4: Cotización vigente que impide desestimar

- Dado que la solicitud tiene la cotización COT-123-2 en estado Cotizado vigente,
- Cuando el EC intenta desestimarla,
- Entonces el sistema no lo permite e informa qué cotizaciones lo impiden,
  - Y que la solicitud podrá cerrarse cuando venzan.

### Escenario 5: Cotización adjudicada que impide desestimar

- Dado que COT-123-1 está Adjudicado y COT-123-2 está Cotizado vigente,
- Cuando el EC intenta desestimar la solicitud,
- Entonces el sistema no lo permite e informa el motivo.

### Escenario 6: Cotizaciones vencidas

- Dado que todas las cotizaciones de la solicitud están Vencido,
- Cuando el EC la desestima,
- Entonces el sistema lo permite.

### Escenario 7: Motivo obligatorio

- Dado que el EC no ingresó el motivo,
- Cuando intenta continuar,
- Entonces el sistema marca el campo y no desestima la solicitud.

### Escenario 8: Advertencia y confirmación

- Dado que el EC ingresó el motivo,
- Cuando el sistema solicita confirmar,
- Entonces advierte que la desestimación es definitiva, que la solicitud no admitirá nuevas cotizaciones y qué borradores se eliminarán,
  - Y desestima sólo si el EC confirma.

### Escenario 9: No confirmar

- Dado que el EC no confirma,
- Cuando sale de la pantalla,
- Entonces la solicitud no cambia y sus borradores se conservan.

### Escenario 10: Falla al registrar

- Dado que ocurre un error al desestimar,
- Cuando el sistema procesa la confirmación,
- Entonces deshace todos los cambios,
  - Y la solicitud y sus borradores quedan como estaban,
  - Y permite reintentar.

### Escenario 11: Estado final

- Dado una solicitud Desestimada,
- Cuando el EC visualiza su detalle,
- Entonces el sistema no ofrece cotizarla ni crear una nueva cotización,
  - Y un nuevo pedido del cliente se registra como una nueva solicitud.

### Escenario 12: Opción disponible según el estado

- Dado una solicitud Concretada o Desestimada,
- Cuando el EC abre su detalle,
- Entonces el sistema no ofrece la opción de desestimar.

### Escenario 13: Trazabilidad

- Dado una solicitud desestimada,
- Cuando se consulta su historial,
- Entonces figura el cambio de estado con el usuario, la fecha y hora y el motivo.

### Escenario 14: Acceso restringido

- Dado un usuario sin rol Encargado de Cotización,
- Cuando intenta desestimar una solicitud,
- Entonces el sistema no se lo permite.
