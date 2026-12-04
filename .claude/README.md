# Harness de IA del backend

Guía para desarrolladores: qué es, cómo se usa, cómo funciona por dentro y qué restricciones impone.
Alcance: **solo el backend**. El frontend no tiene harness todavía.

> Este archivo es para personas. Lo que lee la IA en cada sesión es `.claude/CLAUDE.md`.

---

## 1. Qué es y para qué sirve

El harness es todo lo que rodea al asistente de IA (Claude Code) cuando trabaja en este repo: reglas,
controles automáticos, un guion para implementar historias de usuario y tres agentes especializados.

Persigue cuatro cosas:

1. **Lo verificable se chequea con código, no se pide.** Migraciones, comandos destructivos, fronteras entre
   subsistemas y "no cerrar sin verificar" los controlan scripts que se ejecutan siempre, no un texto que la
   IA sigue casi siempre.
2. **Independencia.** Un agente extrae los escenarios de la documentación sin ver el código; otro escribe los
   tests de integración sin poder leer `backend/src/`; otro revisa sin haber implementado.
3. **El desarrollador conduce.** La IA planifica todos los pasos, espera tu aprobación y después avanza **un
   paso por vez**, mostrando qué cambió y pidiendo aprobación para el siguiente.
4. **Lo mismo para todo el equipo.** La configuración está versionada en `.claude/settings.json`.

### La fuerza de cada mecanismo

De más fuerte a más débil. Lo que se puede detectar mirando el código va arriba.

| Mecanismo | Dónde | Se cumple |
| --- | --- | --- |
| Hook | `.claude/hooks/*.mjs`, registrados en `settings.json` | siempre |
| Permiso | `permissions` en `settings.json` | siempre, por patrón de texto |
| Subagente con hooks propios | `.claude/agents/*.md` | siempre, dentro de ese agente |
| Skill | `.claude/skills/implementar-hu-backend/` | casi siempre (es un guion) |
| Regla | `.claude/rules/*.md` | casi siempre (se carga al tocar ciertos archivos) |
| `CLAUDE.md` | `.claude/CLAUDE.md` | casi siempre (se carga en cada sesión) |

---

## 2. Requisitos y primera vez

- **Node** instalado en tu máquina (no solo en el contenedor): los hooks corren en el host. Probado con
  Node 22 y 24.
- **Docker** con el entorno de desarrollo arriba (`make dev-up`) para verificar y correr tests.
- **Git Bash** en Windows: Claude Code lo usa para ejecutar los hooks.
- La primera vez que abrís Claude Code en el repo, **aceptá la confianza de la carpeta**. Sin eso no corren
  los hooks de los agentes (`.claude/agents/*.md`).
- Preferencias personales (permisos propios, por ejemplo): `.claude/settings.local.json`, que no se versiona.
  Lo que tiene que valer para todos va en `.claude/settings.json`.

Para comprobar que todo funciona:

```bash
node .claude/hooks/pruebas/correr.mjs
```

Tiene que terminar con `N/N casos OK`.

---

## 3. Uso diario

### 3.1 Al abrir una sesión

El hook `SessionStart` corre `scripts/init.mjs --check` y la IA recibe un resumen como este, sin que se lo
pidas:

```
Entorno TC
✅ Docker 29.3.1 · Node 24.13.0
📄 Contrato vigente: docs/api-contract/API_CONTRACT_SPRINT_2.md
✅ backend arriba (Up 6 minutes (healthy))
✅ migraciones al día
✅ /health/db 200
📌 HU en curso: HU-37 · esperando-aprobacion (paso 3) · pendiente: aplicar migración (leé su progreso.md…)
⚠️ backend/ con cambios sin verificar (último verde: 04/12 10:32)
```

Solo lee: nunca levanta servicios ni migra.

### 3.2 Cómo trabaja la IA: planificar todo, después paso a paso

Vale para cualquier tarea (una HU, un fix, un refactor):

1. **Lee y analiza** sin tocar nada.
2. **Propone el plan completo**: pasos numerados, qué archivos toca cada uno, cómo se verifica, riesgos.
3. ⏸ **Espera tu aprobación del plan.**
4. Hace **un solo paso** y se frena con el **corte de paso**:

   ```
   ✅ Paso 1/9 · Dominio — hecho
      material.entity.ts        (modificado: método deactivate() que rechaza la doble baja)
      material-inactive.error.ts (nuevo)
      material.entity.spec.ts   (modificado: 4 tests)
      Verificación del paso: tsc ✅ · unit 690/690 ✅ · fronteras ✅
      Novedades respecto del plan: ninguna
   ➡️ Paso 2/9 · Puerto y caso de uso
      material.repository.ts, deactivate-material.use-case.ts (+spec)
   ¿Aprobás el paso 2?
   ```

5. ⏸ Espera tu aprobación del paso siguiente. Si un paso descubre algo que cambia el plan (otro archivo,
   otra capa, una migración), se frena **antes** de hacerlo y te propone el ajuste.

El diff completo de cada paso lo ves en el panel de cambios. Si querés que corrija algo, decíselo en el corte:
lo hace dentro del mismo paso y vuelve a cortar.

### 3.3 Implementar una HU de backend

```
/implementar-hu-backend HU-37
```

(también acepta `CU-37` o `37`). **Solo lo podés invocar vos**: la IA no puede arrancarlo por su cuenta.

Requisito: la HU tiene que estar cargada en `docs/dominio/historias-de-usuario/sprint<n>/hu-<nn>-<slug>.md`.
Si no está, la IA te la pide y no arranca. No arma una HU desde el caso de uso, Jira ni otra fuente.

Qué pasa:

```
0. ARRANQUE      resuelve la HU y el contrato vigente; crea .claude/plans/HU-37/progreso.md
                 (o retoma la HU donde quedó, repitiendo el último corte)
A. ESPECIFICACIÓN  analista-spec ──► escenarios.md + dudas
                 ⏸ si hay dudas o inconsistencias en la documentación, te las muestra con las citas
B. PLAN          diseño + tests.md (dónde se prueba cada escenario) + tabla de pasos
                 ⏸ aprobás el plan · el autor-tests arranca en segundo plano
C. PASOS         uno por capa, cada uno con su corte ⏸:
                 1 dominio · 2 puertos y caso de uso · 3 esquema (⏸ migración, la corrés vos)
                 4 persistencia · 5 HTTP y módulo · 6 tests de integración (los muestra)
                 7 verificación completa · 8 revisión independiente · 9 cierre
```

Puntos donde decidís vos: las dudas de especificación, el plan, cada corte y las migraciones.

**Archivos de cada HU** (`.claude/plans/HU-<nn>/`), cada uno con un solo dueño:

| Archivo | Qué es | Lo escribe |
| --- | --- | --- |
| `escenarios.md` | Qué hay que cumplir, tal como lo dicen las fuentes | analista-spec |
| `tests.md` | Dónde se prueba cada escenario (unitario, integración, o ya cubierto) | IA principal |
| `progreso.md` | Estado, tabla de pasos, tus decisiones, pendientes, bitácora | IA principal |
| `revision.md` | Tabla de cumplimiento y veredicto | revisor-hu |

**Retomar en otra sesión:** volvé a invocar `/implementar-hu-backend HU-<nn>`. La IA lee `progreso.md`,
repite el último corte y espera; no avanza sola.

**Al terminar:** la IA no commitea ni pushea. Revisás el diff y commiteás vos.

### 3.4 Verificar

`scripts/verificar.mjs` es **la única forma de verificar**. La usa la IA y la podés usar vos:

```bash
node scripts/verificar.mjs --rapido
```

```bash
node scripts/verificar.mjs
```

| Modo | Qué corre (dentro del contenedor `backend`) | Cuándo |
| --- | --- | --- |
| `--rapido` | `tsc` (código y tests) + unitarios + fronteras · ~1 min | en cada corte de paso |
| completo | lo anterior + `lint` + `format:check` + `test:int` · ~3-4 min | antes de revisar y de cerrar |

Corta en el primer error. Si todo da verde, guarda una marca en `.claude/state/` con un hash de los cambios de
`backend/` (incluye los archivos nuevos sin versionar). Al final lista lo que **no** verificó (sentido de
negocio, migraciones pendientes, contrato si se tocó HTTP).

### 3.5 Comandos útiles

| Acción | Comando |
| --- | --- |
| Estado del entorno | `node scripts/init.mjs --check` |
| Contrato vigente | `node scripts/lib/fuentes.mjs contrato` |
| Ruta de una HU | `node scripts/lib/fuentes.mjs hu 37` |
| Fronteras de todo el backend | `node .claude/hooks/fronteras.mjs --todo` |
| Fronteras de algunos archivos | `node .claude/hooks/fronteras.mjs --archivos <rutas…>` |
| Pruebas del propio harness | `node .claude/hooks/pruebas/correr.mjs` |

---

## 4. Cómo funciona

### 4.1 Mapa de archivos

```
.claude/
├── CLAUDE.md                  lo que lee la IA en cada sesión: fuentes, flujo, prohibiciones
├── README.md                  esta guía
├── settings.json              permisos y registro de hooks (versionado)
├── settings.local.json        preferencias personales (no versionado)
├── rules/
│   ├── backend.md             cómo queda el código     (se carga al tocar backend/src, backend/prisma)
│   ├── backend-tests.md       cómo se escriben tests   (se carga al tocar backend/test, *.spec.ts)
│   └── docs.md                la doc normativa no se edita, se propone   (al tocar docs/)
├── skills/implementar-hu-backend/
│   ├── SKILL.md               guion del orquestador
│   └── plantillas/            escenarios.md, tests.md, progreso.md, revision.md
├── agents/
│   ├── analista-spec.md       docs → escenarios            (sonnet)
│   ├── autor-tests.md         escenarios + contrato → tests de integración   (sonnet)
│   └── revisor-hu.md          diff vs docs → informe y veredicto           (opus)
├── hooks/
│   ├── guardia.mjs            antes de cada acción: lo irreversible y quién escribe qué
│   ├── fronteras.mjs          después de cada edición: imports y capas (también CLI)
│   ├── registrar.mjs          después de cada edición: auditoría
│   ├── verificacion-pendiente.mjs   al cerrar el turno
│   ├── acceso-agente.mjs      qué puede leer y escribir cada subagente
│   ├── desvios-conocidos.json línea base de fronteras (solo se achica)
│   ├── lib/                   código compartido
│   └── pruebas/               casos de prueba de todo lo anterior
├── plans/
│   ├── HU-<nn>/               una carpeta por HU en curso o cerrada
│   └── _historico/            planes viejos, usados como casos de prueba del harness
├── state/                     marcas de verificación y sesiones (no versionado)
└── audit/                     registro diario de ediciones de la IA (no versionado)

scripts/
├── init.mjs                   estado del entorno
├── verificar.mjs              verificación rápida y completa
└── lib/
    ├── docker.mjs             el comando docker compose del entorno dev, en un solo lugar
    └── fuentes.mjs            contrato vigente y ruta de una HU
```

Todo en Node (`.mjs`) sin dependencias: funciona igual en Windows, Linux y macOS.

### 4.2 Fuentes de verdad que nunca se hardcodean

- **Contrato vigente:** el `docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto (comparado
  como número: 10 > 9). Cuando sale el contrato de un sprint nuevo, el harness lo toma solo.
- **HU:** se buscan por `docs/dominio/historias-de-usuario/**/hu-<nn>-*.md`, en cualquier carpeta de sprint.
- **Qué subsistemas existen:** no se listan; la IA lo verifica en `backend/src/subsystems/`.
- **OpenAPI** (`docs/api-contract/openapi/`): no es fuente de verdad; manda el contrato `.md` vigente. El
  analista-spec y el autor-tests no pueden leerlo (el hook bloquea cualquier carpeta `openapi` dentro de
  `docs/`, esté donde esté).

### 4.3 Los hooks

| Hook | Evento | Qué hace |
| --- | --- | --- |
| `init.mjs` | al abrir sesión | Informa entorno, contrato vigente, HU en curso y cambios sin verificar |
| `guardia.mjs` | antes de Bash, PowerShell, Edit, Write | Bloquea lo irreversible y hace cumplir la propiedad de archivos (G1–G12) |
| `registrar.mjs` | después de cada edición | Anota la edición en `.claude/audit/<fecha>.md` y que la sesión tocó `backend/` |
| `fronteras.mjs` | después de cada edición | Si el archivo de `backend/src` viola una regla de arquitectura, la IA lo corrige en el momento (F1–F6) |
| `verificacion-pendiente.mjs` | al cerrar el turno | No deja cerrar con cambios de `backend/` sin verificar |
| `acceso-agente.mjs` | antes de cada acción de un subagente | Lista de lo que cada subagente puede leer, escribir y correr |

**`guardia.mjs`:**

| Id | Bloquea |
| --- | --- |
| G1 | Migraciones: `prisma migrate` (salvo `status`), `prisma db push`, `make migrate-*` |
| G2 | Borrar volúmenes: `down -v`, `make dev-down-v`, `make clean`, `docker volume rm`, `system prune` |
| G3 | Git destructivo: `reset --hard`, `push --force`, `clean -f`, `checkout -- .`, `restore .`, `stash drop/clear` |
| G4 | Escribir por consola en migraciones, `.claude/state`, `.claude/hooks`, `.claude/settings*` o la línea base |
| G5 | Leer archivos `.env` (los `.example` sí) |
| G6 | `make seed` / `prisma db seed`: no bloquea, pide confirmación |
| G7 | Editar una migración que ya está en git |
| G8 | Editar `.claude/state/` |
| G9 | Editar `escenarios.md` (salvo el analista-spec) |
| G10 | Editar tests de integración o `backend/test/shared/` (salvo el autor-tests) mientras hay una HU con plan aprobado; fuera de una HU, pide confirmación |
| G11 | Editar `revision.md` (salvo el revisor-hu) |
| G12 | Agregar entradas a la línea base de desvíos (solo se pueden quitar) |

**`fronteras.mjs`** (complementa a ESLint resolviendo la ruta real de cada import):

| Id | Chequeo |
| --- | --- |
| F1 | Un subsistema importa de otro. Solo se permite desde `infrastructure/acl/` hacia un caso de uso del otro, y entre `*.module.ts` |
| F2 | `core/domain` importa `application`, `infrastructure`, NestJS, Prisma, class-validator… |
| F3 | `core/application` importa infraestructura, Prisma o excepciones HTTP de NestJS |
| F4 | Prisma fuera de `infrastructure/persistence/` |
| F5 | Puertos opcionales en un caso de uso (`puerto?:`, `@Optional()`) |
| F6 | `new Date()` o `Date.now()` en dominio o aplicación (se usa `ClockPort`) |

**El hook de cierre deja cerrar si:** la sesión no tocó `backend/`; o el hash coincide con la última
verificación completa; o coincide con la última verificación rápida y es un corte de paso. Si no, frena una
vez y le pide a la IA que verifique o que explique por qué se frena (por ejemplo, esperando una migración).

### 4.4 Los subagentes

Un subagente arranca sin el contexto de la conversación: recibe rutas de archivos en el mensaje de
delegación, nunca explicaciones del diseño.

| Agente | Modelo | Puede leer | Puede escribir | Consola | Por qué existe |
| --- | --- | --- | --- | --- | --- |
| `analista-spec` | sonnet | `docs/` (sin el OpenAPI), planes, plantillas | solo `escenarios.md` | no | Define qué cumplir sin conocer el diseño; lee mucho y devuelve poco |
| `autor-tests` | sonnet | `docs/` (sin el OpenAPI), planes, `backend/test/`, `schema.prisma` | `backend/test/modules/`, `backend/test/shared/` | no | Tests contra el contrato, sin poder ver la implementación |
| `revisor-hu` | opus | todo (salvo `.env`) | solo `revision.md` | `git diff/status/log/show`, fronteras | Revisión independiente de quien implementó |

Ninguno puede leer `backend/src/` salvo el revisor. El autor-tests no tiene consola a propósito: con consola
podría leer el código con `cat` y saltear el bloqueo.

### 4.5 Línea base de desvíos

`.claude/hooks/desvios-conocidos.json` lista los desvíos de arquitectura que ya existían (por ejemplo, los
casos de uso de `customers` que lanzan excepciones HTTP). `fronteras.mjs` los ignora para no bloquear cada
edición de esos archivos.

- Las entradas con `"ref": "backend.md#desvios-conocidos"` están en la tabla "Desvíos conocidos" de
  `docs/arquitectura/backend.md`; las `"sin-registrar"` no.
- **Solo se achica.** Cuando se corrige un desvío, `fronteras.mjs --todo` avisa que su entrada sobra y se
  borra. Agregar una entrada está bloqueado (G12): un desvío nuevo se corrige, no se registra.

---

## 5. Restricciones

### Lo que la IA nunca hace

- **Ejecutar migraciones.** Modifica `schema.prisma` y te pide `make migrate-create name=<nombre>` y
  `make migrate-dev`.
- Editar una migración ya versionada.
- Editar `docs/dominio/`, `docs/decisiones/`, `docs/api-contract/` o `docs/arquitectura/` para que coincidan
  con el código. Reporta la inconsistencia y propone el cambio; si lo autorizás, lo edita.
- Introducir infraestructura nueva sin un ADR.
- Commitear o pushear sin que se lo pidas.
- Leer archivos `.env`.
- Encadenar dos pasos sin tu aprobación en el medio.
- Arrancar `/implementar-hu-backend` por su cuenta.

### Lo que te va a pedir confirmación

- `git commit` y `git push`.
- Editar la documentación normativa (las cuatro carpetas de arriba).
- Editar hooks, agentes, `settings.json` o `scripts/`.
- Correr la semilla de la base.
- Editar un test de integración fuera de una HU.

### Lo que tenés que hacer vos

- Levantar el entorno (`make dev-up`).
- Generar y aplicar migraciones.
- Cargar las HU en `docs/dominio/historias-de-usuario/`.
- Borrar archivos de `.claude/hooks/` (la IA no puede por consola, G4).
- Revisar el sentido de negocio del diff y commitear.

---

## 6. Mantener el harness

### Cambiar una regla, un hook o un agente

1. Hacé el cambio (la IA te pide confirmación para hooks, agentes y settings).
2. Si es un hook, agregá casos en `.claude/hooks/pruebas/*.casos.mjs`: los que tienen que bloquear **y** los
   que tienen que pasar.
3. Corré `node .claude/hooks/pruebas/correr.mjs` y `node .claude/hooks/fronteras.mjs --todo`.
4. Si cambiaste un agente o la skill, abrí una sesión nueva: se cargan al empezar la sesión.

### Dónde va cada corrección

El harness crece por fallas observadas, no por anticipación. Cuando un error se repite dos veces:

| Si el problema es… | La corrección va en… |
| --- | --- |
| detectable mirando el código | un hook (`guardia`, `fronteras`) |
| de criterio | una regla (`rules/`) o el cuerpo de un agente |
| que la IA tenía la información equivocada | `CLAUDE.md`, la skill, las plantillas o el mensaje de delegación |

### Casos de prueba del harness

`.claude/plans/_historico/README.md` describe HU ya cerradas (HU-09, 10 y 11) con sus escenarios difíciles y
un desvío para plantar. Después de cambiar un agente o una regla, corré una y compará: ¿encontró los
desvíos? ¿cubrió los escenarios? ¿cuántos tokens usó?

---

## 7. Problemas frecuentes

**"La IA no me deja cerrar el turno" / mensaje `[verificación pendiente]`.** Hay cambios en `backend/` sin
verificar. Que corra `node scripts/verificar.mjs --rapido` (o la completa). Si se está frenando a propósito
(esperando una migración), alcanza con que lo diga: el hook bloquea una sola vez por turno.

**Mensaje `[guardia Gn]`.** La acción está prohibida o reservada. El mensaje dice qué hacer en su lugar. Si
la necesitás de verdad (borrar un volumen, por ejemplo), hacela vos.

**Mensaje `[fronteras]` al editar.** El archivo viola una regla de arquitectura. La IA lo corrige en el
momento. Si creés que es un falso positivo, revisá `lib/fronteras-reglas.mjs` y agregá el caso a las pruebas.

**`❌ backend apagado` al abrir la sesión.** `make dev-up`. Sin el backend arriba no se puede verificar.

**`/implementar-hu-backend` no aparece, o un agente "no existe".** Los agentes y skills nuevos se cargan al
abrir la sesión. Abrí una nueva.

**Quiero editar un test de integración.** Fuera de una HU, la IA te pide confirmación. Durante una HU con
plan aprobado, solo lo puede escribir el autor-tests: si un test parece mal, la IA cita el contrato y te
pregunta.

**La verificación completa falla en `authorization.int.spec.ts` con `read ECONNRESET`.** Es una falla que ya
existía (no la causa el harness). Mientras no se corrija, la verificación completa no puede dar verde.

---

## 8. Límites conocidos

- **G4 detecta la escritura por consola con patrones de texto.** Un comando rebuscado podría escaparse; la
  segunda capa son los permisos `ask`/`deny` y la auditoría.
- **El hook de cierre bloquea una sola vez por turno.** Claude Code no permite más sin quedar en un bucle; la
  segunda vez, la IA tiene que justificar por escrito por qué cierra sin verificar.
- **El corte entre pasos se pide por texto** (`CLAUDE.md` y la skill), no lo fuerza un hook. Si se observa que
  la IA encadena pasos, se agrega un hook "un paso por turno".
- **`fronteras.mjs` usa patrones, no un análisis completo de TypeScript.** Pasar las fronteras a ESLint
  (`eslint-plugin-boundaries`) queda como mejora, para que también corran en el CI.
- **El CI no corre `fronteras.mjs`** todavía.
