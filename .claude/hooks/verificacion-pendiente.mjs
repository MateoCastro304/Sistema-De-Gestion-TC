// Hook Stop: no se cierra un turno con cambios de backend/ o frontend/ sin verificar.
//
// Cada área que tocó la sesión se revisa por separado, con su propio hash y sus propias marcas.
// Deja cerrar si:
//   - ya bloqueó una vez en esta cadena (stop_hook_active): evita el bucle; el agente tuvo que justificarse;
//   - la sesión no tocó backend/ ni frontend/ (turnos de charla o cambios propios del desarrollador);
//   - para cada área tocada: el hash de sus cambios coincide con su última verificación completa en verde,
//     o con su última verificación rápida en verde y es un corte de paso: no hay HU en curso, o la HU en
//     curso de esa área está esperando al desarrollador (Estado: esperando-aprobacion / esperando-usuario).
//     Las HU de backend llevan su estado en progreso.md; las de frontend, en progreso-front.md.
// Si no, bloquea (exit 2) y le dice al agente qué hacer.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { leerStdin, parsear, raiz, huActivas } from './lib/comun.mjs';
import { areasDeSesion, hashArea, leerMarca } from './lib/estado.mjs';

const evento = parsear(leerStdin());
if (!evento || evento.stop_hook_active === true) process.exit(0);

const base = raiz();
const areas = areasDeSesion(evento.session_id, base);
if (areas.length === 0) process.exit(0);

const PROGRESO = { backend: 'progreso.md', frontend: 'progreso-front.md' };

const esperandoAlDesarrollador = (hu, nombre) => {
  const archivo = path.join(base, '.claude', 'plans', hu, nombre);
  if (!existsSync(archivo)) return false;
  return /^\s*Estado:\s*esperando-(?:aprobacion|usuario)\b/im.test(readFileSync(archivo, 'utf8'));
};

function verificada(area) {
  let hash;
  try {
    hash = hashArea(area, base);
  } catch {
    return true; // sin git no hay con qué comparar
  }
  if (leerMarca('completa', base, area)?.hash === hash) return true;
  if (leerMarca('rapida', base, area)?.hash === hash) {
    const activas = huActivas(base, PROGRESO[area]);
    if (activas.length === 0 || activas.every((hu) => esperandoAlDesarrollador(hu, PROGRESO[area]))) return true;
  }
  return false;
}

const pendientes = areas.filter((area) => !verificada(area));
if (pendientes.length === 0) process.exit(0);

const COMANDO = {
  backend: {
    rapida: 'node scripts/verificar.mjs --rapido',
    completa: 'node scripts/verificar.mjs',
    cuandoCompleta: 'en el paso de verificación o al cerrar',
  },
  frontend: {
    rapida: 'node scripts/verificar.mjs --front --rapido --e2e e2e/<area>/<feature>',
    completa: 'node scripts/verificar.mjs --front',
    // Una sola vez por HU (implementar-hu-frontend): no se repite al cerrar.
    cuandoCompleta: 'en el paso de verificación de la HU (una vez)',
  },
};

process.stderr.write(
  [
    `[verificación pendiente] Hay cambios en ${pendientes.map((a) => `${a}/`).join(' y ')} que no pasaron la verificación.`,
    ...pendientes.map(
      (a) => `- ${a}: antes de un corte de paso, \`${COMANDO[a].rapida}\`; ${COMANDO[a].cuandoCompleta}, \`${COMANDO[a].completa}\`.`,
    ),
    '- Mostrá el resultado en el corte (si hay una HU en curso, dejá su `progreso.md` o `progreso-front.md` en `Estado: esperando-aprobacion (paso N)`).',
    '- Si te frenás por otro motivo (una migración, una duda), decilo explícitamente en tu respuesta.',
  ].join('\n') + '\n',
);
process.exit(2);
