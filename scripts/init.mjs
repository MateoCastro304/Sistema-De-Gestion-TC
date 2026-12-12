// Estado del entorno al abrir una sesión. Solo lee: nunca levanta servicios ni migra.
//
//   node scripts/init.mjs --check
//
// Lo corre el hook SessionStart: lo que imprime entra al contexto del agente, por eso es corto.

import { execFile } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARGUMENTOS_COMPOSE } from './lib/docker.mjs';
import { contratoVigente } from './lib/fuentes.mjs';
import { AREAS, archivosCambiados, hashArea, leerMarca } from '../.claude/hooks/lib/estado.mjs';
import { CARPETA_PLAN } from '../.claude/hooks/lib/comun.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function correr(comando, args, timeout = 15000) {
  return new Promise((resolve) => {
    execFile(comando, args, { cwd: RAIZ, encoding: 'utf8', timeout, windowsHide: true }, (error, stdout, stderr) => {
      resolve({ ok: !error, codigo: error?.code ?? 0, salida: `${stdout || ''}${stderr || ''}`.trim() });
    });
  });
}

const dc = (...args) => correr('docker', [...ARGUMENTOS_COMPOSE, ...args]);
const enBackend = (comando) => dc('exec', '-T', 'backend', 'sh', '-c', comando);

const SALUD =
  "node -e \"fetch('http://localhost:'+(process.env.PORT||3000)+'/health/db').then(r=>{console.log(r.status);process.exit(r.ok?0:1)}).catch(e=>{console.log(e.message);process.exit(1)})\"";

function fecha(iso) {
  if (!iso) return '?';
  const d = new Date(iso);
  const dos = (n) => String(n).padStart(2, '0');
  return `${dos(d.getDate())}/${dos(d.getMonth() + 1)} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

function husEnCurso() {
  const dir = path.join(RAIZ, '.claude', 'plans');
  if (!existsSync(dir)) return [];
  const lista = [];
  for (const nombre of readdirSync(dir).filter((n) => CARPETA_PLAN.test(n)).sort()) {
    for (const [archivo, lado] of [['progreso.md', 'back'], ['progreso-front.md', 'front']]) {
      const progreso = path.join(dir, nombre, archivo);
      if (!existsSync(progreso)) continue;
      const texto = readFileSync(progreso, 'utf8');
      const estado = /^\s*Estado:\s*(.+)$/im.exec(texto)?.[1]?.trim() ?? 'sin estado';
      if (/^cerrada\b/i.test(estado)) continue;
      const pendiente = /^##\s*Pendientes\s*\n+\s*-\s*(?!\(ninguno\))(.+)$/im.exec(texto)?.[1]?.trim();
      lista.push(`📌 HU en curso (${lado}): ${nombre} · ${estado}${pendiente ? ` · pendiente: ${pendiente}` : ''} (leé su ${archivo} antes de seguir)`);
    }
  }
  return lista;
}

async function main() {
  const lineas = ['Entorno TC'];

  const [docker, ps] = await Promise.all([
    correr('docker', ['version', '--format', '{{.Server.Version}}'], 8000),
    dc('ps', '--format', '{{.Service}}\t{{.Status}}', 'backend'),
  ]);
  lineas.push(`${docker.ok ? '✅' : '❌'} Docker ${docker.ok ? docker.salida : 'no responde (¿Docker Desktop apagado?)'} · Node ${process.versions.node}`);

  try {
    lineas.push(`📄 Contrato vigente: ${contratoVigente(RAIZ)}`);
  } catch (e) {
    lineas.push(`❌ Contrato: ${e.message}`);
  }

  const filaBackend = ps.ok ? ps.salida.split('\n').find((l) => l.startsWith('backend')) : null;
  const arriba = Boolean(filaBackend && /\bUp\b/.test(filaBackend));
  if (!arriba) {
    lineas.push('❌ backend apagado → pedile al usuario `make dev-up` antes de verificar o probar.');
  } else {
    const sano = /healthy/.test(filaBackend) && !/unhealthy/.test(filaBackend);
    lineas.push(`${sano ? '✅' : '⚠️'} backend arriba (${filaBackend.split('\t')[1]})`);
    const [migraciones, salud] = await Promise.all([enBackend('npx prisma migrate status'), enBackend(SALUD)]);
    if (/up to date/i.test(migraciones.salida)) lineas.push('✅ migraciones al día');
    else if (/have not yet been applied|not yet been applied/i.test(migraciones.salida)) {
      const n = /(\d+) migrations? (?:found|have not)/i.exec(migraciones.salida)?.[1];
      lineas.push(`⚠️ hay migraciones sin aplicar${n ? ` (${n})` : ''} → \`make migrate-dev\` (lo corre el usuario)`);
    } else lineas.push(`⚠️ no se pudo leer el estado de las migraciones: ${migraciones.salida.split('\n').pop()}`);
    lineas.push(salud.ok ? `✅ /health/db ${salud.salida}` : `❌ /health/db no responde: ${salud.salida.split('\n').pop()}`);
  }

  lineas.push(...husEnCurso());

  for (const area of AREAS) {
    try {
      if (archivosCambiados(RAIZ, area).length === 0) continue;
      const hash = hashArea(area, RAIZ);
      const completa = leerMarca('completa', RAIZ, area);
      const rapida = leerMarca('rapida', RAIZ, area);
      if (completa?.hash !== hash && rapida?.hash !== hash) {
        const ultima = [completa, rapida].filter(Boolean).sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0];
        lineas.push(`⚠️ ${area}/ con cambios sin verificar${ultima ? ` (último verde: ${fecha(ultima.fecha)})` : ''}`);
      }
    } catch {
      // sin git no hay con qué comparar
    }
  }

  console.log(lineas.join('\n'));
}

if (!process.argv.includes('--check')) {
  console.error('Uso: node scripts/init.mjs --check');
  process.exit(64);
}
main().catch((e) => {
  console.log(`Entorno TC\n⚠️ init.mjs falló: ${e.message}`);
});
