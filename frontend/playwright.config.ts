import { defineConfig, devices } from '@playwright/test'

/**
 * Tests E2E del frontend (ver TESTING.md).
 *
 * Corren contra el dev server de Vite con los mocks de MSW prendidos
 * (VITE_USE_MOCKS=true): no hace falta backend ni base de datos. Cada
 * `page.goto` recarga la página y los mocks vuelven a su semilla, así que
 * cada test arranca con los mismos datos.
 *
 * Los tests se separan por sprint con etiquetas en el `describe`
 * (`@sprint1` a `@sprint4`) y cada sprint es un proyecto: se puede correr
 * uno solo con `--project=sprint-1`.
 */

/** Puerto propio para no chocar con el `npm run dev` de todos los días. */
const PORT = 5180
const BASE_URL = `http://localhost:${PORT}`
/** Build de los E2E (`npm run build:e2e`). Bajo node_modules: git y ESLint ya lo ignoran. */
const E2E_DIST = 'node_modules/.cache/dist-e2e'

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.spec.ts',
  outputDir: './e2e/.results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Un reintento también en la máquina de desarrollo: Chrome corta los pedidos en curso
  // (net::ERR_NETWORK_CHANGED) cuando Windows avisa un cambio de red, aunque vayan a
  // localhost, y eso hace fallar un test al azar en las corridas largas.
  retries: 1,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [['list'], ['html', { outputFolder: './e2e/.report', open: 'never' }]]
    : [['list'], ['html', { outputFolder: './e2e/.report', open: 'on-failure' }]],

  use: {
    baseURL: BASE_URL,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Cordoba',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Los mocks responden desde el Service Worker de MSW: tiene que poder
    // registrarse (Playwright los bloquea si se lo pide `serviceWorkers`).
    serviceWorkers: 'allow',
  },

  // `channel: 'chromium'` usa el modo headless nuevo de Chromium en vez del
  // "headless shell": en Windows el shell tarda 2 a 6 s en abrir cada pestaña
  // (una por test) y el nuevo, 0,3 s.
  projects: [
    {
      name: 'sprint-1',
      grep: /@sprint1/,
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
    {
      name: 'sprint-2',
      grep: /@sprint2/,
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
    {
      name: 'sprint-3',
      grep: /@sprint3/,
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
    {
      name: 'sprint-4',
      grep: /@sprint4/,
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
  ],

  // Los tests corren contra un build con mocks servido por `vite preview`: cada página carga
  // un bundle en vez de cientos de módulos sueltos del servidor de desarrollo (la suite
  // completa tarda ~1/3 menos). El build es en modo desarrollo porque los mocks solo
  // arrancan con import.meta.env.DEV (src/app/main.tsx); el de producción no los lleva.
  webServer: {
    command: `npm run build:e2e && npx vite preview --outDir ${E2E_DIST} --port ${PORT} --strictPort`,
    url: BASE_URL,
    // Nunca se reusa un servidor que ya esté corriendo: serviría un build viejo.
    reuseExistingServer: false,
    timeout: 120_000,
    // Las variables que ya están en el entorno le ganan a .env.local, así
    // que los mocks se prenden aunque el .env.local diga lo contrario.
    env: { VITE_USE_MOCKS: 'true', NODE_ENV: 'development' },
  },
})
