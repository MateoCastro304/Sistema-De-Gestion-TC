/**
 * Va en `setupFiles`: corre en cada worker antes de cada archivo de test, así la
 * URL ya apunta a la base del worker cuando la app la lee. Las suites borran
 * tablas enteras y no pueden compartirla. Las copias las crea `global-setup.ts`;
 * el worker 1 usa la original.
 */
const workerId = Number(process.env.JEST_WORKER_ID);

if (workerId > 1) {
  const url = new URL(process.env.DATABASE_URL as string);
  url.pathname = `${url.pathname}_w${workerId}`;
  process.env.DATABASE_URL = url.toString();
}

// Sin esto TypeScript lo trata como script y `workerId` quedaría en el ámbito global.
export {};
