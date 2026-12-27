import type { Config } from 'jest';
import { availableParallelism } from 'node:os';

/**
 * Workers de la corrida completa, cada uno con su base (ver `worker-database.ts`).
 * Por defecto, la mitad de los núcleos y como mucho 3; `INT_WORKERS` lo cambia,
 * de 1 a 4: cada worker suma memoria y no cualquier máquina la aguanta.
 */
const requested = Number(process.env.INT_WORKERS) || Math.min(3, Math.floor(availableParallelism() / 2));
const workers = Math.min(4, Math.max(1, Math.trunc(requested)));

/**
 * Corrida completa de integración (`npm run test:int:all`): una entrada por
 * worker, y cada una carga su parte de las suites en un mismo registro de
 * módulos de Jest. Ver `int-all/load-shard.ts`.
 *
 * Es igual a `jest-integration.config.ts` salvo por `displayName`, `testMatch`,
 * `maxWorkers` y `globals`. No lo importa: el cargador de configs de Jest no
 * resuelve imports relativos entre archivos `.ts` sin avisos ni errores de `tsc`.
 * Si cambia una de las dos, hay que cambiar la otra.
 */
const config: Config = {
  displayName: 'integration-all',
  rootDir: process.cwd(),
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: Array.from({ length: workers }, (_, index) => `<rootDir>/test/int-all/shard-${index + 1}.entry.spec.ts`),
  globals: { INT_SHARDS: workers },
  testTimeout: 30000,
  maxWorkers: workers,
  // Igual que en la config por suite: el proceso termina aunque haya quedado algo abierto.
  forceExit: true,
  globalSetup: '<rootDir>/test/shared/harness/global-setup.ts',
  globalTeardown: '<rootDir>/test/shared/harness/global-teardown.ts',
  setupFiles: ['<rootDir>/test/shared/harness/worker-database.ts'],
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
