// Reglas de fronteras y capas del backend (F1…F6). Sin AST: regex + resolución de rutas.
// Las usan el hook PostToolUse (fronteras.mjs), su CLI (--todo) y las pruebas.

import path from 'node:path';

const POSIX = path.posix;

const EXCEPCIONES_HTTP = [
  'BadRequestException',
  'NotFoundException',
  'ConflictException',
  'ForbiddenException',
  'UnauthorizedException',
  'UnprocessableEntityException',
  'HttpException',
  'InternalServerErrorException',
  'GoneException',
  'NotAcceptableException',
];

const PAQUETES_PROHIBIDOS_EN_DOMINIO = [/^@nestjs\//, /^@prisma\//, /^class-validator$/, /^class-transformer$/, /^express$/, /^rxjs$/];

export const DESCRIPCION = {
  F1: 'un subsistema importa de otro. Entre subsistemas solo se pasa por un puerto del consumidor y un adaptador en su infrastructure/acl/ que llama a un caso de uso del otro (ADR-013/014).',
  F2: 'core/domain importa algo de afuera del dominio (application, infrastructure, http, Prisma, NestJS, class-validator…). El dominio no depende de nada.',
  F3: 'core/application importa infraestructura, Prisma o excepciones HTTP de NestJS. El caso de uso lanza errores de dominio; la traducción a HTTP va en el filtro.',
  F4: 'Prisma se usa fuera de infrastructure/persistence/. El repositorio y su mapper convierten el modelo en entidad.',
  F5: 'un caso de uso recibe un puerto opcional. Los puertos nunca son opcionales.',
  F6: 'new Date() o Date.now() en dominio o aplicación. La fecha sale de ClockPort (shared/clock/).',
};

/** ¿El archivo se analiza? Solo .ts de backend/src, sin specs, fakes de test ni código generado. */
export function seAnaliza(rel) {
  return (
    /^backend\/src\/.+\.ts$/.test(rel) &&
    !/\.spec\.ts$/.test(rel) &&
    !/\/test-support\//.test(rel) &&
    !/^backend\/src\/generated\//.test(rel)
  );
}

function subsistema(rel) {
  const m = /^backend\/src\/subsystems\/([^/]+)\//.exec(rel);
  return m ? m[1] : null;
}

const esDominio = (rel) => /^backend\/src\/(?:.+\/)?domain\//.test(rel);
const esAplicacion = (rel) => /^backend\/src\/(?:.+\/)?application\//.test(rel);
const esPersistencia = (rel) =>
  /^backend\/src\/(?:.+\/)?infrastructure\/persistence\//.test(rel) || /^backend\/src\/shared\/infrastructure\/prisma\//.test(rel);

/** Saca comentarios conservando los saltos de línea (para que los números de línea sigan valiendo). */
function sinComentarios(texto) {
  return texto
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\\])\/\/.*$/gm, (m, previo) => previo + ' '.repeat(m.length - previo.length));
}

/** Además vacía el contenido de los strings (para F5/F6), conservando las comillas y la longitud. */
function sinStrings(texto) {
  return texto.replace(/(['"`])(?:\\.|(?!\1)[^\\\n])*\1/g, (m) => m[0] + ' '.repeat(m.length - 2) + m[0]);
}

function linea(texto, indice) {
  return texto.slice(0, indice).split('\n').length;
}

/** Imports del archivo: { especificador, nombres, linea }. */
function imports(codigo) {
  const lista = [];
  const patrones = [
    /\bimport\s+(?:type\s+)?([^;'"`]*?)\s+from\s*['"]([^'"]+)['"]/g,
    /\bexport\s+(?:type\s+)?(\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s*['"]([^'"]+)['"]/g,
    /\bimport\s*['"]([^'"]+)['"]/g,
    /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const [i, patron] of patrones.entries()) {
    for (const m of codigo.matchAll(patron)) {
      const conNombres = i < 2;
      lista.push({
        especificador: conNombres ? m[2] : m[1],
        nombres: conNombres ? m[1] : '',
        linea: linea(codigo, m.index),
      });
    }
  }
  return lista;
}

/** Ruta del import resuelta desde la raíz (sin extensión), o null si es un paquete. */
function resolver(rel, especificador) {
  if (!especificador.startsWith('.')) return null;
  return POSIX.normalize(POSIX.join(POSIX.dirname(rel), especificador)).replace(/\.(?:js|ts)$/, '');
}

/** Parámetros de cada constructor, con paréntesis balanceados (decoradores incluidos). */
function parametrosDeConstructores(codigo) {
  const resultado = [];
  for (const m of codigo.matchAll(/\bconstructor\s*\(/g)) {
    let profundidad = 1;
    let i = m.index + m[0].length;
    const inicio = i;
    while (i < codigo.length && profundidad > 0) {
      if (codigo[i] === '(') profundidad++;
      else if (codigo[i] === ')') profundidad--;
      i++;
    }
    resultado.push({ texto: codigo.slice(inicio, i - 1), desde: inicio });
  }
  return resultado;
}

/** `<subsistema>/infrastructure/<nombre>.module`, sin subcarpetas. */
const esModulo = (ruta, nombre) => new RegExp(`^backend/src/subsystems/${nombre}/infrastructure/[^/]+\\.module$`).test(ruta);

/** `{ AModule }` o `{ AModule, BModule }`: sin alias, `*`, default ni `import()`. */
const soloNombraModulos = (nombres) => /^\{\s*\w+Module(?:\s*,\s*\w+Module)*\s*,?\s*\}$/.test(nombres.trim());

/**
 * Analiza un archivo. `rel` es la ruta relativa a la raíz del repo (con `/`).
 * Devuelve [{ chequeo, linea, detalle }].
 */
export function analizar(rel, contenido) {
  if (!seAnaliza(rel)) return [];
  const violaciones = [];
  const agregar = (chequeo, lineaNum, detalle) => violaciones.push({ chequeo, linea: lineaNum, detalle });

  const codigo = sinComentarios(contenido);
  const desnudo = sinStrings(codigo);
  const propio = subsistema(rel);
  const dominio = esDominio(rel);
  const aplicacion = esAplicacion(rel);

  for (const imp of imports(codigo)) {
    const destino = resolver(rel, imp.especificador);
    const paquete = destino === null ? imp.especificador : null;

    // F1: entre subsistemas.
    if (destino && propio) {
      const ajeno = subsistema(`${destino}/`);
      if (ajeno && ajeno !== propio) {
        const desdeAcl = rel.startsWith(`backend/src/subsystems/${propio}/infrastructure/acl/`);
        const aCasoDeUso = destino.startsWith(`backend/src/subsystems/${ajeno}/core/application/use-cases/`);
        // Componer subsistemas: un módulo de NestJS importa la clase del módulo del otro.
        const entreModulos =
          rel.endsWith('.ts') && esModulo(rel.slice(0, -3), propio) && esModulo(destino, ajeno) && soloNombraModulos(imp.nombres);
        if (!((desdeAcl && aCasoDeUso) || entreModulos)) {
          agregar('F1', imp.linea, `importa ${imp.especificador} (subsistema ${ajeno})`);
        }
      }
    }

    // F2: dominio puro.
    if (dominio) {
      const capaProhibida = destino && /\/(?:application|infrastructure|http|generated)(?:\/|$)/.test(destino);
      const paqueteProhibido = paquete && PAQUETES_PROHIBIDOS_EN_DOMINIO.some((r) => r.test(paquete));
      if (capaProhibida || paqueteProhibido) agregar('F2', imp.linea, `importa ${imp.especificador}`);
    }

    // F3: aplicación sin infraestructura ni HTTP.
    if (aplicacion) {
      const capaProhibida = destino && /\/(?:infrastructure|http|generated)(?:\/|$)/.test(destino);
      const prisma = paquete && /^@prisma\//.test(paquete);
      const excepciones =
        paquete === '@nestjs/common' ? EXCEPCIONES_HTTP.filter((n) => new RegExp(`\\b${n}\\b`).test(imp.nombres)) : [];
      if (capaProhibida || prisma) agregar('F3', imp.linea, `importa ${imp.especificador}`);
      if (excepciones.length) agregar('F3', imp.linea, `importa ${excepciones.join(', ')} de @nestjs/common`);
    }

    // F4: Prisma solo en persistencia (dominio y aplicación ya lo reportan F2/F3).
    if (!dominio && !aplicacion && !esPersistencia(rel)) {
      const usaPrisma = (destino && /\/generated\/prisma(?:\/|$)/.test(destino)) || (paquete && /^@prisma\//.test(paquete));
      if (usaPrisma) agregar('F4', imp.linea, `importa ${imp.especificador}`);
    }
  }

  // F5: puertos opcionales en casos de uso.
  if (aplicacion) {
    for (const { texto, desde } of parametrosDeConstructores(desnudo)) {
      for (const m of texto.matchAll(/\b(\w+)\s*\?\s*:/g)) {
        agregar('F5', linea(desnudo, desde + m.index), `parámetro opcional "${m[1]}" en el constructor`);
      }
    }
    for (const m of desnudo.matchAll(/@Optional\s*\(\s*\)/g)) agregar('F5', linea(desnudo, m.index), 'usa @Optional()');
  }

  // F6: reloj.
  if (dominio || aplicacion) {
    for (const m of desnudo.matchAll(/\bnew\s+Date\s*\(\s*\)|\bDate\.now\s*\(/g)) {
      agregar('F6', linea(desnudo, m.index), m[0].replace(/\s+/g, ' ').trim());
    }
  }

  return violaciones;
}

/** Clave de la línea base: archivo + chequeo (sin número de línea, para que no se rompa al editar). */
export const clave = (archivo, chequeo) => `${archivo}|${chequeo}`;
