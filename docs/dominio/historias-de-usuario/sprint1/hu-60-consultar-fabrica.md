# HU-60 — Consultar Fábrica (CU-60)

**Jira:** DTC-97 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Cotización,
- Quiero consultar la ficha de una fábrica con sus datos comerciales, encargados.
- Para disponer de todo el contexto del cliente al momento de cotizar.

## Escenarios

### Escenario 1: Consulta con filtros

- Dado que el EC ingresa al módulo "Clientes",
- Cuando filtra por rubro "Autopartes",
- Entonces el sistema muestra las fábricas que cumplen el criterio, mostrando CUIT, rubro, código, y cantidad de encargados.

### Escenario 2: Detalle de la ficha de la fábrica

- Dado que el EC selecciona la fábrica "EDASA S.A.",
- Cuando abre su detalle,
- Entonces el sistema muestra sus datos generales, sus formas de pago vigentes, sus encargados activos.

### Escenario 3: Acceso denegado al Jefe de Taller

- Dado que un usuario con rol JT intenta acceder al módulo de clientes,
- Cuando solicita la pantalla,
- Entonces el sistema deniega el acceso e informa que el rol no tiene permisos sobre ese módulo.
