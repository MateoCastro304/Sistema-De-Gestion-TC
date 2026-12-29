# HU-29 — Validar Plazo de Entrega de Trabajo (CU-29)

**Jira:** DTC-15 · **Sprint:** 4

## Historia de usuario

- Como Jefe de Taller,
- Quiero que el sistema marque cada día como demorados los trabajos que superaron su fecha de entrega pactada,
- Para detectar atrasos sin revisar las órdenes una por una.

## Escenarios

### Escenario 1: Se marca al superar la fecha

- Dado una OT En construcción con fecha de entrega pactada el lunes 21/12/2026,
- Cuando el control diario se ejecuta el martes 22/12/2026,
- Entonces la OT queda marcada como demorada.

### Escenario 2: No se marca el día de la fecha pactada

- Dado la misma OT,
- Cuando el control diario se ejecuta el lunes 21/12/2026,
- Entonces la OT no se marca.

### Escenario 3: El estado no cambia

- Dado OT demoradas en Pendiente de Compra de Material, Material Pedido, Pendiente de Construcción y En construcción,
- Cuando el control las marca,
- Entonces cada una conserva su estado,
  - Y continúa su avance normal.

### Escenario 4: Trabajos finalizados

- Dado OT en estado Finalizado, Entregado o Facturado con fecha pactada superada,
- Cuando se ejecuta el control,
- Entonces no se marcan.

### Escenario 5: Trabajos cancelados

- Dado una OT Cancelada con fecha pactada superada,
- Cuando se ejecuta el control,
- Entonces no se marca.

### Escenario 6: Ejecución repetida

- Dado una OT ya marcada como demorada,
- Cuando el control se ejecuta de nuevo,
- Entonces la OT sigue marcada y no se duplica ningún registro.

### Escenario 7: Varias órdenes

- Dado tres OT con fecha pactada superada y una vigente,
- Cuando se ejecuta el control,
- Entonces las tres quedan marcadas y la vigente no.

### Escenario 8: Control omitido

- Dado que el control no se ejecutó el 22/12/2026,
- Cuando se ejecuta el 23/12/2026,
- Entonces marca también las OT cuya fecha se superó el día anterior.

### Escenario 9: Falla en una orden

- Dado que el control falla al procesar una OT,
- Cuando continúa con las demás,
- Entonces las restantes se marcan correctamente,
  - Y la OT con falla se procesa en la siguiente ejecución.

### Escenario 10: Visible en la consulta

- Dado una OT marcada como demorada,
- Cuando el Jefe de Taller abre la consulta de órdenes de trabajo (DTC-7),
- Entonces la ve con la marca de demorada y cuenta en el indicador de demorados.
