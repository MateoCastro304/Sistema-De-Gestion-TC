// La única forma de verificar. La usan la IA y los desarrolladores.
//
// Backend (corre dentro del contenedor backend: `make dev-up`; las fronteras, en esta máquina):
//   node scripts/verificar.mjs                    completa (antes de la revisión y del cierre)
//   node scripts/verificar.mjs --rapido           cada corte de paso: tsc + unitarios + fronteras
//
// Frontend (corre en esta máquina, desde frontend/, contra los mocks: no necesita Docker ni backend):
//   node scripts/verificar.mjs --front            completa: lint sin caché + build + todos los E2E
//   node scripts/verificar.mjs --front --rapido [--e2e e2e/<area>/<feature>]
//                                                 cada corte de paso: lint con caché + build (+ los E2E de esa ruta)
//   Con --workers <n> (solo --front), los E2E corren con n workers de Playwright en vez de los que elige
//   por defecto (por ejemplo --workers 1, en las máquinas donde los E2E se cortan por tiempo).
//
// La completa controla además el presupuesto de integración: que cada archivo no ejecute más pruebas que
// su cupo, el que aprobó su plan de tests (scripts/lib/presupuesto.mjs y scripts/presupuesto-integracion.json).
//
// Si todo da verde, deja una marca por área en .claude/state/ con el hash de los cambios; el hook de
// cierre la compara para saber si lo que se cambió está verificado.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compose, enBackend, estadoBackend } from "./lib/docker.mjs";
import {
	ARCHIVO_CUPOS,
	contarPorSuite,
	cuposQueSuben,
	masLentas,
	revisarCupos,
} from "./lib/presupuesto.mjs";
import {
	hashArea,
	hashBackend,
	archivosCambiados,
	escribirMarca,
} from "../.claude/hooks/lib/estado.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Ruta dentro del contenedor del reporte JSON de la integración.
const REPORTE_INT = "/tmp/int-report.json";
const rapido = process.argv.includes("--rapido");
const front = process.argv.includes("--front");
const e2eArg = (() => {
	const i = process.argv.indexOf("--e2e");
	return i >= 0 ? process.argv[i + 1] : null;
})();
const workersArg = (() => {
	const i = process.argv.indexOf("--workers");
	if (i < 0) return null;
	const valor = process.argv[i + 1];
	if (!/^[1-9]\d*$/.test(valor ?? "")) {
		console.log(
			`❌ --workers necesita un entero mayor a 0 (por ejemplo --workers 1); llegó "${valor ?? ""}".`,
		);
		process.exit(1);
	}
	if (!front) {
		console.log(
			"❌ --workers solo aplica a la verificación del frontend (--front).",
		);
		process.exit(1);
	}
	return Number(valor);
})();

const PASOS = [
	{ nombre: "tsc (código)", comando: "npx tsc --noEmit" },
	{
		nombre: "tsc (tests)",
		comando: "npx tsc --noEmit -p test/tsconfig.json",
	},
	{ nombre: "lint", comando: "npm run lint --silent", completa: true },
	{
		nombre: "format:check",
		comando: "npm run format:check --silent",
		completa: true,
	},
	{ nombre: "unitarios", comando: "npm test --silent", jest: true },
	{
		nombre: "integración",
		comando: `npm run test:int:all --silent -- --json --outputFile=${REPORTE_INT}`,
		jest: true,
		completa: true,
		limiteSegundos: 480,
	},
].filter((p) => !rapido || !p.completa);

// El límite va dentro del contenedor: cortar desde afuera mata `docker compose exec` pero deja el
// proceso corriendo adentro. Tiene que ser menor que el `timeoutMs` de scripts/lib/docker.mjs.
function conLimite({ comando, limiteSegundos }) {
	return limiteSegundos
		? `timeout -k 10 ${limiteSegundos} ${comando}`
		: comando;
}
// Con estos estados, `timeout` cortó el comando (TERM o, si no alcanzó, KILL).
const CORTADO_POR_TIEMPO = [124, 137, 143];

function conteoJest(salida) {
	const linea = salida
		.split("\n")
		.reverse()
		.find((l) => /^Tests:\s/.test(l.trim()));
	if (!linea) return null;
	const pasaron = /(\d+) passed/.exec(linea)?.[1] ?? "0";
	const total = /(\d+) total/.exec(linea)?.[1] ?? "?";
	const fallaron = /(\d+) failed/.exec(linea)?.[1];
	return fallaron
		? `${pasaron}/${total} (${fallaron} fallan)`
		: `${pasaron}/${total}`;
}

function ultimasLineas(texto, n = 40) {
	return texto.trimEnd().split("\n").slice(-n).join("\n");
}

if (front) verificarFront();

console.log(`Verificación ${rapido ? "rápida" : "completa"} del backend\n`);

const backend = estadoBackend({ raiz: RAIZ });
if (!backend.arriba) {
	console.log(
		`❌ El contenedor backend no está arriba (${backend.detalle}). Pedile al usuario que corra \`make dev-up\`.`,
	);
	process.exit(1);
}

const hashInicial = hashBackend(RAIZ);
const resultados = {};
let fallo = null;

for (const paso of PASOS) {
	const inicio = Date.now();
	const r = enBackend(conLimite(paso), { raiz: RAIZ });
	const segundos = Math.round((Date.now() - inicio) / 1000);
	const conteo = paso.jest ? conteoJest(r.salida) : null;
	if (r.status === 0) {
		resultados[paso.nombre] = conteo || "ok";
		console.log(
			`✅ ${paso.nombre}${conteo ? ` ${conteo}` : ""} (${segundos}s)`,
		);
	} else {
		resultados[paso.nombre] = conteo ? `falla ${conteo}` : "falla";
		console.log(
			`❌ ${paso.nombre}${conteo ? ` ${conteo}` : ""} (${segundos}s)\n\n${ultimasLineas(r.salida)}\n`,
		);
		if (paso.limiteSegundos && CORTADO_POR_TIEMPO.includes(r.status)) {
			console.log(
				`⏱️ "${paso.nombre}" superó los ${paso.limiteSegundos}s y se cortó: algo se colgó. Para acotarlo: \`make backend-test-int SUITE=<patrón>\`.\n`,
			);
		}
		fallo = paso.nombre;
		break;
	}
}

if (!fallo && !rapido) revisarPresupuesto();

if (!fallo) {
	const r = spawnSync(
		process.execPath,
		[path.join(RAIZ, ".claude", "hooks", "fronteras.mjs"), "--todo"],
		{
			cwd: RAIZ,
			encoding: "utf8",
			env: { ...process.env, CLAUDE_PROJECT_DIR: RAIZ },
		},
	);
	if (r.status === 0) {
		resultados.fronteras = "ok";
		console.log("✅ fronteras");
	} else {
		resultados.fronteras = "falla";
		console.log(`❌ fronteras\n\n${r.stdout}${r.stderr}`);
		fallo = "fronteras";
	}
}

// Lo que esta verificación no cubre: se revisa a mano.
const cambiados = archivosCambiados(RAIZ);
const pendientes = [];
if (cambiados.some((f) => f.endsWith("prisma/schema.prisma"))) {
	pendientes.push(
		"Se tocó schema.prisma: hace falta una migración (la genera y aplica el usuario).",
	);
}
if (cambiados.some((f) => f.includes("/infrastructure/http/"))) {
	pendientes.push(
		"Se tocó infrastructure/http: el contrato solo está cubierto por lo que prueben los tests de integración.",
	);
}
for (const f of cambiados.filter((x) => x.endsWith(".use-case.ts"))) {
	const spec = f.replace(/\.ts$/, ".spec.ts");
	if (!cambiados.includes(spec))
		pendientes.push(
			`Se tocó ${f} y no su spec (${path.posix.basename(spec)}).`,
		);
}
if (rapido)
	pendientes.push(
		"Verificación rápida: no corrió lint, formato ni integración.",
	);
pendientes.push(
	"Nada de esto verifica el sentido de negocio: eso lo revisa el usuario en el diff.",
);

console.log(
	`\nNO verificado — revisar a mano:\n${pendientes.map((p) => `- ${p}`).join("\n")}`,
);

if (fallo) {
	console.log(
		`\n❌ Verificación ${rapido ? "rápida" : "completa"}: falla en "${fallo}". No se deja marca.`,
	);
	process.exit(1);
}

const hashFinal = hashBackend(RAIZ);
if (hashFinal !== hashInicial) {
	console.log(
		"\n⚠️  Los archivos cambiaron mientras se verificaba. No se deja marca: volvé a correr la verificación.",
	);
	process.exit(1);
}

escribirMarca(
	rapido ? "rapida" : "completa",
	{ hash: hashFinal, fecha: new Date().toISOString(), pasos: resultados },
	RAIZ,
);
console.log(
	`\n✅ Verificación ${rapido ? "rápida" : "completa"} en verde. Marca guardada.`,
);

// ---------------------------------------------------------------------------------------------------
// Presupuesto de integración

/** Los cupos como están donde la rama se separó de develop; null si ahí no existían. */
function cuposAnteriores() {
	const git = (...args) =>
		spawnSync("git", args, { cwd: RAIZ, encoding: "utf8" });
	for (const rama of ["develop", "origin/develop"]) {
		const origen = git("merge-base", "HEAD", rama);
		if (origen.status !== 0) continue;
		const r = git("show", `${origen.stdout.trim()}:${ARCHIVO_CUPOS}`);
		return r.status === 0 ? JSON.parse(r.stdout) : null;
	}
	return null;
}

function revisarPresupuesto() {
	const nombre = "presupuesto de integración";
	const destino = path.join(tmpdir(), "tc-int-report.json");
	let problemas;
	const avisos = [];
	try {
		const copia = compose(["cp", `backend:${REPORTE_INT}`, destino], {
			raiz: RAIZ,
		});
		if (copia.status !== 0) throw new Error(copia.salida.trim());
		const reporte = JSON.parse(readFileSync(destino, "utf8"));
		const cupos = JSON.parse(
			readFileSync(path.join(RAIZ, ARCHIVO_CUPOS), "utf8"),
		);
		const revision = revisarCupos(contarPorSuite(reporte), cupos);
		problemas = revision.problemas;
		avisos.push(...revision.avisos);
		const anteriores = cuposAnteriores();
		const suben = anteriores ? cuposQueSuben(cupos, anteriores) : [];
		if (suben.length) {
			avisos.push(
				`Cupos que suben respecto de develop (tienen que estar en un plan aprobado): ${suben.join(", ")}.`,
			);
		}
		avisos.push(
			`Las más lentas: ${masLentas(reporte)
				.map((s) => `${s.suite} ${s.segundos.toFixed(1)}s (${s.cantidad})`)
				.join(" · ")}`,
		);
	} catch (e) {
		problemas = [`no se pudo controlar: ${e.message}`];
	} finally {
		rmSync(destino, { force: true });
	}

	if (problemas.length === 0) {
		resultados[nombre] = "ok";
		console.log(`✅ ${nombre} (cada archivo dentro de su cupo)`);
	} else {
		resultados[nombre] = "falla";
		console.log(
			`❌ ${nombre}\n\n${problemas.map((p) => `- ${p}`).join("\n")}\n\nEl cupo sale de las filas I del plan de tests aprobado (\`.claude/rules/backend-tests.md\`): no se sube sin esa aprobación.\n`,
		);
		fallo = nombre;
	}
	for (const aviso of avisos) console.log(`   ${aviso}`);
}

// ---------------------------------------------------------------------------------------------------
// Frontend

function conteoPlaywright(salida) {
	const pasaron = /(\d+) passed/.exec(salida)?.[1];
	const fallaron = /(\d+) failed/.exec(salida)?.[1];
	// Los que pasaron recién al reintentarse (retries en playwright.config.ts): Playwright
	// no los cuenta en "passed" ni en "failed", así que van aparte para que no se pierdan.
	const reintentados = /(\d+) flaky/.exec(salida)?.[1];
	if (!pasaron && !fallaron && !reintentados) return null;
	const total =
		Number(pasaron || 0) +
		Number(fallaron || 0) +
		Number(reintentados || 0);
	const notas = [
		fallaron && `${fallaron} fallan`,
		reintentados && `${reintentados} pasaron al reintentarse`,
	].filter(Boolean);
	return `${pasaron || 0}/${total}${notas.length ? ` (${notas.join(", ")})` : ""}`;
}

/** Los nombres de los tests que pasaron al reintentarse, como los lista Playwright debajo de "N flaky". */
function reintentadosPlaywright(salida) {
	const lineas = salida.split("\n");
	const desde = lineas.findIndex((l) => /^\s*\d+ flaky\s*$/.test(l));
	if (desde < 0) return [];
	const nombres = [];
	for (const l of lineas.slice(desde + 1)) {
		if (!/^\s+\[/.test(l)) break;
		nombres.push(l.trim());
	}
	return nombres;
}

function borrarReportes(dir) {
	// Un E2E fallido deja estos reportes y, mientras existan, ESLint falla.
	for (const d of ["e2e/.report", "e2e/.results"])
		rmSync(path.join(dir, d), { recursive: true, force: true });
}

function verificarFront() {
	const DIR = path.join(RAIZ, "frontend");
	const tipo = rapido ? "rápida" : "completa";
	const conWorkers = workersArg
		? `, E2E con ${workersArg} worker${workersArg === 1 ? "" : "s"}`
		: "";
	console.log(
		`Verificación ${tipo} del frontend (en esta máquina, contra los mocks${conWorkers})\n`,
	);

	if (!existsSync(path.join(DIR, "node_modules"))) {
		console.log(
			"❌ Faltan las dependencias del frontend. Pedile al usuario que corra `npm ci` en frontend/.",
		);
		process.exit(1);
	}
	if (e2eArg && !existsSync(path.join(DIR, e2eArg))) {
		console.log(
			`❌ No existe frontend/${e2eArg}. La ruta de --e2e es relativa a frontend/ (por ejemplo e2e/catalogs/materials).`,
		);
		process.exit(1);
	}

	const workers = workersArg ? ` --workers=${workersArg}` : "";
	const e2e = rapido
		? e2eArg
			? `npx playwright test ${e2eArg}${workers}`
			: null
		: `npx playwright test${workers}`;
	const pasos = [
		// La rápida usa el caché de ESLint (frontend/package.json). La completa corre sin caché: las reglas
		// con tipos pueden no notar que un archivo cambió por un cambio en otro.
		rapido
			? { nombre: "lint (con caché)", comando: "npm run lint --silent" }
			: { nombre: "lint", comando: "npm run lint --silent -- --no-cache" },
		{ nombre: "build (tsc + vite)", comando: "npm run build --silent" },
		...(e2e
			? [
					{
						nombre: rapido ? `E2E ${e2eArg}` : "E2E (todos)",
						comando: e2e,
						playwright: true,
					},
				]
			: []),
	];

	const hashInicialFront = hashArea("frontend", RAIZ);
	const resultadosFront = {};
	let falloFront = null;
	let sinNavegador = false;

	borrarReportes(DIR);
	for (const paso of pasos) {
		const inicio = Date.now();
		const r = spawnSync(paso.comando, {
			cwd: DIR,
			shell: true,
			encoding: "utf8",
			maxBuffer: 256 * 1024 * 1024,
			env: { ...process.env, CI: "" },
		});
		const salida = `${r.stdout || ""}${r.stderr || ""}`;
		const segundos = Math.round((Date.now() - inicio) / 1000);
		const conteo = paso.playwright ? conteoPlaywright(salida) : null;
		if (r.status === 0) {
			resultadosFront[paso.nombre] = conteo || "ok";
			console.log(
				`✅ ${paso.nombre}${conteo ? ` ${conteo}` : ""} (${segundos}s)`,
			);
			const reintentados = paso.playwright
				? reintentadosPlaywright(salida)
				: [];
			if (reintentados.length) {
				console.log(
					`   Pasaron al reintentarse (si se repiten, investigarlos):\n${reintentados.map((n) => `   - ${n}`).join("\n")}`,
				);
			}
		} else {
			resultadosFront[paso.nombre] = conteo ? `falla ${conteo}` : "falla";
			sinNavegador =
				Boolean(paso.playwright) &&
				/Executable doesn't exist/.test(salida);
			console.log(
				`❌ ${paso.nombre}${conteo ? ` ${conteo}` : ""} (${segundos}s)\n\n${ultimasLineas(salida)}\n`,
			);
			falloFront = paso.nombre;
			break;
		}
	}
	borrarReportes(DIR);

	// Lo que esta verificación no cubre: se revisa a mano.
	const pendientesFront = [];
	if (sinNavegador) {
		pendientesFront.push(
			"Falta el navegador de Playwright (no es un error del código): `npx playwright install chromium` en frontend/.",
		);
	}
	if (rapido && !e2eArg)
		pendientesFront.push(
			"Verificación rápida sin --e2e: no corrió ningún E2E.",
		);
	if (rapido && e2eArg)
		pendientesFront.push(
			"Verificación rápida: no corrieron los E2E de los sprints cerrados.",
		);
	const cambiadosFront = archivosCambiados(RAIZ, "frontend");
	if (cambiadosFront.some((f) => f.endsWith(".api.ts"))) {
		pendientesFront.push(
			"Se tocó un *.api.ts: los E2E prueban contra los mocks, no contra el backend real.",
		);
	}
	pendientesFront.push(
		"Nada de esto verifica el sentido de negocio ni el parecido con el prototipo: eso lo revisa el usuario.",
	);
	console.log(
		`\nNO verificado — revisar a mano:\n${pendientesFront.map((p) => `- ${p}`).join("\n")}`,
	);

	if (falloFront) {
		console.log(
			`\n❌ Verificación ${tipo} del frontend: falla en "${falloFront}". No se deja marca.`,
		);
		process.exit(1);
	}
	const hashFinalFront = hashArea("frontend", RAIZ);
	if (hashFinalFront !== hashInicialFront) {
		console.log(
			"\n⚠️  Los archivos cambiaron mientras se verificaba. No se deja marca: volvé a correr la verificación.",
		);
		process.exit(1);
	}
	escribirMarca(
		rapido ? "rapida" : "completa",
		{
			hash: hashFinalFront,
			fecha: new Date().toISOString(),
			pasos: resultadosFront,
		},
		RAIZ,
		"frontend",
	);
	console.log(
		`\n✅ Verificación ${tipo} del frontend en verde. Marca guardada.`,
	);
	process.exit(0);
}
