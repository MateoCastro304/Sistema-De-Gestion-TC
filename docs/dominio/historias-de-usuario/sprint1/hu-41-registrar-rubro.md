# HU-41 — Registrar Rubro (CU-41)

**Jira:** DTC-93 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero dar de alta un nuevo rubro,
- Para poder clasificar a las fábricas por sector y obtener luego el reporte anual de facturación por rubro.

## Escenarios

### Escenario 1: Alta exitosa

- Dado que el ERP se encuentra en la pantalla "Administrar Rubros",
- Cuando selecciona "+ Nuevo rubro" e ingresa el nombre "Autopartes",
  - Y hace clic en "Confirmar",
- Entonces el sistema registra el rubro en estado _Activo_,
  - Y muestra el mensaje "Rubro registrado correctamente",
  - Y el rubro queda disponible en el selector de rubros del alta de fábricas.

### Escenario 2: Nombre duplicado

- Dado que ya existe un rubro registrado con el nombre "Autopartes",
- Cuando el ERP intenta registrar el rubro "autopartes",
- Entonces el sistema muestra el error "Ya existe un rubro con ese nombre",
  - Y no registra el nuevo rubro.

### Escenario 3: Nombre vacío o inválido

- Dado que el ERP dejó el campo nombre vacío (o ingresó menos de 3 caracteres),
- Cuando hace clic en "Confirmar",
- Entonces el sistema señala el campo pendiente y solicita completarlo,
  - Y no registra el rubro.

### Escenario 4: Reactivación de un rubro dado de baja

- Dado que existe un rubro "Petrolera" en estado _Inactivo_,
- Cuando el ERP intenta registrar un rubro con ese mismo nombre,
- Entonces el sistema informa que el rubro existe pero está dado de baja,
  - Y ofrece la opción "Reactivar" en lugar de crear un duplicado.
