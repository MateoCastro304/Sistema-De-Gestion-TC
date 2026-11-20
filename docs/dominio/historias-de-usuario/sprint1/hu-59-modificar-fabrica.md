# HU-59 — Modificar Fábrica (CU-59)

**Jira:** DTC-96 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero actualizar los datos de una fábrica existente, en particular sus formas de pago,
- Para que las cotizaciones futuras se elaboren con la información comercial vigente.

## Escenarios

### Escenario 1: Cambio de forma de pago

- Dado que la fábrica pasó de "Cuenta corriente 30 días" a "Cuenta corriente 60 días",
- Cuando el ERP registra el cambio y confirma,
- Entonces el sistema actualiza la forma de pago de la fábrica

### Escenario 2: Cambio de rubro

- Dado que la fábrica estaba clasificada como "Metalúrgica" y corresponde a "Autopartes",
- Cuando el ERP modifica el rubro y confirma,
- Entonces el sistema actualiza la clasificación a partir de la fecha del cambio,
  - Y advierte que los reportes de facturación por rubro ya emitidos no se recalculan retroactivamente.
