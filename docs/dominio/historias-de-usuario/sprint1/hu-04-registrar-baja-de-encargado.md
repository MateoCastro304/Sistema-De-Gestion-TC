# HU-04 — Registrar Baja de Encargado (CU-04)

**Jira:** DTC-102 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero dar de baja lógicamente a un encargado que ya no es contacto de la fábrica,
- Para evitar que se le envíen informes de cotización, sin perder la trazabilidad de las solicitudes que registró.

## Escenarios

### Escenario 1: Baja exitosa

- Dado que el encargado "Juan Pérez" ya no trabaja en la fábrica y no es contacto principal,
- Cuando el ERP selecciona "Dar de baja", indica si quiere el motivo y confirma,
- Entonces el sistema cambia su estado a _Inactivo_,
  - Y deja de ofrecerlo como destinatario en el envío de informes,
  - Y las solicitudes de cotización que registró conservan la referencia a su nombre,
  - Y registra la fecha, el motivo (si lo indicó) y el usuario de la baja.
- Un encargado dado de baja por separado no se reactiva: solo vuelven los que se dieron de baja junto con su fábrica, cuando esta se reactiva (fix de fábricas, escenario 18).

### Escenario 2: Baja masiva por baja de la fábrica

- Dado que se dio de baja la fábrica "CorBlock",
- Cuando se ejecuta esa baja,
- Entonces el sistema da de baja lógicamente a todos sus encargados activos en la misma operación, con la misma fecha y el motivo "fábrica dada de baja".
