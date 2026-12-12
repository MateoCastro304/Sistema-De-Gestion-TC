// El comando `docker compose` del entorno de desarrollo, en un solo lugar.
// Es el mismo que DC_DEV del Makefile.

import { spawnSync } from 'node:child_process';

export const ARGUMENTOS_COMPOSE = [
  'compose',
  '-f',
  'infrastructure/docker/docker-compose.yaml',
  '-f',
  'infrastructure/docker/docker-compose.dev.yaml',
  '--env-file',
  'infrastructure/docker/.env.dev',
  '--env-file',
  'infrastructure/docker/.env.storage.dev',
];

/** Corre `docker compose … <args>` desde la raíz. Devuelve { status, salida }. */
export function compose(args, { raiz, timeoutMs = 10 * 60 * 1000 } = {}) {
  const r = spawnSync('docker', [...ARGUMENTOS_COMPOSE, ...args], {
    cwd: raiz,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
  });
  const salida = `${r.stdout || ''}${r.stderr || ''}`;
  return { status: r.error ? -1 : r.status, salida, error: r.error };
}

/** Corre un comando dentro del contenedor backend (sin TTY). */
export function enBackend(comando, opciones) {
  return compose(['exec', '-T', 'backend', 'sh', '-c', comando], opciones);
}

/** ¿El contenedor backend está arriba? Devuelve { arriba, sano, detalle }. */
export function estadoBackend(opciones) {
  const r = compose(['ps', '--format', '{{.Service}}\t{{.Status}}', 'backend'], { ...opciones, timeoutMs: 15000 });
  if (r.status !== 0) return { arriba: false, sano: false, detalle: r.salida.trim().split('\n')[0] || 'Docker no responde' };
  const linea = r.salida.split('\n').find((l) => l.startsWith('backend'));
  if (!linea) return { arriba: false, sano: false, detalle: 'el contenedor backend no está corriendo' };
  return { arriba: /\bUp\b/.test(linea), sano: /healthy/.test(linea) && !/unhealthy/.test(linea), detalle: linea.split('\t')[1] };
}
