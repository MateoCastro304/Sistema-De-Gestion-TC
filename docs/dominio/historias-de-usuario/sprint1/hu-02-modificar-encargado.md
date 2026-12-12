# HU-02 — Modificar Encargado (CU-02)

**Jira:** DTC-101 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero actualizar los datos de un encargado,
- Para mantener vigentes los canales de comunicación con el cliente y evitar que los informes se envíen a destinatarios equivocados.

## Escenarios

### Escenario 1: Modificación exitosa

- Dado que el encargado "Juan Pérez" cambió de mail,
- Cuando el ERP edita el campo y guarda,
- Entonces el sistema actualiza el registro y lo asienta en el historial,
  - Y los envíos futuros utilizan el nuevo mail.

### Escenario 2: Datos inválidos

- Dado que el ERP ingresa un mail con formato incorrecto,
- Cuando guarda,
- Entonces el sistema señala el error y conserva el valor anterior.
