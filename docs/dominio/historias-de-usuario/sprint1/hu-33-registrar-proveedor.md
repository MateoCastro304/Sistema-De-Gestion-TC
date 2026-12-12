# HU-33 — Registrar Proveedor (CU-33)

**Jira:** DTC-107 · **Sprint:** 1

## Historia de usuario

- Como Administrativo,
- Quiero dar de alta un proveedor de materiales, servicios tercerizados, repuestos o pintura con sus datos comerciales,
- Para que el Encargado de Cotización pueda preseleccionarlo al presupuestar y el Jefe de Taller pueda comprarle una vez adjudicado el trabajo.

## Escenarios

### Escenario 1: Alta exitosa

- Dado que el Administrativo se encuentra en la pantalla "Registrar Proveedor",
- Cuando completa razón social, CUIT, selecciona una tipo de proveedor y datos de contacto.
  - Y hace clic en "Confirmar",
- Entonces el sistema registra el proveedor en estado _Activo_,
  - Y muestra el mensaje "Proveedor registrado correctamente",
  - Y el proveedor queda disponible tanto en el selector de material como en el de procesos tercerizados de las nuevas cotizaciones.

### Escenario 2: Proveedor sin tipo asignado

- Dado que el Administrativo no seleccionó ningún tipo de proveedor,
- Cuando confirma el alta,
- Entonces el sistema informa que debe asignarse al menos un tipo,
  - Y no registra el proveedor, porque sin tipo no podría ofrecerse en ningún paso de la cotización.

### Escenario 3: CUIT o razón social duplicados

- Dado que ya existe un proveedor registrado con ese CUIT,
- Cuando el Administrativo confirma el alta,
- Entonces el sistema muestra el error "Ya existe un proveedor registrado con ese CUIT" indicando cuál,
  - Y ofrece consultarlo o reactivarlo si estuviera dado de baja.

### Escenario 4: Datos inválidos

- Dado que el Administrativo ingresó un mail con formato incorrecto o un CUIT con dígito verificador inválido,
- Cuando confirma el alta,
- Entonces el sistema señala cada campo con su error específico,
  - Y no registra el proveedor.
