# Arquitectura del sistema — Visión general

Este documento describe la arquitectura de alto nivel del sistema de gestión de Tornería Castro SRL. Las decisiones técnicas detalladas están en los [ADR](../decisiones/).

---

## Contexto y alcance

El sistema de gestión es una aplicación web de uso interno. Lo utilizan el personal administrativo (EC, ERP, A, ER, AT, AS) y el personal de taller (JT). Para enviar el informe de cotización al cliente se comunica con dos sistemas externos: el **Servidor de Correo (SC)** y el **Servidor de Mensajería (SM)**, definidos como actores en el [catálogo de actores](../dominio/04-actores-y-casos-de-uso.md#11-catálogo) y tratados en [ADR-007](../decisiones/007-mail-integration.md) y [ADR-008](../decisiones/008-whatsapp-integration.md).

```mermaid
flowchart TB
    ADM([Personal administrativo<br/>EC, ERP, A, ER, AT, AS])
    TAL([Personal de taller<br/>JT])
    SIS["Sistema de gestión<br/>Tornería Castro SRL"]
    SC[/Servidor de Correo/]
    SM[/Servidor de Mensajería/]

    ADM --> SIS
    TAL --> SIS
    SIS -->|Informe de cotización| SC
    SIS -->|Informe de cotización| SM
```

> Los roles del diagrama se conservan como estaban documentados. El rol `A` no figura en el [catálogo de actores del dominio](../dominio/04-actores-y-casos-de-uso.md#11-catálogo); ver [inconsistencias documentales](../seguimiento/inconsistencias-documentales.md#roles-y-permisos).

---

## Bloques y responsabilidades

Vista de contenedores dentro del sistema:

```
┌─────────────────────────────────────────────────────────┐
│                   Tornería Castro SRL                    │
│                   Sistema de gestión                    │
│                                                         │
│          ┌───────────────┐                              │
│          │   Frontend    │                              │
│          │ (React SPA)   │                              │
│          └───────┬───────┘                              │
│                  │ REST (Nginx)                         │
│          ┌───────▼───────┐   HTTP interno               │
│          │   Backend    ├──────────────► Servicio PDF   │
│          │  (NestJS)    │               (Python)       │
│          └───────┬───────┘                              │
│                  │                                      │
│          ┌───────▼───────┐                              │
│          │  PostgreSQL   │                              │
│          └───────────────┘                              │
│                                                         │
│          ┌───────────────┐                              │
│          │  Amazon S3    │  ← Planos, fotos y diseños    │
│          │ (almacén de   │    3D vinculados a cada       │
│          │   objetos)    │    pieza                      │
│          └───────────────┘                              │
└─────────────────────────────────────────────────────────┘
```

> El servicio PDF y Amazon S3 están **planificados** ([ADR-004](../decisiones/004-generate-pdf.md), [ADR-009](../decisiones/009-deploy-infrastructure.md)); todavía no existen. En desarrollo, el almacenamiento de objetos es SeaweedFS, compatible con S3.

### Frontend

El frontend es una **SPA React + TypeScript** compilada con Vite y servida como archivos estáticos mediante Nginx. Ver [ADR-006](../decisiones/006-frontend-stack.md) para los fundamentos completos y las bibliotecas complementarias, y la [arquitectura del frontend](frontend.md) para sus capas, su relación con el backend, los mocks de la API y las pruebas.

La SPA se organiza en las siguientes secciones principales:

- **Solicitud de Cotizaciones** — Listado, detalle, creación y adjudicación.
- **Clientes** — CRUD de encargado, fábrica y rubros.
- **Gestión** — CRUD de proveedores, CRUD de materiales, CRUD de Tipo de Proceso.
- **Administración** — CRUD de usuarios, CRUD de empleados.

### Backend

El backend es un monolito modular con un hexágono por subsistema ([ADR-013](../decisiones/013-arquitectura-interna-backend.md), [ADR-014](../decisiones/014-subsistemas.md)). Los subsistemas, la responsabilidad de cada uno y su estado de implementación están en la [arquitectura del backend](backend.md#subsistemas).

### Servicios de soporte

- **Servicio PDF (Python), planificado:** proceso auxiliar que generará los PDF; el backend lo invocará por HTTP interno ([ADR-004](../decisiones/004-generate-pdf.md)). Todavía no existe.
- **PostgreSQL:** datos relacionales persistentes ([ADR-002](../decisiones/002-data-base.md)).
- **Amazon S3:** almacenamiento persistente de objetos (planos, fotos, diseños 3D y PDF generados), abstraído mediante un servicio de almacenamiento para poder cambiar el proveedor sin afectar la lógica de negocio ([ADR-009](../decisiones/009-deploy-infrastructure.md)). En desarrollo se usa SeaweedFS, compatible con S3 (ver el [README de Docker](../../infrastructure/docker/README.md)); el almacenamiento de producción todavía no está configurado.

---

## Principios y restricciones

**Sin sobrediseño para esta escala.** Sin Redis, Kafka, Kubernetes ni Event Sourcing. El sistema es un monolito modular con un proceso Python auxiliar para PDF (planificado). Es suficiente y mantenible para el equipo y el volumen actuales (ver [ADR-009](../decisiones/009-deploy-infrastructure.md)).

**Separación de información pública y privada desde el backend.** Los endpoints que devuelven datos de cotización al frontend tienen dos variantes: una con datos completos (roles administrativos) y otra sin costos ni márgenes (JT). El filtrado nunca se realiza únicamente en el frontend. Las reglas de visibilidad se explican en [roles y permisos](../conceptos-transversales/roles-y-permisos.md).

**Despliegue ([ADR-009](../decisiones/009-deploy-infrastructure.md), pendiente de aprobación).** Docker Compose en una única instancia Amazon EC2, con Nginx como proxy inverso y punto de entrada HTTPS, PostgreSQL como contenedor con almacenamiento persistente y GitHub Actions para CI/CD ([ADR-010](../decisiones/010-continuous-integration.md)); CloudWatch para métricas y registros de infraestructura, y Sentry para el seguimiento de errores de la aplicación. Hoy existen la composición de producción (Nginx en el puerto 80, todavía sin HTTPS) y la CI; el despliegue en EC2, HTTPS, CloudWatch y Sentry están planificados.

---

## Decisiones de arquitectura (ADR)

El estado de cada decisión (propuesta, pendiente, aceptada) está en el encabezado de su ADR, y no se repite acá. Las diferencias entre lo que dicen algunos ADR y el código están registradas en [inconsistencias documentales](../seguimiento/inconsistencias-documentales.md).

| Decisión | ADR |
| --- | --- |
| Framework del backend | [ADR-001](../decisiones/001-backend-framework.md) |
| Base de datos | [ADR-002](../decisiones/002-data-base.md) |
| ORM | [ADR-003](../decisiones/003-orm.md) |
| Generación de PDF | [ADR-004](../decisiones/004-generate-pdf.md) |
| Autenticación y autorización | [ADR-005](../decisiones/005-autentication.md) |
| Tecnologías del frontend | [ADR-006](../decisiones/006-frontend-stack.md) |
| Integración de correo | [ADR-007](../decisiones/007-mail-integration.md) |
| Integración de WhatsApp | [ADR-008](../decisiones/008-whatsapp-integration.md) |
| Infraestructura de despliegue y almacenamiento de archivos | [ADR-009](../decisiones/009-deploy-infrastructure.md) |
| Integración continua | [ADR-010](../decisiones/010-continuous-integration.md) |
| Simulación de la API en el frontend (MSW) | [ADR-011](../decisiones/011-frontend-api-mocks.md) |
| Pruebas E2E del frontend (Playwright) | [ADR-012](../decisiones/012-frontend-e2e-tests.md) |
| Arquitectura interna del backend: monolito modular con hexágono por subsistema | [ADR-013](../decisiones/013-arquitectura-interna-backend.md) |
| Subsistemas del backend | [ADR-014](../decisiones/014-subsistemas.md) |
| Archivos de las solicitudes, piezas e ítems de cotización | [ADR-015](../decisiones/015-archivos-de-cotizacion.md) |
| Tabla `status`: los estados como datos | [ADR-016](../decisiones/016-tabla-de-estados.md) |

---

## Documentación relacionada

- [Requisitos no funcionales](../dominio/03-requerimientos.md) (RNF01–RNF21): rendimiento, seguridad, confiabilidad y portabilidad.
- [Configuración del entorno](../SETUP.md) y [migraciones](../database/Prisma/Migrations.md).
- [Contrato vigente de la API](../api-contract/) (el `API_CONTRACT_SPRINT_<n>.md` de número más alto) y [OpenAPI](../api-contract/openapi/openapi.yaml).
