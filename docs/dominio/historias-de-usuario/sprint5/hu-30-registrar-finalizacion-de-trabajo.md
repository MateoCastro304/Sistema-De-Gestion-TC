# HU-30 — Registrar Finalización de Trabajo (CU-30)

**Jira:** DTC-16 · **Sprint:** 5

## Historia de usuario

- Como Jefe de Taller,
- Quiero cargar la hoja de ruta completada y el material utilizado al terminar un trabajo,
- Para cerrar la producción y conocer cuánto se apartó de lo cotizado.

## Escenarios

### Escenario 1: Finalización completa

- Dado una OT En Construcción con torneado cotizado en 8,00 h y 43,16 kg de material, de los que se compraron 50,00 kg,
- Cuando el Jefe de Taller carga la fecha, el responsable, 10,00 h totales, 45,00 kg utilizados y el cierre de la hoja de ruta, y confirma,
- Entonces la OT pasa a **Finalizado**,
  - Y quedan registrados la ejecución de cada proceso, el material utilizado, el cierre y los desvíos, con usuario, fecha y hora.

### Escenario 2: Datos de cada proceso

- Dado una OT con procesos del ítem y de sus componentes, incluido el pintado,
- Cuando el Jefe de Taller elige registrar la finalización,
- Entonces el sistema muestra cada proceso en su orden, con sus horas planificadas totales,
  - Y solicita los mismos datos que la hoja impresa: fecha, responsable, horas de inicio y de final (opcionales), horas totales para todas las unidades y observaciones.

### Escenario 3: Cálculo de las horas totales

- Dado un proceso sin horas totales cargadas,
- Cuando el Jefe de Taller ingresa inicio 08:00 y final 12:30,
- Entonces el sistema completa **4,50 h** totales, que puede modificar.

### Escenario 4: Horas de inicio y final inválidas

- Dado un proceso,
- Cuando el Jefe de Taller carga sólo una de las dos horas, o una hora final que no es posterior a la de inicio,
- Entonces el sistema señala el error y no finaliza la OT.

### Escenario 5: Cierre de la hoja de ruta

- Dado una OT de 4 unidades,
- Cuando el Jefe de Taller registra la finalización,
- Entonces el sistema muestra la cantidad inicial y solicita la cantidad realizada, proponiendo 4, y si hubo retrabajos, ambos obligatorios, y el motivo del retraso,
  - Y al finalizar los anota en el historial de la OT.

### Escenario 6: Cantidad realizada

- Dado una OT de 4 unidades,
- Cuando el Jefe de Taller ingresa 3 unidades realizadas,
- Entonces el sistema lo acepta y lo anota en el historial,
  - Y si ingresa 5, señala el error y no finaliza la OT.

### Escenario 7: Motivo del retraso

- Dado una OT cuya fecha de entrega pactada ya pasó o que está marcada como demorada,
- Cuando el Jefe de Taller intenta finalizarla sin indicar el motivo del retraso,
- Entonces el sistema lo solicita y no finaliza la OT,
  - Y en las demás OT el motivo es opcional.

### Escenario 8: Desvío de horas

- Dado un torneado cotizado en 8,00 h con un costo hora de 1.500,00,
- Cuando se finaliza con 10,00 h reales,
- Entonces el desvío es de **2,00 h** y **3.000,00**,
  - Y usa el costo hora cotizado aunque el catálogo haya aumentado.

### Escenario 9: Desvíos de material

- Dado un material cotizado en 43,16 kg y 172.640,00, comprado en 50,00 kg por 200.000,00,
- Cuando se finaliza con 45,00 kg utilizados,
- Entonces el desvío técnico es de **1,84 kg** y el económico, de **27.360,00**.

### Escenario 10: Desvío económico total

- Dado los desvíos de los dos escenarios anteriores y un tratamiento térmico cotizado en 30.000,00 y contratado en 32.000,00,
- Cuando se finaliza el trabajo,
- Entonces el desvío económico total es de **32.360,00**.

### Escenario 11: Información visible para el Jefe de Taller

- Dado que el Jefe de Taller finalizó el trabajo,
- Cuando el sistema muestra los desvíos,
- Entonces ve los de horas en cantidad y los de material, tercerizados, pintura y repuestos en cantidad y en importe,
  - Y no ve el importe del desvío de horas ni el desvío económico total, que tampoco viajan en la respuesta del servidor.

### Escenario 12: Información visible para el Encargado de Recepción

- Dado una OT finalizada,
- Cuando el Encargado de Recepción abre su detalle,
- Entonces ve todos los desvíos en cantidad y en importe, incluido el de horas,
  - Y el desvío económico total, en importe y como porcentaje del costo cotizado.

### Escenario 13: Proceso no realizado

- Dado un proceso cotizado en 8,00 h que no se hizo,
- Cuando el Jefe de Taller lo marca como no realizado e ingresa una observación,
- Entonces el sistema no solicita fecha, responsable ni horas, registra 0,00 h reales y un desvío de **−8,00 h**,
  - Y si falta la observación no permite continuar.

### Escenario 14: Proceso no planificado

- Dado que se hizo un fresado de 3,00 h que no estaba cotizado, con un precio hora vigente de 1.557,00,
- Cuando el Jefe de Taller lo agrega con su pieza, fecha, responsable y horas totales, y finaliza,
- Entonces el desvío de ese proceso es de 3,00 h y **4.671,00**,
  - Y queda anotado en el historial de la OT.

### Escenario 15: Proceso no cotizado en una cotización en dólares

- Dado el mismo fresado en una cotización en dólares y un dólar de 1.100,00,
- Cuando se finaliza el trabajo,
- Entonces el sistema expresa su desvío en **USD 4,25**.

### Escenario 16: Responsable no registrado

- Dado que quien hizo el proceso no figura como empleado activo,
- Cuando el Jefe de Taller busca al responsable,
- Entonces el sistema informa que debe registrarlo el Administrador del Sistema (CU-45),
  - Y permite guardar el avance.

### Escenario 17: Datos inválidos

- Dado un proceso realizado sin fecha, con una fecha posterior a la del día, sin responsable o con horas totales menores o iguales a 0, un material utilizado negativo o un valor con más de dos decimales,
- Cuando el Jefe de Taller continúa,
- Entonces el sistema señala los campos con error y no finaliza la OT.

### Escenario 18: Material utilizado mayor al comprado

- Dado una OT con 50,00 kg comprados,
- Cuando el Jefe de Taller ingresa 55,00 kg utilizados,
- Entonces el sistema informa que falta registrar una compra y ofrece hacerlo (CU-25),
  - Y no permite finalizar con ese valor.

### Escenario 19: Contrataciones pendientes

- Dado una OT con un tratamiento térmico cotizado y sin contratación registrada,
- Cuando el Jefe de Taller va a finalizar,
- Entonces el sistema lista lo pendiente y advierte que el desvío quedará parcial,
  - Y permite registrarlo (CU-63) o finalizar igual.

### Escenario 20: Costo registrado después de finalizar

- Dado una OT Finalizado con el desvío parcial,
- Cuando se registra el costo real que faltaba (CU-63),
- Entonces el sistema recalcula el desvío y la OT conserva su estado.

### Escenario 21: Guardar el avance

- Dado que el Jefe de Taller cargó parte de la hoja de ruta,
- Cuando guarda el avance y sale,
- Entonces la OT permanece En Construcción,
  - Y al volver a entrar los datos cargados siguen ahí.

### Escenario 22: Trabajo demorado

- Dado una OT marcada como demorada,
- Cuando se finaliza,
- Entonces pasa a Finalizado y conserva la marca.

### Escenario 23: Hoja de ruta completada

- Dado una OT en Finalizado, Entregado o Facturado,
- Cuando el Jefe de Taller o el Encargado de Recepción abre su detalle,
- Entonces el sistema ofrece ver, imprimir o descargar en PDF la hoja de ruta con lo registrado: fechas, responsables, observaciones, horas, cantidad realizada, retrabajos y motivo del retraso,
  - Y sin importes.

### Escenario 24: No confirmar

- Dado que el Jefe de Taller está viendo el resumen,
- Cuando no confirma,
- Entonces la OT permanece En Construcción y puede corregir los datos.

### Escenario 25: Disponibilidad según el estado

- Dado una OT en cualquier estado distinto de En Construcción,
- Cuando el Jefe de Taller abre su detalle,
- Entonces el sistema no ofrece registrar la finalización.

### Escenario 26: Falla al registrar

- Dado que ocurre un error al registrar las ejecuciones, los desvíos o el estado,
- Cuando el sistema procesa la confirmación,
- Entonces deshace todos los cambios y la OT permanece En Construcción,
  - Y conserva los datos cargados para reintentar.

### Escenario 27: Acceso restringido

- Dado un usuario sin rol Jefe de Taller,
- Cuando intenta finalizar un trabajo,
- Entonces el sistema no se lo permite.
