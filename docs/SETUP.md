# Configuración del proyecto — Tornería Castro

Guía de incorporación: cómo poner en funcionamiento el proyecto localmente desde cero.

---

## 1. Requisitos previos

| Herramienta | Notas |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Docker** + **Docker Compose** | `docker --version` / `docker compose version` |
| **make** | Preinstalado en Linux/Mac. En Windows: usar WSL o Git Bash con `make` instalado (`choco install make`). |
| **Node.js 22** | La misma versión que usan la CI y las imágenes Docker. Solo es necesario si planeás ejecutar herramientas del backend o frontend fuera de Docker, por ejemplo el frontend sin backend o sus pruebas E2E (ver [sección 6](#frontend-sin-backend-y-sus-pruebas)). No es necesario para el flujo habitual. |

> El flujo habitual de desarrollo ejecuta el **backend, frontend y PostgreSQL** dentro de Docker. No es necesario instalar Node.js localmente, salvo que quieras ejecutar herramientas del proyecto directamente en tu máquina.

### En Windows: finales de línea

El repositorio guarda todo con finales de línea LF (`.gitattributes`: `* text=auto eol=lf`), y Prettier los exige. Git for Windows trae `core.autocrlf=true`, que puede dejar archivos con CRLF en tu copia de trabajo; `git status` no lo muestra, pero la verificación del backend falla en `format:check`. Después de clonar, desde la raíz del repositorio:

```bash
git config core.autocrlf false
```

Para ver si quedaron archivos con CRLF en el disco:

```bash
git ls-files --eol | grep w/crlf
```

Si aparece alguno, con `git status` limpio, borralo y volvé a hacer `git checkout -- <archivo>`: git lo reescribe con LF. **Las migraciones de `backend/prisma/migrations/` no se tocan**: Prisma guarda un checksum de cada migración aplicada y cambiarles los finales de línea puede hacer que `make migrate-dev` las tome como modificadas. Prettier no las revisa, así que pueden quedar como están.

### En Windows: memoria de WSL 2 (`.wslconfig`)

Docker Desktop en Windows corre dentro de una máquina virtual de WSL 2. Esa VM reparte la memoria con el resto de Windows y se configura con un archivo **de tu usuario**, que no está en el repositorio: `%USERPROFILE%\.wslconfig` (por ejemplo `C:\Users\<tu-usuario>\.wslconfig`). Si no existe, WSL usa sus valores por defecto: hasta la mitad de la RAM de la máquina, y la memoria que la VM toma casi nunca se devuelve a Windows.

Lo que pasa en la práctica: con los bind mounts del código (ver [sección 6](#6-flujo-de-desarrollo)), el kernel de la VM guarda en caché los nombres de archivo de todo lo que se lee, y esa caché se va llenando. Cuando la memoria libre de la VM llega casi a cero, leer un directorio puede fallar con `ENOMEM`, y el backend se cae al arrancar con un error como este:

```text
Error: ENOMEM: not enough memory, scandir 'src'
```

Para evitarlo, creá `%USERPROFILE%\.wslconfig` con:

```ini
[wsl2]
memory=8GB

[experimental]
autoMemoryReclaim=gradual
```

- **`memory`** es el tope de RAM de la VM. 8 GB alcanza para todo el entorno de desarrollo. Ajustalo a lo que tu máquina pueda ceder: si a Windows le queda poca memoria libre, subir el tope empeora las cosas.
- **`autoMemoryReclaim=gradual`** hace que WSL le devuelva a Windows la memoria de caché que la VM no usa, de a poco. Es lo que evita que la caché ocupe toda la VM. Necesita una versión reciente de WSL: comprobala con `wsl --version` y actualizala con `wsl --update`.

Los cambios no se aplican solos. Cerrá Docker Desktop, apagá WSL y volvé a abrir Docker Desktop:

```powershell
wsl --shutdown
```

Esto **detiene todos los contenedores**; después, `make dev-up` los levanta de nuevo. Para mirar cuánta memoria libre le queda a la VM:

```powershell
docker run --rm node:22-alpine sh -c "grep -E 'MemTotal|MemFree|MemAvailable|^Slab' /proc/meminfo"
```

`Slab` es la caché del kernel. Si `MemFree` está cerca de cero y `Slab` ocupa varios GB, la VM está al límite. Solo aplica a Windows con el backend WSL 2 de Docker Desktop: en Linux y Mac no hace falta.

---

## 2. Inicio rápido

Para un desarrollador que ya tiene Docker y `make` instalados, el camino más corto hacia un entorno de desarrollo funcional es:

```bash
make dev-env
```

`make dev-env` crea `infrastructure/docker/.env.dev` y `.env.storage.dev` a partir de los `.example`; si ya existen no los pisa (`make dev-env FORCE=1` los reemplaza y deja un `.bak`).

Los valores de ejemplo de `.env.example` pasan la validación del backend, así que para desarrollo funcionan sin cambios (ver [sección 3](#3-clonar-el-repositorio-y-configurar-variables-de-entorno)). Luego:

```bash
make dev-build
make populate
```

`make dev-build` construye las imágenes y levanta todo; el contenedor `migrate` aplica las migraciones y el seed mínimo antes de que arranque el backend. `make populate` carga los datos de demostración y un usuario por rol. Después de eso, el entorno de desarrollo está listo.
Usá:

```bash
make ps
```

para comprobar los contenedores y:

```bash
make dev-logs
```

para inspeccionar los registros.

Las secciones siguientes explican cada paso en detalle.

---

## 3. Clonar el repositorio y configurar variables de entorno

Cloná el repositorio:

```bash
git clone <repo-url>
cd torneria-castro
```

Completá los archivos de entorno de Docker (no están versionados; cada desarrollador crea los suyos a partir de `.env.example`):

```bash
make dev-env
```

El backend valida sus variables al arrancar (`backend/src/config/env.validation.ts`) y no levanta si falta alguna o tiene un formato inválido. Los valores de `.env.example` son de ejemplo y **pasan esa validación**, así que para desarrollo podés usarlos tal cual. `.env.storage.dev` tiene las credenciales de storage que el backend no tiene que ver (backup y admin): va aparte porque el backend carga `.env.dev` entero. Lo que contiene `.env.dev`:

```env
POSTGRES_USER=torneria_dev
POSTGRES_PASSWORD=torneria_dev
POSTGRES_DB=torneria_dev

NODE_ENV=development
PORT=3000

JWT_SECRET=dev-only-jwt-access-secret-replace-me-0001
JWT_REFRESH_SECRET=dev-only-jwt-refresh-secret-replace-me-0002

ALLOWED_ORIGINS=http://localhost:8081
```

- **`DATABASE_URL` no va en este archivo**: `docker-compose.yaml` la arma con las `POSTGRES_*` y el host `postgres` (el nombre del servicio en la red Docker).
- **Secretos JWT**: al menos 32 caracteres y **distintos entre sí** (la validación rechaza dos secretos iguales). Para producción, o si querés los tuyos, generalos así, una vez por secreto:

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

- **`ALLOWED_ORIGINS`** es opcional y recibe una lista separada por comas. En desarrollo debe incluir `http://localhost:8081` para que Swagger UI pueda enviar solicitudes al backend. Dejalo sin definir en producción: el frontend accede al backend mediante Nginx desde el mismo origen, por lo que CORS permanece deshabilitado.
- **Opcionales** (comentadas en `.env.example`): `JWT_EXPIRATION` (por defecto `15m`), `JWT_REFRESH_EXPIRATION` (por defecto `7d`), `STORAGE_DRIVER` (solo `s3`; en dev viene en `s3`, contra SeaweedFS; en producción es obligatoria) y, solo si es `s3`, `S3_REGION`, `S3_BUCKET` y `S3_BUCKET_UPLOADS`. Del storage también son opcionales `S3_ENDPOINT`, `S3_PUBLIC_ENDPOINT` y `S3_FORCE_PATH_STYLE`, y las keys `S3_BACKEND_ACCESS_KEY`/`S3_BACKEND_SECRET_KEY` van las dos o ninguna (en prod, ninguna: se usa el IAM Role). Ver la tabla de [infrastructure/docker/README.md](../infrastructure/docker/README.md).

La lista completa, con qué usa cada variable, está en el [README de Docker](../infrastructure/docker/README.md#variables).

Si corrés el backend fuera de Docker (`npm run start:dev` en `backend/`), usá `backend/.env.example` → `backend/.env`: es igual, pero incluye `DATABASE_URL` apuntando a `localhost:5432`, el puerto que expone el Postgres del compose de desarrollo.

> Regla del proyecto: si agregás una variable de entorno nueva, actualizá `.env.example` en el mismo commit (ver [CONTRIBUTING.MD](CONTRIBUTING.MD)).

---

## 4. Iniciar el entorno de desarrollo con Docker

El entorno de desarrollo está compuesto por tres servicios principales:

- **Backend** — API NestJS.
- **Frontend** — Aplicación React/Vite.
- **PostgreSQL** — Base de datos de desarrollo.

> Además hay un contenedor `migrate` (aplica las migraciones, carga el seed mínimo y regenera el cliente de Prisma antes de que arranque el backend), Nginx, SeaweedFS (S3 local) con su backup, el [conversor de vistas previas](../services/file-converter/README.md) y dos herramientas opcionales, Adminer y Swagger UI (`openapi-docs`): ver [Verificar la documentación OpenAPI](#verificar-la-documentación-openapi).

Con el `Makefile` de la raíz del repositorio, todo el flujo de desarrollo se maneja mediante comandos breves.

No hace falta levantar todo siempre. Elegí el comando según lo que estés haciendo:

| Estoy… | Comando | Qué levanta |
| --- | --- | --- |
| Trabajando en el frontend **con mocks** | `make frontend-up` | Solo el frontend (sin backend ni base de datos) |
| Trabajando en el frontend contra la API real, o en todo | `make dev-up` | Todo menos Adminer y Swagger |
| Trabajando en el backend | `make backend-up` | PostgreSQL + migrate + backend (espera a que esté sano) |
| En el backend, subiendo archivos | `make backend-up` y `make storage-up` | Suma SeaweedFS (S3 local) y el conversor de vistas previas. Cómo usarlo y mirar los buckets: [guía de almacenamiento](arquitectura/almacenamiento.md) |
| Necesitando Adminer o Swagger | `make tools-up` | Adminer (`:8080`) y Swagger UI (`:8081`) |
| Probando el backup de la base | `make backup-up` | El cron de backup diario (no va con `storage-up`) |

Iniciá todos los servicios en segundo plano:

```bash
make dev-up
```

> `make dev-up` ya no levanta Adminer ni Swagger UI: están en el perfil `tools` (`make tools-up`). Los detalles de los perfiles están en el [README de Docker](../infrastructure/docker/README.md#development-profiles-and-roles).

Consultá el estado de los contenedores:

```bash
make ps
```

Seguí los registros de todos los servicios:

```bash
make dev-logs
```

Para ver todos los comandos disponibles:

```bash
make help
```

---

## 5. Primeros pasos después de iniciar

### Migraciones Prisma

No hace falta aplicarlas a mano: cada vez que se levanta el entorno, el contenedor `migrate` aplica las migraciones existentes (`prisma migrate deploy`), carga el seed mínimo y regenera el cliente de Prisma, y el backend espera a que termine.

Crear o aplicar una migración **nueva** (`make migrate-create name=<nombre>`, `make migrate-dev`) se hace dentro del contenedor del backend, así que **el backend tiene que estar levantado primero** (`make backend-up`). `make migrate-dev` corre `prisma migrate dev`, que es interactivo y, si detecta que la base no coincide con el historial de migraciones, puede proponer borrarla.

El procedimiento completo de migraciones se explica en [Migraciones de base de datos con Prisma](database/Prisma/Migrations.md).

### Cargar datos iniciales y datos de prueba

`make seed` carga lo mínimo para que el sistema funcione (los estados de la tabla `status`). Es idempotente y es el mismo que corren el contenedor `migrate`, el deploy y los tests de integración, así que no hace falta correrlo a mano. `make populate` carga los datos de demostración y es solo para desarrollo:

```bash
make populate
```

Además de los datos de demo (rubros, proveedores, fábricas y encargados), `make populate` crea **un usuario por rol** para probar el ingreso y los permisos:

| Usuario | Contraseña | Rol |
| --- | --- | --- |
| `admin` | `admin123` | Administrador del Sistema (AS) |
| `recepcion` | `recepcion123` | Encargado de Recepción (ERP) |
| `cotizacion` | `cotizacion123` | Encargado de Cotización (EC) |
| `tecnico` | `tecnico123` | Administrativo Técnico (AT) |
| `taller` | `taller123` | Jefe de Taller (JT) |
| `reportes` | `reportes123` | Encargado de Reportes (ER) |
| `superadmin` | `superadmin123` | Todos los roles (JT, ERP, EC, ER, AT, AS) |

Qué puede hacer cada rol está en [roles y permisos](conceptos-transversales/roles-y-permisos.md).

Las contraseñas están definidas en `DEV_USERS` (`backend/src/subsystems/identity/infrastructure/bootstrap/dev-users.seed.ts`) y en la base se guarda solo su hash. **Son públicas**: sirven únicamente en bases de desarrollo descartables; no siembres una base compartida. `make populate` no corre con `NODE_ENV=production`. Si los usuarios ya existen, no los toca (ni cambia su contraseña); para empezar de cero, `make db-reset` (vacía la base, reaplica las migraciones y carga el seed y los datos de demostración).

### Verificar el backend

La API del backend está disponible en:

```text
http://localhost:3000
```

### Verificar el frontend

El frontend está disponible en:

```text
http://localhost:5173
```

> El frontend se ejecuta dentro de su propio contenedor Docker. Su código fuente se monta dentro del contenedor durante el desarrollo, lo que permite reflejar cambios sin reconstruir la imagen en el flujo habitual de desarrollo.

### Verificar la documentación OpenAPI

Swagger UI sirve el contrato de la API (`docs/api-contract/openapi/`) en:

```text
http://localhost:8081
```

No arranca con `make dev-up`: está en el perfil `tools`. Levantalo con `make tools-up` (junto con Adminer, en `http://localhost:8080`) y bajalo con `make tools-stop`.

Se ejecuta en su propio contenedor (`openapi-docs`), separado del backend, por lo que el contrato sigue siendo legible incluso si el backend está detenido o falla.

«Try it out» envía las solicitudes desde tu navegador al servidor elegido en la página, entre los dos que declara `servers` en `openapi.yaml`:

- `http://localhost/api` (el predeterminado): a través de Nginx, como el frontend. Es el que hay que usar para los endpoints de sesión, porque la cookie `refresh_token` tiene `Path=/api/auth` y el navegador solo la envía a URLs bajo `/api/auth`.
- `http://localhost:3000`: el backend directo, sin Nginx y sin `/api`. Funciona todo salvo `/auth/refresh` y `/auth/logout`, que nunca reciben la cookie.

Como la página se encuentra en un origen diferente (`:8081`), el backend debe permitirlo mediante CORS: ver `ALLOWED_ORIGINS` en la [sección 3](#3-clonar-el-repositorio-y-configurar-variables-de-entorno).

Después de editar el contrato, ejecutá `make openapi-docs-build` y recargá la página con `Ctrl+F5`. No hace falta reiniciar `openapi-docs`: lee `build/openapi.yaml` en cada carga.

### Acceder al conjunto de servicios mediante Nginx

Además de acceder directamente a cada servicio por su propio puerto, el
entorno de desarrollo incluye un **proxy inverso Nginx**, expuesto en:

    http://localhost

Nginx dirige las solicitudes entrantes según la ruta de la URL:

| Ruta | Destino |
| -------- | -------------------------------- |
| `/` | `frontend-dev` (servidor de desarrollo Vite) |
| `/api/*` | `backend` (API) |

**Por qué existe:** permite acceder al frontend y al backend mediante un
único origen, exactamente como en producción. Esto evita configurar CORS
en desarrollo y detecta problemas de enrutamiento de forma temprana, antes de que
aparezcan por primera vez en un despliegue de producción.

**Puertos directos y Nginx — cuándo usar cada uno:**

- Usá `localhost:3000` / `localhost:5173` directamente cuando depures un
  servicio de forma aislada (por ejemplo, al comprobar las respuestas directas del backend o usar
  las herramientas de desarrollo de Vite sin el proxy de por medio).
- Usá `localhost` (puerto 80, mediante Nginx) para verificar que el enrutamiento entre
  frontend y backend se comporte como en producción.

Ambos funcionan al mismo tiempo: Nginx no reemplaza los puertos directos;
es una forma adicional de acceder a los mismos servicios.

> Si `http://localhost` devuelve `502 Bad Gateway`, Nginx está ejecutándose, pero el
> servicio al que dirige la solicitud (backend o frontend-dev) todavía no responde:
> comprobalo con `make ps` y el comando `*-logs` correspondiente.
> En cambio, un `404` desde `/api/*` significa que la solicitud llegó al
> backend correctamente: el proxy funciona, pero la ruta o endpoint
> todavía no existe.

### Acceder a los contenedores para depurar

Backend:

```bash
make backend-shell
```

Frontend:

```bash
make frontend-shell
```

PostgreSQL:

```bash
make shell-db
```

---

## 6. Flujo de desarrollo

La configuración Docker Compose de desarrollo está diseñada para ofrecer un ciclo rápido de retroalimentación.

Los directorios de código fuente del backend y frontend se montan en sus respectivos contenedores mediante **montajes de enlace (bind mounts)**. Esto significa que los archivos editados en la máquina anfitriona están disponibles directamente dentro del contenedor correspondiente.

Como resultado:

- Los cambios de código del backend pueden detectarse sin reconstruir la imagen Docker.
- Los cambios de código del frontend pueden detectarse mediante el servidor de desarrollo Vite.
- Las dependencias y el entorno del contenedor permanecen aislados dentro de Docker.
- Los datos de PostgreSQL se almacenan en un volumen Docker y persisten entre reinicios normales del contenedor.

### Cuándo reconstruir

Un cambio normal de código **no** requiere reconstruir la imagen.

Por ejemplo:

```bash
make backend-restart
```

o:

```bash
make frontend-restart
```

pueden usarse cuando un servicio específico necesita reiniciarse.

Reconstruí la imagen afectada cuando cambies su Dockerfile:

```bash
make backend-build
make frontend-build
```

O reconstruí todo:

```bash
make dev-build
```

### Cambió el `.env`

`make backend-restart` **no** vuelve a leer `infrastructure/docker/.env.dev`: el contenedor tiene que recrearse.

```bash
make backend-env    # recrea el backend y espera a que esté sano (.env.dev)
make frontend-env   # reinicia el frontend (frontend/.env.local)
make env-reload     # las dos cosas
```

Cambiar `POSTGRES_USER`, `POSTGRES_PASSWORD` o `POSTGRES_DB` no modifica una base que ya existe: usá `make db-reset`.

### Polling de Vite: cómo ve el frontend los cambios de código

Dentro de Docker, en Windows y Mac, el código del frontend llega al contenedor por un bind mount que **no avisa** cuando un archivo cambia: sin ese aviso, Vite no se entera de que guardaste y habría que reiniciar el contenedor para ver el cambio. Por eso el compose de desarrollo prende el **polling** (`VITE_WATCH_POLLING=true`): en vez de esperar el aviso, Vite recorre todos los archivos cada tanto y compara.

El polling tiene un costo. Cada vuelta lee los metadatos de todo el árbol del frontend a través del bind mount, que es lento. Con el intervalo por defecto de Vite (100 ms) eso son 10 vueltas por segundo: el contenedor del frontend gastaba alrededor de **50 % de CPU aun sin tocar nada**, y mantenía ocupado el acceso a los archivos de Windows, que el backend usa por el mismo camino.

El intervalo se controla con **`VITE_WATCH_INTERVAL`** (milisegundos entre vueltas):

- **Por defecto es 1000** (1 s): se revisa 10 veces menos que con el valor de Vite, y un cambio de código aparece como mucho 1 s después de guardar, que casi no se nota.
- **Bajalo** (500) si querés que los cambios se vean más rápido; **subilo** (2000–5000) si la máquina anda justa de CPU, sabiendo que cada cambio tarda hasta ese tiempo en verse.
- Se cambia en `infrastructure/docker/.env.dev` (el comentario de `.env.example` lo explica). Después hay que **recrear** el contenedor del frontend con `make dev-up`: `make frontend-restart` y `make frontend-env` no releen el compose. No uses `make frontend-up` para esto, porque prende los mocks.
- Fuera de Docker el polling está apagado y la variable no hace nada: ahí el sistema de archivos avisa los cambios y no cuesta CPU.

Para ver cuánta CPU gasta el frontend en reposo:

```bash
docker stats --no-stream torneria-frontend-dev
```

### Cambiaron las dependencias (`package-lock.json`)

```bash
make deps            # backend y frontend
make backend-deps    # solo el backend
make frontend-deps   # solo el frontend
```

Reconstruyen la imagen y recrean el contenedor con un `node_modules` nuevo (en un volumen anónimo que Compose reutiliza si no se renueva). La base de datos no se toca. Si trabajás con mocks: `make frontend-deps VITE_USE_MOCKS=true`.

### Reiniciar la base de datos de desarrollo

Si necesitás una base de datos PostgreSQL local vacía, usá:

```bash
make db-reset
```

Vacía la base, reaplica las migraciones, carga el seed y los datos de demostración y reinicia el backend. No toca los demás volúmenes (SeaweedFS conserva los archivos ya subidos, que quedan huérfanos en el bucket).

**Advertencia:** esto elimina los datos locales de PostgreSQL.

Para borrar **todo** (contenedores y volúmenes, incluido el storage local):

```bash
make nuke-v
```

y después `make dev-up` (que vuelve a aplicar las migraciones y el seed) y `make populate`. `make nuke` borra los contenedores y conserva los volúmenes; para solo frenar, `make dev-stop`.

### Frontend sin backend y sus pruebas

El frontend también puede ejecutarse **sin backend**, con la API simulada en el navegador ([ADR-011](decisiones/011-frontend-api-mocks.md)). Sirve para trabajar en pantallas cuyo endpoint todavía no existe y es lo que usan las pruebas E2E del frontend.

**Dentro de Docker** (no hace falta Node.js): `make frontend-up` levanta solo el frontend, con los mocks prendidos, sin backend ni base de datos. Para volver a la API real, `make dev-up`.

**Fuera de Docker** requiere Node.js 22. Desde `frontend/`, con `VITE_USE_MOCKS=true` en `frontend/.env.local`:

```bash
npm ci
npm run dev
```

`npm ci` instala exactamente las versiones de `package-lock.json` y nunca lo modifica (`npm install` puede reescribirlo).

Las peticiones a `/api` las responden los mocks, con datos de prueba que vuelven a su estado inicial al recargar la página. Sin esa variable, o con `false`, van al backend real. Los usuarios de prueba y el detalle de los mocks están en [mocks de la API](arquitectura/frontend-mocks.md).

Para las pruebas E2E del frontend ([ADR-012](decisiones/012-frontend-e2e-tests.md)), la primera vez hay que instalar el navegador de Playwright:

```bash
npx playwright install chromium
```

Después, desde `frontend/`:

```bash
npm run test:e2e:sprint1
```

Las pruebas levantan solas el frontend con los mocks en el puerto 5180: no hace falta tener nada corriendo. Las de los sprints cerrados (`npm run test:e2e:sprint1` y `test:e2e:sprint2`) tienen que pasar siempre. Más opciones en [pruebas del frontend](testing/pruebas-frontend.md).

---

## 7. Producción

Iniciá el entorno de producción:

```bash
make prod-up
```

Si cambiaron los Dockerfile o las dependencias, reconstruí las imágenes de producción:

```bash
make prod-build
```

Seguí los registros de producción:

```bash
make prod-logs
```

Detené el entorno de producción:

```bash
make prod-down
```

El entorno de producción usa:

```text
infrastructure/docker/docker-compose.prod.yaml
```

y:

```text
infrastructure/docker/.env.prod
```

El entorno de producción difiere del de desarrollo en varios aspectos importantes:

- El backend usa la **etapa de producción** de su Dockerfile.
- El código de la aplicación se compila antes de ejecutarse.
- No se usan los montajes de enlace de desarrollo.
- PostgreSQL no se expone directamente a la máquina anfitriona.
- PostgreSQL usa un volumen Docker persistente para sus datos.
- Los servicios están configurados para producción, en lugar de flujos de desarrollo.

Los valores reales de producción van en:

```text
infrastructure/docker/.env.prod
```

Se crea a partir de `.env.example`, pero con `NODE_ENV=production`, una contraseña de base de datos propia, secretos JWT generados para producción (nunca los de ejemplo ni los de `.env.dev`) y sin `ALLOWED_ORIGINS`.

Nunca incluyas este archivo en un commit del repositorio.

---

## 8. Problemas frecuentes

| Síntoma | Causa probable / solución |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `port is already allocated` | Otro proceso usa uno de los puertos requeridos por los servicios. Cambiá el lado del host del mapeo en `docker-compose.dev.yaml` (por ejemplo `"5433:5432"`); no cambies `PORT` en `.env.dev`. |
| El backend no puede conectarse a la base de datos | En Docker, no definas `DATABASE_URL` en `.env.dev`: la arma el compose con host `postgres`. Fuera de Docker (`backend/.env`), el host es `localhost`. |
| `format:check` del backend falla en archivos que no tocaste | Tienen CRLF en tu copia de trabajo (Windows). Ver [En Windows: finales de línea](#en-windows-finales-de-línea). |
| Falla la validación de entorno al iniciar | El log del backend lista cada variable con su error. Comprobá que estén **todas** las de `.env.example` (`NODE_ENV`, `PORT`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, y `DATABASE_URL` fuera de Docker), que los secretos tengan 32 caracteres o más y que sean **distintos entre sí**. |
| Error de Prisma porque no encuentra `schema.prisma` | Reconstruí la imagen del backend con `make backend-build` o `make dev-build` si la imagen Docker contiene una compilación desactualizada o incompleta. |
| Los cambios de código no se reflejan en el backend | Confirmá que el montaje de enlace del backend esté activo en la configuración Compose de desarrollo. |
| Los cambios de código no se reflejan en el frontend | Confirmá que el montaje de enlace del frontend y el servidor de desarrollo Vite se ejecuten correctamente dentro del contenedor del frontend. |
| El contenedor del frontend gasta ~50 % de CPU sin hacer nada | Es el polling de Vite con un intervalo muy corto. Definí `VITE_WATCH_INTERVAL` (por defecto 1000 ms) en `.env.dev` y recreá el frontend con `make dev-up`. Ver [Polling de Vite](#polling-de-vite-cómo-ve-el-frontend-los-cambios-de-código). |
| El backend se cae al arrancar con `ENOMEM: not enough memory, scandir 'src'` (Windows) | La VM de WSL 2 se quedó sin memoria libre porque la caché del kernel la ocupa. Configurá `%USERPROFILE%\.wslconfig` con `autoMemoryReclaim=gradual`, ejecutá `wsl --shutdown` y volvé a levantar con `make dev-up`. Ver [memoria de WSL 2](#en-windows-memoria-de-wsl-2-wslconfig). |
| Los cambios de dependencias no se reflejan | `make deps` (o `make backend-deps` / `make frontend-deps`): reconstruyen la imagen y renuevan el volumen de `node_modules`. `make backend-build` solo no alcanza. |
| Cambié `.env.dev` y el backend sigue con los valores viejos | `make backend-restart` no relee el archivo: usá `make backend-env`. |
| `prisma generate` falla con `EACCES` en `src/generated/prisma` | El contenedor `migrate` sigue usando una imagen vieja de producción. Reconstruila con `make backend-deps` (o `make dev-build`). |
| Todas las pruebas E2E del frontend fallan en milisegundos con `Executable doesn't exist` | Falta el navegador de Playwright: ejecutá `npx playwright install chromium` desde `frontend/`. Pasa la primera vez y cada vez que se actualiza Playwright. |
| `npm run lint` del frontend falla en archivos de `e2e/.report/` | Quedó el reporte de una prueba fallida y ESLint no ignora esa carpeta. Borrá `frontend/e2e/.report` y `frontend/e2e/.results`. |
| Desaparecieron los datos de la base de datos | `make nuke-v` elimina el volumen Docker que contiene la base de datos de desarrollo (y el storage local). Para una base vacía sin borrar los demás volúmenes, usá `make db-reset`. |
| `http://localhost:8081` o `:8080` no responden | Swagger UI y Adminer no arrancan con `make dev-up`: levantalos con `make tools-up`. |
| Swagger UI no refleja un cambio del contrato | Ejecutá `make openapi-docs-build` y recargá con `Ctrl+F5`. Swagger lee `build/openapi.yaml`, que solo regenera `openapi-build`. |
| «Try it out» de Swagger falla con un error de CORS | `ALLOWED_ORIGINS` en `.env.dev` debe incluir `http://localhost:8081`. Recreá el contenedor del backend después de cambiarlo. |
| «Try it out» de Swagger devuelve `404` | La solicitud llegó al backend, pero la ruta no existe. Comprobá el servidor elegido en Swagger: `http://localhost/api` (a través de Nginx) o `http://localhost:3000` (directo, sin `/api`); el prefijo `/api` solo existe en Nginx. |
| `/auth/refresh` o `/auth/logout` fallan desde Swagger | Usá el servidor `http://localhost/api`: la cookie de sesión solo se envía a URLs bajo `/api/auth`. |

---

## 9. Referencia de comandos

### Para todo el entorno

| Comando | Qué hace |
| ----------------- | -------------------------------------------------------------------------------- |
| `make dev-env` | Crea `.env.dev` y `.env.storage.dev` desde los `.example` (`FORCE=1` los reemplaza, con `.bak`) |
| `make dev-up` | Inicia postgres, migrate, backend, frontend, Nginx y storage (desarrollo). Sin Adminer ni Swagger |
| `make dev-build` | Reconstruye todas las imágenes e inicia los servicios (usar después de cambiar un Dockerfile) |
| `make dev-stop` | Detiene todos los contenedores (tools y storage incluidos) sin borrar nada; `make dev-up` retoma |
| `make nuke` | Elimina los contenedores y los huérfanos; **conserva los volúmenes**. No es de uso diario |
| `make nuke-v` | Elimina los contenedores **y los volúmenes** (base de datos y storage locales). Para una base vacía, `make db-reset` |
| `make dev-logs` | Registros en vivo de todos los servicios |
| `make ps` | Estado de los contenedores (tools y storage incluidos) |
| `make env-reload` | Aplica un `.env` modificado: recrea el backend y reinicia el frontend |
| `make deps` | Reinstala las dependencias de backend y frontend (tras cambiar un `package-lock.json`) |
| `make tools-up` / `make tools-stop` | Levanta / detiene Adminer (`:8080`) y Swagger UI (`:8081`) |
| `make storage-up` | Levanta SeaweedFS (S3 local), crea los buckets y levanta el conversor de vistas previas |
| `make backup-up` | Levanta el cron de backup diario de la base |
| `make prod-up` | Inicia el entorno de producción |
| `make prod-build` | Reconstruye todas las imágenes de producción e inicia el entorno de producción |
| `make prod-logs` | Registros en vivo de producción |
| `make prod-down` | Detiene el entorno de producción |

### Para el backend

| Comando | Qué hace |
| ---------------------- | ---------------------------------- |
| `make backend-up` | Levanta solo el backend (con postgres y migrate) y espera a que esté sano |
| `make backend-env` | Recrea el backend para que lea el `.env.dev` modificado |
| `make backend-deps` | Reinstala solo las dependencias del backend |
| `make backend-restart` | Reinicia solo el contenedor del backend (no relee el `.env`) |
| `make backend-logs` | Registros en vivo solo del backend |
| `make backend-shell` | Consola dentro del contenedor del backend |
| `make backend-build` | Reconstruye solo la imagen del backend |
| `make migrate-dev` | Ejecuta migraciones Prisma (el backend tiene que estar levantado) |
| `make seed` | Carga el seed mínimo (los estados); corre también en el deploy y en los tests de integración |
| `make populate` | Carga datos de demostración y un usuario por rol (solo desarrollo; ver [datos de prueba](#cargar-datos-iniciales-y-datos-de-prueba)) |
| `make db-reset` | Vacía la base, reaplica las migraciones, carga el seed y los datos de demostración y reinicia el backend (no toca el storage) |

### Para la documentación OpenAPI

| Comando | Qué hace |
| ------------------------- | -------------------------------------------------------------------- |
| `make openapi-docs-build` | Valida y vuelve a empaquetar el contrato OpenAPI (luego `Ctrl+F5` en Swagger) |
| `make openapi-docs-logs` | Registros en vivo del servicio Swagger UI |

### Para el frontend

| Comando | Qué hace |
| ----------------------- | ----------------------------------- |
| `make frontend-up` | Levanta solo el frontend **con mocks**, sin backend ni base de datos (API real: `make dev-up`) |
| `make frontend-env` | Reinicia el frontend para que lea `frontend/.env.local` (conserva mocks o API real) |
| `make frontend-deps` | Reinstala solo las dependencias del frontend (con mocks: `VITE_USE_MOCKS=true`) |
| `make frontend-restart` | Reinicia solo el contenedor del frontend |
| `make frontend-logs` | Registros en vivo solo del frontend |
| `make frontend-shell` | Consola dentro del contenedor del frontend |
| `make frontend-build` | Reconstruye solo la imagen del frontend |

### Para la base de datos

| Comando | Qué hace |
| --------------- | -------------------- |
| `make shell-db` | psql dentro de Postgres |

---

## 10. Convenciones relacionadas

- Ramas, commits (Conventional Commits) y PR: ver [CONTRIBUTING.MD](CONTRIBUTING.MD).
- Decisiones de arquitectura: ver los ADR en [`docs/decisiones/`](decisiones/).
- Organización de infraestructura Docker: ver [`infrastructure/docker/README.md`](../infrastructure/docker/README.md).
- Las configuraciones Docker Compose se encuentran en `infrastructure/docker/`.
- Las variables de entorno de desarrollo se almacenan en `infrastructure/docker/.env.dev`.
- Las variables de entorno de producción se almacenan en `infrastructure/docker/.env.prod`.
