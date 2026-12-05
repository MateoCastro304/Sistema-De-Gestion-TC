// Hook PostToolUse (Edit | Write | MultiEdit | NotebookEdit). Reemplaza a registrar-cambio.ps1.
//
// 1. Anota la edición en .claude/audit/<fecha>.md (hora, herramienta, archivo, sesión, agente).
//    Registra QUÉ se tocó, no qué decía: el contenido está en git.
// 2. Si el archivo es de backend/ o de frontend/, anota que la sesión tocó esa área
//    (.claude/state/sesiones/), para que el hook de cierre sepa qué verificación tiene que pedir.
//
// Nunca bloquea: un hook de auditoría que rompe la sesión es peor que no tenerlo.

import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { leerStdin, parsear, raiz, relativa } from './lib/comun.mjs';
import { AREAS, anotarSesion } from './lib/estado.mjs';

try {
  const evento = parsear(leerStdin());
  if (!evento) process.exit(0);
  const base = raiz();
  const entrada = evento.tool_input || {};
  const archivo = entrada.file_path || entrada.notebook_path;
  if (!archivo) process.exit(0);
  const rel = relativa(archivo, base) || archivo.replace(/\\/g, '/');

  const ahora = new Date();
  const dosDigitos = (n) => String(n).padStart(2, '0');
  const fecha = `${ahora.getFullYear()}-${dosDigitos(ahora.getMonth() + 1)}-${dosDigitos(ahora.getDate())}`;
  const hora = `${dosDigitos(ahora.getHours())}:${dosDigitos(ahora.getMinutes())}:${dosDigitos(ahora.getSeconds())}`;
  const sesion = evento.session_id ? String(evento.session_id).slice(0, 8) : '-';
  const agente = evento.agent_type || 'principal';

  const dirAudit = path.join(base, '.claude', 'audit');
  mkdirSync(dirAudit, { recursive: true });
  const salida = path.join(dirAudit, `${fecha}.md`);
  if (!existsSync(salida)) {
    writeFileSync(
      salida,
      [
        `# Registro de cambios de la IA — ${dosDigitos(ahora.getDate())}/${dosDigitos(ahora.getMonth() + 1)}/${ahora.getFullYear()}`,
        '',
        'Generado por .claude/hooks/registrar.mjs. Una línea por edición.',
        'El contenido de cada cambio se ve con `git diff`; esto es el índice.',
        '',
        '| Hora | Herramienta | Archivo | Sesión | Agente |',
        '|---|---|---|---|---|',
        '',
      ].join('\n'),
    );
  }
  appendFileSync(salida, `| ${hora} | ${evento.tool_name} | \`${rel}\` | ${sesion} | ${agente} |\n`);

  if (evento.session_id && AREAS.some((area) => rel.startsWith(`${area}/`))) anotarSesion(evento.session_id, rel, base);
} catch {
  // silencio a propósito
}
process.exit(0);
