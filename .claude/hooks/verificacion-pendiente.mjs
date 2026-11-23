// Hook Stop: no se cierra un turno con cambios de backend/ sin verificar.
//
// Deja cerrar si:
//   - ya bloqueó una vez en esta cadena (stop_hook_active): evita el bucle; el agente tuvo que justificarse;
//   - la sesión no tocó backend/ (turnos de charla o cambios propios del desarrollador);
//   - el hash de los cambios coincide con la última verificación completa en verde;
//   - coincide con la última verificación rápida en verde y es un corte de paso: no hay HU en curso, o la
//     HU en curso está esperando al desarrollador (Estado: esperando-aprobacion / esperando-usuario).
// Si no, bloquea (exit 2) y le dice al agente qué hacer.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { leerStdin, parsear, raiz, huActivas } from './lib/comun.mjs';
import { hashBackend, leerMarca, sesionTocoBackend } from './lib/estado.mjs';

const evento = parsear(leerStdin());
if (!evento || evento.stop_hook_active === true) process.exit(0);

const base = raiz();
if (!sesionTocoBackend(evento.session_id, base)) process.exit(0);

let hash;
try {
  hash = hashBackend(base);
} catch {
  process.exit(0); // sin git no hay con qué comparar
}

if (leerMarca('completa', base)?.hash === hash) process.exit(0);

const esperandoAlDesarrollador = (hu) => {
  const archivo = path.join(base, '.claude', 'plans', hu, 'progreso.md');
  if (!existsSync(archivo)) return false;
  return /^\s*Estado:\s*esperando-(?:aprobacion|usuario)\b/im.test(readFileSync(archivo, 'utf8'));
};

if (leerMarca('rapida', base)?.hash === hash) {
  const activas = huActivas(base);
  if (activas.length === 0 || activas.every(esperandoAlDesarrollador)) process.exit(0);
}

process.stderr.write(
  [
    '[verificación pendiente] Hay cambios en backend/ que no pasaron la verificación.',
    '- Antes de un corte de paso: `node scripts/verificar.mjs --rapido` y mostrá el resultado en el corte',
    '  (si hay una HU en curso, dejá su progreso.md en `Estado: esperando-aprobacion (paso N)`).',
    '- En el paso de verificación o al cerrar: `node scripts/verificar.mjs` (completa).',
    '- Si te frenás por otro motivo (una migración, una duda), decilo explícitamente en tu respuesta.',
  ].join('\n') + '\n',
);
process.exit(2);
