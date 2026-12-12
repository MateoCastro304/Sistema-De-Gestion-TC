# HU-44 — Registrar Baja de Rubro (CU-44)

**Jira:** DTC-99 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero dar de baja lógicamente un rubro que ya no se utiliza,
- Para mantener limpio el catálogo sin perder la información histórica de facturación asociada a él.

## Escenarios

### Escenario 1: Baja exitosa

- Dado que el rubro "Textil" no tiene ninguna fábrica activa asociada,
- Cuando el ERP selecciona "Dar de baja" y confirma la operación,
- Entonces el sistema cambia su estado a _Inactivo_,
  - Y el rubro deja de ofrecerse en el selector del alta de fábricas,
  - Y sigue disponible para los reportes históricos por rubro.

### Escenario 2: Rubro con fábricas activas asociadas

- Dado que el rubro "Autopartes" tiene 4 fábricas activas asociadas,
- Cuando el ERP intenta darlo de baja,
- Entonces el sistema muestra el mensaje "No es posible dar de baja el rubro: existen 4 fábricas activas asociadas. Reasignelas antes de continuar",
  - Y ofrece el listado de esas fábricas,
  - Y no modifica el estado del rubro.

### Escenario 3: Cancelación de la baja

- Dado que el sistema solicita confirmación de la baja,
- Cuando el ERP selecciona "Cancelar",
- Entonces el rubro permanece en estado _Activo_ y no se registra ninguna operación.
