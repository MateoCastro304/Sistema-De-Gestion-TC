# Frontend — Tornería Castro

SPA de gestión del taller (React + TypeScript).

## Requisitos

- Node.js 22 (la misma versión que usan la CI y la imagen Docker)

## Primeros pasos

El flujo habitual corre el frontend en Docker (`make dev-up`, o `make frontend-up` para trabajar con mocks): ver [SETUP.md](../docs/SETUP.md). Para correrlo en el host:

```bash
npm ci                       # instala exactamente lo de package-lock.json, sin modificarlo
cp .env.example .env.local   # ajustar VITE_API_URL si es necesario
npm run dev
```

## Scripts

| Comando           | Descripción                       |
| ----------------- | --------------------------------- |
| `npm run dev`     | Servidor de desarrollo            |
| `npm run build`   | Compilación de producción en `dist/` |
| `npm run preview` | Sirve la compilación para verificarla |
| `npm run lint`    | Linter                            |
| `npm run test:e2e` | Tests E2E con Playwright (ver [pruebas del frontend](../docs/testing/pruebas-frontend.md)) |

Para trabajar sin backend, los mocks de la API se prenden con `VITE_USE_MOCKS=true` en `.env.local` (ver [mocks de la API](../docs/arquitectura/frontend-mocks.md)).

## Estructura

El código de `src/` se organiza en `app/` (arranque, rutas y layout), `features/` (módulos de negocio),
`shared/` (infraestructura técnica), `domain/` (tipos y reglas de negocio compartidos, como los roles),
`api-contract/` (reservada para los tipos generados del contrato), `styles/` y `assets/`. Qué va en cada carpeta y qué puede importar cada una está en la
[estructura del frontend](../docs/arquitectura/frontend-estructura.md); la arquitectura completa, en
[arquitectura del frontend](../docs/arquitectura/frontend.md).
