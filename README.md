# Tornería Castro SRL — Sistema de Gestión

Aplicación web de uso interno para el taller de Tornería Castro SRL: clientes, proveedores, catálogos técnicos,
solicitudes y cotizaciones, órdenes de trabajo y reportes. Para entender qué hace el sistema y para quién,
empezá por la [visión general](docs/vision-general.md).

- **Backend:** NestJS + TypeScript, Prisma y PostgreSQL ([`backend/`](backend/README.md)).
- **Frontend:** SPA React + TypeScript con Vite ([`frontend/`](frontend/README.md)).
- **Conversor de vistas previas:** servicio Python que genera las miniaturas y las vistas web de los archivos
  ([`services/file-converter/`](services/file-converter/README.md)).
- **Infraestructura:** Docker Compose, con Nginx como punto de entrada ([`infrastructure/docker/`](infrastructure/docker/README.md)).

## Inicio rápido

Requisitos: Docker, Docker Compose y `make`.

```bash
# 1. Crear infrastructure/docker/.env.dev y .env.storage.dev a partir de los .example
make dev-env

# 2. La primera vez: construir las imágenes y levantar todo
make dev-build

# 3. Comprobar que los contenedores estén arriba
make ps
```

Con el entorno arriba:

| Qué | Dónde |
| --- | --- |
| La aplicación, a través de Nginx | `http://localhost` |
| El frontend (Vite) | `http://localhost:5173` |
| La API, directa | `http://localhost:3000` (o `http://localhost/api` a través de Nginx) |
| Swagger UI y Adminer | `http://localhost:8081` y `http://localhost:8080`, solo después de `make tools-up` |

Para cargar datos de demostración y un usuario por rol: `make populate`. Todos los comandos: `make help`.

La guía completa (variables de entorno, flujo de trabajo y problemas frecuentes) está en
**[docs/SETUP.md](docs/SETUP.md)**.

## Documentación

- [Índice de la documentación](docs/README.md): dominio, contrato de la API, arquitectura, decisiones (ADR) y pruebas.
- [Cómo colaborar](docs/CONTRIBUTING.MD): ramas, commits y pull requests.
- [Guía del harness de IA](.claude/README.md): cómo trabaja el equipo con Claude Code en este repositorio.
