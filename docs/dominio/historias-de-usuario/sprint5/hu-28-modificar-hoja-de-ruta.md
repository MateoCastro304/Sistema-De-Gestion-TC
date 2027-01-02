# HU-28 — Modificar Hoja de Ruta (CU-28)

**Jira:** DTC-21 · **Sprint:** 5

## Historia de usuario

- Como Jefe de Taller,
- Quiero cambiar los procesos de la hoja de ruta de un trabajo en construcción,
- Para que refleje cómo se va a fabricar, sin tocar la cotización ni el precio.

## Escenarios

### Escenario 1: Editar un proceso

- Dado una OT En Construcción con torneado de 8,00 h planificadas,
- Cuando el Jefe de Taller cambia las horas a 10,00 y confirma,
- Entonces la hoja de ruta muestra 10,00 h,
  - Y el historial de la OT guarda 8,00 y 10,00, con usuario, fecha y hora.

### Escenario 2: Agregar un proceso

- Dado una OT En Construcción,
- Cuando el Jefe de Taller agrega un fresado de 3,00 h, con su descripción, e indica a qué pieza corresponde,
- Entonces el proceso aparece en la hoja de ruta de esa pieza, identificado como no cotizado.

### Escenario 3: Quitar un proceso

- Dado un proceso sin horas reales cargadas,
- Cuando el Jefe de Taller lo quita,
- Entonces el proceso pasa a la lista de procesos quitados,
  - Y al confirmar los cambios deja de aparecer en la hoja de ruta y el cambio queda en el historial.

### Escenario 4: Volver a agregar un proceso quitado

- Dado un proceso quitado, con los cambios todavía sin confirmar,
- Cuando el Jefe de Taller lo vuelve a agregar desde la lista de quitados,
- Entonces el proceso vuelve a su lugar con la descripción y las horas que tenía.

### Escenario 5: Quitar un proceso con horas reales guardadas

- Dado un proceso con horas reales guardadas en un avance de la finalización (CU-30),
- Cuando el Jefe de Taller intenta quitarlo,
- Entonces el sistema advierte que esas horas se perderán y solicita confirmación.

### Escenario 6: Reordenar

- Dado una hoja de ruta con torneado, fresado y pintado,
- Cuando el Jefe de Taller pone el fresado primero y confirma,
- Entonces la hoja de ruta y su impresión respetan el orden nuevo.

### Escenario 7: Observación inicial

- Dado una OT En Construcción,
- Cuando el Jefe de Taller cambia la observación inicial y confirma,
- Entonces la hoja de ruta impresa muestra la nueva,
  - Y el historial guarda la anterior y la nueva.

### Escenario 8: Varios cambios juntos

- Dado que el Jefe de Taller editó un proceso y agregó otro,
- Cuando termina de cargar los cambios,
- Entonces el sistema muestra los valores anteriores y los nuevos antes de confirmar,
  - Y aplica todos los cambios juntos.

### Escenario 9: Motivo opcional

- Dado que el Jefe de Taller va a confirmar los cambios,
- Cuando ingresa un motivo o lo deja vacío,
- Entonces el sistema registra los cambios en ambos casos, con el motivo si lo hay.

### Escenario 10: Sin cambios

- Dado que el Jefe de Taller no modificó nada,
- Cuando continúa,
- Entonces el sistema informa que no hay cambios y no registra nada en el historial.

### Escenario 11: El precio y la cotización no cambian

- Dado una OT con precio pactado de 48.000,00,
- Cuando el Jefe de Taller agrega un proceso a la hoja de ruta,
- Entonces el precio pactado sigue siendo 48.000,00,
  - Y los procesos cotizados quedan iguales.

### Escenario 12: Desvío contra lo cotizado

- Dado un proceso cotizado en 8,00 h y cambiado a 10,00 h en la hoja de ruta,
- Cuando el trabajo se finaliza con 10,00 h reales,
- Entonces el desvío es de **2,00 h**, porque se mide contra lo cotizado.

### Escenario 13: Tipo de proceso inexistente

- Dado que el tipo de proceso necesario no está en el catálogo,
- Cuando el Jefe de Taller busca ese tipo,
- Entonces el sistema informa que debe darlo de alta el Administrativo Técnico (CU-09).

### Escenario 14: Datos inválidos

- Dado horas vacías, menores o iguales a 0 o con más de dos decimales,
- Cuando el Jefe de Taller continúa,
- Entonces el sistema señala el campo con error y no aplica el cambio.

### Escenario 15: Disponibilidad según el estado

- Dado una OT en cualquier estado distinto de En Construcción,
- Cuando el Jefe de Taller abre su detalle,
- Entonces el sistema no ofrece modificar la hoja de ruta.

### Escenario 16: No confirmar

- Dado que el Jefe de Taller cargó cambios,
- Cuando no los confirma,
- Entonces la hoja de ruta queda como estaba y no se registra nada en el historial.

### Escenario 17: Falla al registrar

- Dado que ocurre un error al aplicar los cambios,
- Cuando el sistema procesa la confirmación,
- Entonces no aplica ninguno, conserva lo ingresado y permite reintentar.

### Escenario 18: Acceso restringido

- Dado un usuario sin rol Jefe de Taller,
- Cuando intenta modificar una hoja de ruta,
- Entonces el sistema no se lo permite.
