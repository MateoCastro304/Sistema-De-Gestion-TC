import type { Config } from 'jest';

/**
 * Corrida completa de integración (`npm run test:int:all`): una sola entrada
 * que carga todas las suites en un mismo registro de módulos de Jest.
 * Ver `int-all.entry.spec.ts`.
 *
 * Es igual a `jest-integration.config.ts` salvo por `displayName` y
 * `testMatch`. No lo importa: el cargador de configs de Jest no resuelve
 * imports relativos entre archivos `.ts` sin avisos ni errores de `tsc`.
 * Si cambia una de las dos, hay que cambiar la otra.
 */
const config: Config = {
  displayName: 'integration-all',
  rootDir: process.cwd(),
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/int-all.entry.spec.ts'],
  testTimeout: 30000,
  maxWorkers: 1,
  globalSetup: '<rootDir>/test/shared/harness/global-setup.ts',
  globalTeardown: '<rootDir>/test/shared/harness/global-teardown.ts',
  clearMocks: true,
  verbose: true,
  moduleFileExtensions: ['ts', 'js', 'json'],
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  transform: {
    '^.+\\.(t|j)sx?$': ['ts-jest', { tsconfig: '<rootDir>/test/tsconfig.json' }],
  },
  // Igual que en la config por suite: nada de node_modules se transforma.
  transformIgnorePatterns: ['/node_modules/'],
};

export default config;
