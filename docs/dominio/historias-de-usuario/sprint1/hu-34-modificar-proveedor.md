# HU-34 — Modificar Proveedor (CU-34)

**Jira:** DTC-110 · **Sprint:** 1

## Historia de usuario

- Como Administrativo,
- Quiero actualizar los datos de un proveedor existente,
- Para mantener vigentes sus datos de contacto y los rubros que efectivamente provee.

## Escenarios

### Escenario 1: Modificación exitosa de datos de contacto

- Dado que el proveedor cambió de teléfon
- Cuando el Administrativo edita el campo y guarda,
- Entonces el sistema actualiza el registro,

### Escenario 2: Incorporación de un nuevo tipo

- Dado que un proveedor de materiales comenzó a ofrecer tratamiento térmico,
- Cuando el Administrativo le agrega el tipo "Tratamientos térmicos" y guarda,
- Entonces el sistema actualiza su clasificación,
  - Y el proveedor pasa a ofrecerse también al cargar procesos tercerizados en las nuevas cotizaciones.

### Escenario 3: Quitar un tipo en uso

- Dado que el proveedor está preseleccionado como proveedor de material en 2 cotizaciones vigentes,
- Cuando el Administrativo intenta quitarle el tipo "Materiales",
- Entonces el sistema advierte que existen cotizaciones vigentes que lo referencian con ese tipo,
  - Y exige confirmación explícita,
  - Y al confirmar, las cotizaciones ya emitidas conservan el proveedor registrado sin alteración.
