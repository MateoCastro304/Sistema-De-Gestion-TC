# HU-01 — Registrar Encargado (CU-01)

**Jira:** DTC-91 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero registrar a las personas de contacto de una fábrica con su sector y sus datos de comunicación,
- Para poder identificar quién solicitó cada trabajo y enviarle el informe de cotización por mail o WhatsApp.

## Escenarios

### Escenario 1: Alta exitosa

- Dado que el ERP se encuentra en la ficha de la fábrica "EDASA S.A.",
- Cuando selecciona "+ Agregar encargado", ingresa nombre, apellido,  mail y teléfono.
  - Y confirma,
- Entonces el sistema registra el encargado asociado a esa fábrica en estado _Activo_,
  - Y lo ofrece como destinatario por defecto al enviar informes de cotización a ese cliente.

### Escenario 2: Mail duplicado dentro de la misma fábrica

- Dado que ya existe un encargado con el mail ingresado en esa fábrica,
- Cuando el ERP confirma el alta,
- Entonces el sistema muestra el error "Ya existe un encargado con ese correo en esta fábrica",
  - Y no registra el duplicado.

### Escenario 3: Sin datos de contacto

- Dado que el ERP no ingresó ni mail ni teléfono,
- Cuando confirma el alta,
- Entonces el sistema informa que debe registrarse al menos un medio de contacto (mail o WhatsApp),
  - Y no registra el encargado.
