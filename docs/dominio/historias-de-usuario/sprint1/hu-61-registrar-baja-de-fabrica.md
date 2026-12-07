# HU-61 — Registrar Baja de Fábrica (CU-61)

**Jira:** DTC-98 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero dar de baja lógicamente una fábrica con la que ya no se opera,
- Para evitar que se le registren nuevas solicitudes, conservando todo su historial de cotizaciones y trabajos.

## Escenarios

### Escenario 1: Baja exitosa

- Dado que la fábrica "CorBlock" no tiene cotizaciones vigentes ni órdenes de trabajo en estado no final,
- Cuando el ERP selecciona "Dar de baja", indica, si quiere, el motivo y confirma,
- Entonces el sistema cambia el estado a _Inactiva_,
  - Y da de baja lógicamente a sus encargados asociados, con la fecha y el usuario de la baja,
  - Y la fábrica deja de aparecer en el selector de "Registrar Solicitud de Cotización",
  - Y su historial permanece consultable.

### Escenario 2: Fábrica con trabajos en curso

> Desde el Sprint 3 el bloqueo alcanza a las cotizaciones que no están en un estado final (borrador o cotizada). El bloqueo por órdenes de trabajo queda para cuando existan (fix de fábricas, escenario 19).

- Dado que la fábrica tiene 2 órdenes de trabajo en estado "En construcción" y 1 cotización vigente,
- Cuando el ERP intenta darla de baja,
- Entonces el sistema rechaza la operación e informa "No es posible dar de baja el cliente: tiene 1 cotización vigente y 2 órdenes de trabajo en curso",
  - Y ofrece el listado de los registros que bloquean la baja.

### Escenario 3: Fábrica con trabajos entregados pero no facturados

> Pendiente hasta que existan las órdenes de trabajo.

- Dado que la fábrica tiene órdenes de trabajo entregadas pendientes de facturación,
- Cuando el ERP intenta darla de baja,
- Entonces el sistema advierte la situación y exige confirmación explícita,
  - Y si se confirma, la baja se registra pero las OT pendientes siguen habilitadas para registrar su facturación.

### Escenario 4: Reactivación

> Desde el Sprint 3 la fábrica no se reactiva desde su ficha: se reactiva al registrarla de nuevo con el mismo CUIT, junto con los encargados que se dieron de baja con ella (fix de fábricas, escenario 18).

- Dado que la fábrica "CorBlock" está inactiva y vuelve a solicitar un trabajo,
- Cuando el ERP selecciona "Reactivar" desde su ficha,
- Entonces el sistema restituye el estado _Activa_ conservando su código, su historial y su numeración de piezas,
  - Y solicita revisar las formas de pago y los encargados antes de operar.
