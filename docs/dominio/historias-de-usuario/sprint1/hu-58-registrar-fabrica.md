# HU-58 — Registrar Fábrica (CU-58)

**Jira:** DTC-92 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero dar de alta una fábrica cliente con sus datos comerciales, su rubro y sus formas de pago,
- Para poder registrar solicitudes de cotización a su nombre y contar, al cotizar, con la información comercial que condiciona el presupuesto.

## Escenarios

### Escenario 1: Alta exitosa

- Dado que el ERP se encuentra en la pantalla "Registrar Fábrica",
- Cuando completa razón social ("EDASA S.A."), CUIT, código de fábrica ("EDA"), dirección, rubro ("Autopartes") y al menos una forma de pago ("Cuenta corriente 30 días"),
  - Y hace clic en "Confirmar",
- Entonces el sistema registra la fábrica en estado _Activa_,
  - Y muestra el mensaje "Fábrica registrada correctamente",
  - Y ofrece continuar con el alta de sus encargados (HU-E1).

### Escenario 2: CUIT o código de fábrica duplicado

- Dado que ya existe una fábrica registrada con el CUIT ingresado (o con el código "EDA"),
- Cuando el ERP confirma el alta,
- Entonces el sistema muestra el error "Ya existe una fábrica registrada con ese CUIT / código" indicando cuál,
  - Y no registra el duplicado.

### Escenario 3: Datos obligatorios incompletos o inválidos

- Dado que el ERP omitió el rubro o ingresó un CUIT con dígito verificador inválido o un mail con formato incorrecto,
- Cuando hace clic en "Confirmar",
- Entonces el sistema señala cada campo con su error específico,
  - Y no registra la fábrica.

### Escenario 4: Alta de un rubro no existente durante la carga

- Dado que el rubro de la nueva fábrica no está en el catálogo,
- Cuando el ERP selecciona "+ Nuevo rubro" desde el propio selector,
- Entonces el sistema invoca el CU-41 (Registrar Rubro) sin perder los datos ya cargados,
  - Y al finalizar retorna al formulario con el nuevo rubro seleccionado.
