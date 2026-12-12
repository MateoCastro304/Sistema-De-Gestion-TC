# HU-52 — Cerrar Sesión (CU-52)

**Jira:** DTC-32 · **Sprint:** 2

## Historia de usuario

- Como Usuario del sistema,
- Quiero cerrar mi sesión cuando termino de usar el sistema,
- Para que nadie opere con mi usuario desde las computadoras compartidas de la administración o del taller.

## Escenarios

### Escenario 1: Cierre exitoso

- Dado que el usuario tiene una sesión activa,
- Cuando selecciona "Cerrar sesión" desde el menú de usuario, visible en todas las pantallas,
- Entonces el sistema invalida la sesión en el servidor y registra su fecha y hora de fin con motivo "Manual",
  - Y muestra la pantalla de ingreso.

### Escenario 2: Volver atrás después de cerrar

- Dado que el usuario cerró sesión,
- Cuando usa el botón "Atrás" del navegador o abre una URL interna guardada,
- Entonces el sistema lo redirige a la pantalla de ingreso,
  - Y no muestra datos de la sesión anterior, ni siquiera desde la caché del navegador.

### Escenario 3: Token reutilizado

- Dado que el usuario cerró sesión,
- Cuando alguien envía al servidor una petición con el `accessToken` de esa sesión, aunque no hayan pasado sus 15 minutos,
- Entonces el servidor la rechaza como no autenticada,
  - Y el refresh token de esa sesión tampoco sirve.

### Escenario 4: Cierre con datos sin guardar

- Dado que el usuario tiene un formulario a medio cargar (por ejemplo, el alta de un empleado),
- Cuando selecciona "Cerrar sesión",
- Entonces el sistema pide confirmación avisando "Se van a perder los datos que no guardaste",
  - Y si el usuario cancela, permanece en la pantalla con los datos intactos.

### Escenario 5: Sesión ya expirada

- Dado que la sesión ya había expirado por inactividad (o el `accessToken` está vencido, o ya estaba cerrada),
- Cuando el usuario selecciona "Cerrar sesión",
- Entonces el sistema lo lleva a la pantalla de ingreso sin mostrar ningún error.
