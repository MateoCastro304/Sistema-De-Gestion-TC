# HU-27 — Registrar Inicio de Construcción de Trabajo (CU-27)

**Jira:** DTC-14 · **Sprint:** 5

## Historia de usuario

- Como Jefe de Taller,
- Quiero iniciar la construcción de una orden de trabajo y obtener su hoja de ruta,
- Para que el taller sepa qué procesos hacer y dónde anotar lo que hizo.

## Escenarios

### Escenario 1: Inicio de la construcción

- Dado una OT de 4 unidades en Pendiente de Construcción, con torneado cotizado en 2,00 h por unidad y pintado en 0,50 h por unidad,
- Cuando el Jefe de Taller confirma el inicio,
- Entonces la OT pasa a **En Construcción**,
  - Y su hoja de ruta contiene torneado con **8,00 h** y pintado con **2,00 h**,
  - Y el cambio de estado queda registrado con usuario, fecha y hora.

### Escenario 2: Procesos de los componentes

- Dado un conjunto con procesos propios y con los componentes Eje y Carcasa,
- Cuando el Jefe de Taller inicia la construcción,
- Entonces la hoja de ruta incluye los procesos del conjunto y los de cada componente, en su orden,
  - Y las horas de cada uno se calculan con su cantidad efectiva.

### Escenario 3: Vista previa sin importes

- Dado que el Jefe de Taller elige iniciar la construcción,
- Cuando el sistema muestra los procesos cotizados antes de confirmar,
- Entonces indica tipo, descripción y horas totales,
  - Y no muestra costo hora ni costo de mano de obra.

### Escenario 4: Observación inicial

- Dado que el Jefe de Taller está por confirmar el inicio,
- Cuando ingresa una observación inicial o la deja vacía,
- Entonces el sistema inicia la construcción en ambos casos,
  - Y si la ingresó, la observación sale impresa en la hoja de ruta y puede cambiarse después (CU-28).

### Escenario 5: Sin procesos cotizados

- Dado una OT cuyo ítem no tiene procesos propios ni pintado,
- Cuando el Jefe de Taller inicia la construcción,
- Entonces la OT pasa a En Construcción con la hoja de ruta vacía,
  - Y el sistema permite agregarle procesos (CU-28).

### Escenario 6: Hoja de ruta impresa

- Dado una OT En Construcción,
- Cuando el Jefe de Taller imprime su hoja de ruta o la descarga en PDF,
- Entonces el sistema genera un documento A4 apaisado, legible en blanco y negro, con el número de OT destacado, denominación, cliente, número de plano y revisión, material, observación inicial y cantidad inicial,
  - Y una tabla con los procesos en su orden y columnas en blanco para fecha, responsable, observaciones, horas de inicio, horas de final y horas totales,
  - Y filas vacías para agregar procesos a mano,
  - Y espacios para el total de horas, la cantidad realizada, si hubo retrabajos y el motivo del retraso,
  - Y sin importes.

### Escenario 7: Imprimir más tarde

- Dado que el Jefe de Taller inició la construcción sin imprimir,
- Cuando vuelve al detalle de la OT,
- Entonces el sistema permite imprimir la hoja de ruta.

### Escenario 8: Modificar antes de imprimir

- Dado que la hoja de ruta recién se generó,
- Cuando el Jefe de Taller la modifica (CU-28) y la imprime,
- Entonces la impresión contiene los cambios.

### Escenario 9: La cotización no cambia

- Dado una hoja de ruta generada a partir de los procesos cotizados,
- Cuando se modifica esa hoja de ruta,
- Entonces los procesos y las horas de la cotización quedan iguales.

### Escenario 10: No confirmar

- Dado que el Jefe de Taller está viendo los procesos,
- Cuando no confirma el inicio,
- Entonces la OT permanece en Pendiente de Construcción y no se genera la hoja de ruta.

### Escenario 11: Disponibilidad según el estado

- Dado una OT en cualquier estado distinto de Pendiente de Construcción,
- Cuando el Jefe de Taller abre su detalle,
- Entonces el sistema no ofrece iniciar la construcción.

### Escenario 12: Falla al registrar

- Dado que ocurre un error al generar la hoja de ruta o cambiar el estado,
- Cuando el sistema procesa la confirmación,
- Entonces deshace todos los cambios y la OT permanece en Pendiente de Construcción,
  - Y permite reintentar.

### Escenario 13: Acceso restringido

- Dado un usuario sin rol Jefe de Taller,
- Cuando intenta iniciar la construcción,
- Entonces el sistema no se lo permite.
