# HU-36 — Registrar Baja de Proveedores (CU-36)

**Jira:** DTC-109 · **Sprint:** 1

## Historia de usuario

- Como Administrativo,
- Quiero dar de baja lógicamente un proveedor con el que ya no se opera,
- Para que deje de ofrecerse en las nuevas cotizaciones, conservando su participación en el historial de cotizaciones y trabajos.

## Escenarios

### Escenario 1: Baja exitosa

- Dado que el proveedor no está preseleccionado en cotizaciones vigentes ni asignado a órdenes de trabajo en curso,
- Cuando el Administrativo selecciona "Dar de baja" y confirma,
- Entonces el sistema cambia su estado a _Inactivo_,
  - Y deja de ofrecerse en los selectores de cotización,
  - Y su historial de operaciones permanece consultable.

### Escenario 2: Proveedor asignado a una orden de trabajo en curso

- Dado que existen 2 órdenes de trabajo en estado "Pendiente de compra de material" cuyo material debía comprarse a ese proveedor,
- Cuando el Administrativo intenta darlo de baja,
- Entonces el sistema rechaza la operación e informa "No es posible dar de baja el proveedor: tiene 2 órdenes de trabajo en curso asignadas",
  - Y ofrece el listado de esas órdenes para que el Jefe de Taller reasigne el proveedor.

### Escenario 3: Proveedor preseleccionado en cotizaciones vigentes

- Dado que el proveedor figura en 3 cotizaciones en estado "Cotizada" aún dentro de su plazo de validez,
- Cuando el Administrativo intenta darlo de baja,
- Entonces el sistema advierte la situación y exige confirmación explícita,
  - Y al confirmar, las cotizaciones conservan el precio calculado con ese proveedor,
  - Y si alguna se adjudica, el sistema solicita al Jefe de Taller seleccionar un proveedor alternativo sin modificar el precio al cliente.

### Escenario 4: Reactivación

- Dado que el proveedor está inactivo y vuelve a operarse con él,
- Cuando el Administrativo selecciona "Reactivar" desde su ficha,
- Entonces el sistema restituye el estado _Activo_ conservando sus tipos y su historial,
