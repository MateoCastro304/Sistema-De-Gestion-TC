# ADR-025 — Procesos automáticos del backend y zona horaria del negocio

**Fecha:** 2026-12  
**Estado:** Aceptada (26/12/2026)  
**Responsables de la decisión:** Equipo técnico

---

## Contexto y problema

Un **proceso automático** es trabajo del backend que corre solo, sin un usuario ni un pedido HTTP que lo dispare. Hoy hay uno, y el Sprint 4 suma tres:

| Proceso | Subsistema | Frecuencia | Estado |
| --- | --- | --- | --- |
| Limpieza de subidas sin confirmar | `files` | Cada hora | Implementado (`PurgeUnconfirmedFilesScheduler`), sin ADR (AUD-38) |
| Vencimiento de ofertas (CU-22, [HU-22](../dominio/historias-de-usuario/sprint4/hu-22-verificar-validez-de-oferta-de-cotizacion.md), DTC-20) | `quoting` | Diaria, 00:05 de Córdoba | Sprint 4 |
| Trabajos demorados (CU-29, [HU-29](../dominio/historias-de-usuario/sprint4/hu-29-validar-plazo-de-entrega-de-trabajo.md), DTC-15) | Órdenes de trabajo | Diaria, 00:05 de Córdoba | Sprint 4 |
| Limpieza de documentos de orden de compra sin usar (D-109, DTC-292) | `quoting` | Cada hora | Implementado (`PurgeUnusedPurchaseOrderDocumentsScheduler`) |

El [contrato del Sprint 4](../api-contract/API_CONTRACT_SPRINT_4.md#procesos-programados) pide que los controles diarios sean idempotentes, que recuperen los días omitidos y que procesen cada registro por separado. Deja para un ADR **cómo se programa la ejecución** (P-12). Como van a aparecer más procesos de este tipo, este ADR fija la pauta para todos y no solo para estos.

El problema más delicado es la zona horaria. Los contenedores corren en **UTC**: se midió en el contenedor `backend` de desarrollo (`date` y `Intl.DateTimeFormat().resolvedOptions().timeZone` dan `UTC`), y ningún compose ni Dockerfile define otra zona. La instancia EC2 también usa UTC por defecto, sin importar la región. El negocio está en Córdoba (UTC−3). El desfase afecta a **dos cosas distintas**:

- **(a) Cuándo se dispara el proceso.** Un `5 0 * * *` sin zona corre a las 00:05 UTC, que son las **21:05 de Córdoba del día anterior**.
- **(b) Qué "fecha del día" calcula el código.** Si sale de `new Date()` en UTC, a partir de las 21:00 de Córdoba ya es el día siguiente.

Ejemplo con el escenario 2 de la HU-22. Una cotización vence el martes 01/12/2026, así que ese día tiene que seguir `QUOTED`:

| Momento en Córdoba | En UTC | Fecha del día (UTC) | ¿`01/12 <` fecha? | Resultado |
| --- | --- | --- | --- | --- |
| Lun 30/11 21:05 | Mar 01/12 00:05 | 01/12 | no | `QUOTED` ✅ |
| Mar 01/12 21:05 | Mié 02/12 00:05 | 02/12 | sí | `EXPIRED` ❌ vence 3 horas antes |

Arreglar solo (a) no alcanza. A las 00:05 de Córdoba da bien de casualidad (son las 03:05 UTC del mismo día), pero cualquier corrida entre las 21:00 y las 23:59 de Córdoba (una corrida manual, un reintento, una recuperación) vuelve a tomar el día siguiente.

Para (b) ya hay una regla: el dominio no llama a `new Date()` y pide la hora a `ClockPort` (`shared/clock/`). Su implementación, `SystemClock`, resuelve `today()` en la zona `APP_TIMEZONE` ([arquitectura del backend, §Reloj y zona horaria](../arquitectura/backend.md#reloj-y-zona-horaria)). Para (a) y para el mecanismo de ejecución no había decisión.

## Alternativas consideradas

- **A. Toda la infraestructura en hora de Córdoba** (`TZ=America/Argentina/Cordoba` en los contenedores). Resuelve (a) y (b) sin tocar el código, pero la corrección del negocio pasa a depender de la configuración de cada entorno. La CI de GitHub, un test corrido en el host o un servidor nuevo sin la variable quedan en UTC, y el mismo test da resultados distintos según dónde corra. Además, los logs, los backups y PostgreSQL pasan a hora local, en contra de la práctica habitual de tener los servidores en UTC. Se descarta.
- **B. Servidores en UTC, zona del negocio explícita en el código y planificador dentro del backend.** El disparo lleva zona horaria explícita y la fecha del día sale solo de `ClockPort.today()`. No depende del entorno, y en los tests el reloj se fija. Exige disciplina: la fecha del negocio nunca sale de `new Date()`. **Se elige.**
- **C. Planificador externo** (EventBridge Scheduler, crontab del host o un `schedule` de GitHub Actions). No depende de que el proceso esté vivo a esa hora y evita duplicados con varias réplicas. Pero resuelve solo (a), es infraestructura nueva, y obliga a exponer y proteger un endpoint (el contrato dice "sin endpoint") o a correr un comando dentro del contenedor. Con una sola instancia no compensa. Queda como evolución (ver Consecuencias).
- **D. Disparo en hora de Córdoba y fecha calculada con `new Date()`.** Es la tabla de arriba: funciona solo a las 00:05. Se descarta.

## Decisión

### Zona horaria

1. **Los servidores y contenedores quedan en UTC.** No se define `TZ` con otra zona en ningún compose, Dockerfile ni en la instancia EC2. Los instantes se guardan y se registran en UTC.
2. **La zona del negocio es `APP_TIMEZONE`** (ya existe), con un nombre IANA: `America/Argentina/Cordoba`, que es también el valor por defecto. No se usa un desplazamiento fijo (`-03:00`): el nombre IANA sigue las reglas de la zona si Argentina vuelve a adoptar el horario de verano, como en 2007–2009. Una zona inválida hace fallar el arranque (`SystemClock` la valida al construirse).

### Pauta para todo proceso automático

3. **Dónde corre: dentro del backend**, con `@nestjs/schedule` (ya instalado y registrado en `AppModule`). Al arrancar, el backend programa cada `@Cron` en memoria y lo dispara a su hora. No se usan crontab del host, contenedores aparte ni servicios de AWS.
4. **Cómo se arma.** Cada proceso son dos piezas de su subsistema dueño (ADR-014):
   - un **caso de uso** en `core/application/use-cases/`, que hace todo el trabajo y devuelve un resumen (por ejemplo `{ processed, failed }`);
   - un **_scheduler_** en `infrastructure/scheduler/<accion>.scheduler.ts` (clase `<Accion>Scheduler`, registrada en los `providers` del módulo), que **solo** dispara el caso de uso y registra el resultado. Captura cualquier error para que una base caída no deje un rechazo sin manejar, y no lo propaga. El molde es `PurgeUnconfirmedFilesScheduler`.
5. **El decorador.** `@Cron(<expresión>, { name: '<accion-en-kebab-case>', waitForCompletion: true, timeZone })`:
   - `name` es único y es como los tests encuentran el proceso;
   - `waitForCompletion` evita que una corrida empiece mientras sigue la anterior;
   - `timeZone` (la de `APP_TIMEZONE`) es **obligatorio** si el proceso depende del día calendario (una hora del día, "hoy", un vencimiento). Un proceso que solo depende del tiempo transcurrido ("cada hora", "24 horas después") no lo necesita.
6. **El horario se fija en el código**, como una constante junto al *scheduler*. Cambiarlo es un PR. Es configuración del servidor, como pide el contrato, y no suma una variable de entorno por proceso para algo que casi no cambia.
7. **La fecha del negocio sale solo de `ClockPort`**, dentro del caso de uso. El *scheduler* no calcula ni pasa fechas. Las fechas calendario (`DATE`, como `expires_at` o `agreed_delivery_date`) se comparan con `today()` como fecha, nunca con un instante.
8. **Todo caso de uso de un proceso automático cumple tres propiedades:**
   - **Idempotente:** cada cambio es una escritura condicional (`WHERE` sobre el estado de partida, o `delayed_at IS NULL`), y lo que acompaña al cambio (historial, efectos sobre otros registros) se hace solo si la escritura afectó la fila. Correrlo dos veces no cambia ni duplica nada.
   - **Se pone al día solo:** la condición describe el estado pendiente ("vencida antes de hoy y todavía `QUOTED`"), no una fecha puntual ("venció ayer"). Lo que no se procesó en una corrida omitida entra en la siguiente.
   - **Aísla cada registro:** cada uno se procesa en su propia transacción. Si uno falla, se registra en el log (RNF13), queda como estaba y se sigue con el resto.
9. **El responsable de los cambios es el sistema.** En el historial de estados, `changed_by_user_id` queda en `NULL`, y la API lo muestra con el actor `SYSTEM`.
10. **El log.** El *scheduler* escribe una línea de resumen cuando el proceso cambió o falló algo, y el error completo cuando falla la corrida entera. Si no hubo nada que hacer, no escribe, para no llenar el log con un proceso que corre cada hora.
11. **No corre al arrancar el backend** ni tiene un endpoint para dispararlo a mano. La corrida perdida la recupera la siguiente (punto 8). En desarrollo, correrlo en cada reinicio (que pasa con cada cambio guardado) solo sumaría ruido.
12. **Pruebas:**
    - el **caso de uso**, con pruebas de integración y el reloj fijo: los escenarios de fecha, las corridas repetidas, la recuperación y la falla de un registro;
    - el **_scheduler_**, con una prueba unitaria: dispara el caso de uso, escribe el resumen y no propaga el error (molde: `purge-unconfirmed-files.scheduler.spec.ts`);
    - el **módulo**: que el proceso queda programado con su nombre, su expresión y, si corresponde, su zona, leído desde `SchedulerRegistry` (molde: `files.module.spec.ts`).

    Ninguna prueba espera a que llegue la hora.

**Fuera de alcance:** los trabajos de infraestructura que no son del negocio, como el cron de backups a S3, que corre en su propio contenedor (AUD-01; tendrá su ADR-019, reservado por la auditoría). Para ellos rige solo la zona horaria (punto 1).

## Consecuencias

### Positivas

- El resultado no depende del entorno: da lo mismo en la CI, en la máquina de un dev y en EC2.
- Los escenarios de fecha (CU-22: 1, 2 y 10; CU-29: 1, 2 y 8) se prueban con el reloj fijo, invocando el caso de uso directamente.
- Un proceso nuevo tiene un molde y una lista de comprobación (puntos 3 a 12), en lugar de decidirse cada vez.
- Logs, backups y base en UTC, comparables entre máquinas.
- No se suma infraestructura: se usa lo que ya está instalado.

### Negativas y riesgos

- **Si el backend está caído a la hora del disparo, ese día no corre.** Por ejemplo, un deploy que empieza a las 23:50 y tarda 20 minutos. Se acepta: la corrida siguiente recupera lo pendiente, y mientras tanto la API ya trata como vencida una `QUOTED` con `expiresAt` pasado. La marca de demora de una OT, en cambio, aparece un día tarde. Se evita no desplegando entre las 23:55 y las 00:15.
- **El proceso corre en todo backend prendido,** también en el de cada dev, contra su propia base. Es inocuo por la idempotencia.
- **Con más de una réplica del backend, cada una dispararía el proceso.** La idempotencia evita datos duplicados, pero el trabajo se haría dos veces y las escrituras competirían entre sí. Si se escala horizontalmente, se revisa este ADR: planificador externo (C) o un candado en la base (`pg_try_advisory_lock`).
- **Disciplina con el reloj.** Una fecha del negocio calculada con `new Date()` reintroduce el bug sin que ningún test en UTC lo note. Hoy hay entidades de `customers` que lo hacen (desvío conocido en la arquitectura del backend).
- **Las reglas de zonas horarias vienen con Node** (ICU). Para tomar un cambio de reglas de Argentina hay que actualizar Node, cosa que cubre la actualización de dependencias (AUD-14).
- Quien lea los logs tiene que restar 3 horas para pasarlos a la hora de Córdoba.

## Referencias y pendientes

- [Contrato del Sprint 4 §Procesos programados](../api-contract/API_CONTRACT_SPRINT_4.md#procesos-programados) (D-117, P-12).
- [ADR-009](009-deploy-infrastructure.md) (despliegue en EC2, una instancia), [ADR-013](013-arquitectura-interna-backend.md) (puertos; el reloj como puerto de `shared/`) y [ADR-014](014-subsistemas.md) (dueño de cada proceso).
- [Arquitectura del backend §Reloj y zona horaria](../arquitectura/backend.md#reloj-y-zona-horaria).
- Molde: `backend/src/subsystems/files/infrastructure/scheduler/` (el *scheduler* y su prueba) y `files.module.spec.ts`.
- Auditoría DevOps: AUD-38 (decisiones implementadas sin ADR) y AUD-14 (actualización de dependencias). Este ADR usa el número 025 porque la auditoría reservó del 017 al 024.
- **Resuelto en la HU-22:** el decorador `@Cron` se evalúa al cargar la clase y no recibe `ConfigService`, así que lee `process.env.APP_TIMEZONE`, con `DEFAULT_TIME_ZONE` (el mismo valor por defecto que `SystemClock`) si no está definida. Funciona porque el `env_file` de Docker Compose carga las variables antes de que arranque el proceso.
- **Pendiente:** una regla de lint que impida `new Date()` en `core/` (fuera de `SystemClock`), para no depender solo de la revisión.
