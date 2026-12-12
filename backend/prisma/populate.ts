// Datos de demo para desarrollo: 5 rubros, 5 proveedores y 8 fabricas
// con 1 a 3 encargados cada una, y un usuario por rol (admin, recepcion,
// cotizacion, tecnico, taller, reportes) y un superadmin con todos los roles,
// para probar la sesion y los permisos.
// Idempotente: se puede ejecutar varias veces.
// Lo minimo para que el sistema funcione (los estados) esta en `prisma/seed/minimal.sql`
// y corre con `npx prisma db seed`: este comando es aparte y solo para desarrollo.
//
//   npm run populate        (o `make populate`)
//
// Cada usuario tiene su contrasenia fija en DEV_USERS (se guarda solo el hash).
// Son publicas: sirven unicamente en bases de desarrollo descartables.
import 'dotenv/config';
import Module from 'node:module';
import { PrismaPg } from '@prisma/adapter-pg';

// El cliente generado importa './x.js' aunque el archivo es './x.ts' (resolucion
// nodenext); ts-node no hace ese mapeo, asi que se resuelve aca antes de cargarlo.
const resolveFilename = (Module as any)._resolveFilename;
(Module as any)._resolveFilename = function (request: string, ...rest: unknown[]) {
  try {
    return resolveFilename.call(this, request, ...rest);
  } catch (error) {
    if (/^\.{1,2}\/.+\.js$/.test(request)) return resolveFilename.call(this, request.slice(0, -3), ...rest);
    throw error;
  }
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PrismaClient } = require('../src/generated/prisma/client') as typeof import('../src/generated/prisma/client');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { SupplierType } = require('../src/generated/prisma/enums') as typeof import('../src/generated/prisma/enums');

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { seedDevUsers } = require('../src/subsystems/identity/infrastructure/bootstrap/dev-users.seed') as typeof import('../src/subsystems/identity/infrastructure/bootstrap/dev-users.seed');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { BcryptPasswordHasher, DEFAULT_BCRYPT_COST } = require('../src/subsystems/identity/infrastructure/external/bcrypt-password-hasher') as typeof import('../src/subsystems/identity/infrastructure/external/bcrypt-password-hasher');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

/** Completa los 10 digitos base con el digito verificador del CUIT. */
function cuitDigits(base: string): string {
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const sum = [...base].reduce((acc, d, i) => acc + Number(d) * weights[i], 0);
  const check = 11 - (sum % 11);
  if (check === 10) throw new Error(`CUIT base ${base} no tiene digito verificador valido`);
  return `${base}${check === 11 ? 0 : check}`;
}

/** XX-XXXXXXXX-X, formato del contrato (proveedores). */
function cuitDashed(base: string): string {
  const d = cuitDigits(base);
  return `${d.slice(0, 2)}-${d.slice(2, 10)}-${d.slice(10)}`;
}

const CATEGORIES = ['Metalúrgica', 'Automotriz', 'Agroindustria', 'Petróleo y Gas', 'Alimenticia'];

const SUPPLIERS = [
  {
    legalName: 'Aceros del Sur S.A.',
    supplierType: SupplierType.MATERIAL,
    cuit: cuitDashed('3070123456'),
    contactName: 'Diego Fernández',
    contactEmail: 'ventas@acerosdelsur.com.ar',
    contactPhone: '+54 9 351 444-1001',
    address: 'Av. Circunvalación 4500, Córdoba',
  },
  {
    legalName: 'Metales Córdoba S.R.L.',
    supplierType: SupplierType.MATERIAL,
    cuit: cuitDashed('3071234567'),
    contactName: 'Laura Benítez',
    contactEmail: 'compras@metalescordoba.com.ar',
    contactPhone: '+54 9 351 444-1002',
    address: 'Ruta 9 Km 695, Córdoba',
  },
  {
    legalName: 'Tratamientos Térmicos Pampa S.A.',
    supplierType: SupplierType.PROCESS,
    cuit: cuitDashed('3068765431'),
    contactName: 'Ricardo Molina',
    contactEmail: 'planta@ttpampa.com.ar',
    contactPhone: '+54 9 351 444-1003',
    address: 'Parque Industrial Ferreyra, Córdoba',
  },
  {
    legalName: 'Rodamientos y Repuestos del Centro',
    supplierType: SupplierType.REPLACEMENT,
    cuit: cuitDashed('3069988776'),
    contactName: 'Marta Quiroga',
    contactEmail: 'pedidos@rrcentro.com.ar',
    contactPhone: '+54 9 351 444-1004',
    address: 'Bv. San Juan 1250, Córdoba',
  },
  {
    legalName: 'Pinturas Industriales Andina S.A.',
    supplierType: SupplierType.PAINT,
    cuit: cuitDashed('3067654321'),
    contactName: 'Julián Paz',
    contactEmail: 'comercial@pinturasandina.com.ar',
    contactPhone: '+54 9 351 444-1005',
    address: 'Av. Colón 3300, Córdoba',
  },
];

type ManagerSeed = { name: string; lastName: string; phone?: string; mail?: string };

const FACTORIES: {
  name: string;
  code: string;
  cuitBase: string;
  category: string;
  address: string;
  paymentTerms: string;
  managers: ManagerSeed[];
}[] = [
  {
    name: 'OxyCAM S.A.',
    code: 'OXY',
    cuitBase: '3071234001',
    category: 'Metalúrgica',
    address: 'Ruta 9 Km 12, Córdoba',
    paymentTerms: 'Transferencia a 30 días',
    managers: [{ name: 'Marcela', lastName: 'Ríos', phone: '+54 9 351 555-2001', mail: 'mrios@oxycam.com.ar' }],
  },
  {
    name: 'Autopartes Mediterránea S.R.L.',
    code: 'AMD',
    cuitBase: '3071234002',
    category: 'Automotriz',
    address: 'Parque Industrial Ferreyra, Córdoba',
    paymentTerms: 'Cheque a 60 días',
    managers: [
      { name: 'Hernán', lastName: 'Acosta', phone: '+54 9 351 555-2002', mail: 'hacosta@automediterranea.com.ar' },
      { name: 'Silvia', lastName: 'Luna', mail: 'compras@automediterranea.com.ar' },
    ],
  },
  {
    name: 'Agroinsumos del Litoral S.A.',
    code: 'AGL',
    cuitBase: '3071234003',
    category: 'Agroindustria',
    address: 'Ruta 8 Km 410, Río Cuarto',
    paymentTerms: 'Contado contra entrega',
    managers: [
      { name: 'Pablo', lastName: 'Giménez', phone: '+54 9 358 555-2003', mail: 'pgimenez@agroinsumos.com.ar' },
      { name: 'Carla', lastName: 'Domínguez', phone: '+54 9 358 555-2004' },
      { name: 'Esteban', lastName: 'Soria', mail: 'esoria@agroinsumos.com.ar' },
    ],
  },
  {
    name: 'Petroservicios Cuyo S.A.',
    code: 'FAB',
    cuitBase: '3071234004',
    category: 'Petróleo y Gas',
    address: 'Av. Costanera 800, Neuquén',
    paymentTerms: 'Transferencia a 45 días',
    managers: [{ name: 'Raúl', lastName: 'Cabrera', phone: '+54 9 299 555-2005', mail: 'rcabrera@petrocuyo.com.ar' }],
  },
  {
    name: 'Lácteos La Serrana S.A.',
    code: 'MET',
    cuitBase: '3071234009',
    category: 'Alimenticia',
    address: 'Ruta 19 Km 220, San Francisco',
    paymentTerms: 'Transferencia a 30 días',
    managers: [
      { name: 'Natalia', lastName: 'Ferreyra', phone: '+54 9 3564 55-2006', mail: 'nferreyra@laserrana.com.ar' },
      { name: 'Gustavo', lastName: 'Peralta', phone: '+54 9 3564 55-2007' },
    ],
  },
  {
    name: 'Matricería Bustos e Hijos',
    code: 'PLA',
    cuitBase: '3071234006',
    category: 'Metalúrgica',
    address: 'Barrio Parque Vélez Sarsfield, Córdoba',
    paymentTerms: 'Contado',
    managers: [
      { name: 'Alberto', lastName: 'Bustos', phone: '+54 9 351 555-2008', mail: 'abustos@matriceriabustos.com.ar' },
      { name: 'Mariana', lastName: 'Bustos', mail: 'mbustos@matriceriabustos.com.ar' },
      { name: 'Joaquín', lastName: 'Ledesma', phone: '+54 9 351 555-2009' },
    ],
  },
  {
    name: 'Transmisiones Argentinas S.A.',
    code: 'TEX',
    cuitBase: '3071234007',
    category: 'Automotriz',
    address: 'Av. Fuerza Aérea 5100, Córdoba',
    paymentTerms: 'Cheque a 30 días',
    managers: [
      { name: 'Verónica', lastName: 'Sosa', phone: '+54 9 351 555-2010', mail: 'vsosa@transmisiones.com.ar' },
      { name: 'Daniel', lastName: 'Arias', mail: 'darias@transmisiones.com.ar' },
    ],
  },
  {
    name: 'Frigorífico Río Tercero S.A.',
    code: 'ALI',
    cuitBase: '3071234008',
    category: 'Alimenticia',
    address: 'Ruta 36 Km 80, Río Tercero',
    paymentTerms: 'Transferencia a 15 días',
    managers: [{ name: 'Lucía', lastName: 'Montenegro', phone: '+54 9 3571 55-2011', mail: 'lmontenegro@frigorio3.com.ar' }],
  },
];

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('populate carga datos de demostracion: no se ejecuta con NODE_ENV=production.');
  }

  // Rubros: Category.name no es unico en el schema, se busca por nombre.
  const categoryIds = new Map<string, number>();
  for (const name of CATEGORIES) {
    const existing = await prisma.category.findFirst({ where: { name } });
    const category = existing ?? (await prisma.category.create({ data: { name } }));
    categoryIds.set(name, category.id);
  }

  for (const { cuit, ...rest } of SUPPLIERS) {
    // La unicidad de cuit es un indice parcial (solo activos) que Prisma no expresa: no hay upsert.
  const existing = await prisma.supplier.findFirst({ where: { cuit, isActive: true } });
  if (!existing) await prisma.supplier.create({ data: { cuit, ...rest } });
  }

  let managersCreated = 0;
  for (const { cuitBase, category, managers, ...rest } of FACTORIES) {
    const cuit = cuitDigits(cuitBase); // las fabricas guardan el CUIT en 11 digitos
    // El CUIT es unico entre todas las fabricas (activas o no).
    const factory =
      (await prisma.factory.findUnique({ where: { cuit } })) ??
      (await prisma.factory.create({ data: { cuit, categoryId: categoryIds.get(category)!, ...rest } }));

    // `id` es correlativo por fabrica (lo generaria el trigger fn_gen_id_manager).
    if ((await prisma.customer.count({ where: { factoryId: factory.id } })) === 0) {
      await prisma.customer.createMany({
        data: managers.map((manager, i) => ({ id: i + 1, factoryId: factory.id, ...manager })),
      });
      managersCreated += managers.length;
    }
  }

  const [categories, suppliers, factories, customers] = await Promise.all([
    prisma.category.count(),
    prisma.supplier.count(),
    prisma.factory.count(),
    prisma.customer.count(),
  ]);
  console.log(
    `Seed OK -> rubros: ${categories}, proveedores: ${suppliers}, fabricas: ${factories}, ` +
      `encargados: ${customers} (nuevos en esta corrida: ${managersCreated})`,
  );

  await seedUsers();
  await seedQuoting();
}

/**
 * 5 solicitudes de cotizacion: una con dos cotizaciones en borrador, tres con una cotizacion
 * en borrador y una sin cotizaciones todavia. Las cotizaciones no tienen items (totales en 0).
 * Idempotente: si ya hay solicitudes no hace nada. Requiere el seed minimo (estados) y los usuarios.
 */
async function seedQuoting(): Promise<void> {
  if ((await prisma.quoteRequest.count()) > 0) {
    console.log('Solicitudes -> ya existian, no se cargan de nuevo');
    return;
  }

  const statuses = await prisma.status.findMany({ where: { scope: { in: ['QUOTE_REQUEST', 'QUOTE'] } } });
  const statusId = (scope: string, name: string): number => {
    const found = statuses.find((s) => s.scope === scope && s.name === name);
    if (!found) throw new Error(`Falta el estado ${scope}/${name}: correr antes "npx prisma db seed".`);
    return found.id;
  };
  const [reception, quoter] = await Promise.all([
    prisma.user.findUnique({ where: { username: 'recepcion' } }),
    prisma.user.findUnique({ where: { username: 'cotizacion' } }),
  ]);
  if (!reception || !quoter) throw new Error('Faltan los usuarios recepcion y cotizacion.');

  const today = new Date();
  const daysAgo = (days: number): Date => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - days));

  const REQUESTS: { factoryCuitBase: string; reference: string | null; description: string; daysAgo: number; drafts: number }[] = [
    { factoryCuitBase: '3071234001', reference: 'OC-4521', description: 'Ejes de transmisión y bujes de bronce para línea de corte', daysAgo: 9, drafts: 2 },
    { factoryCuitBase: '3071234002', reference: 'PED-118', description: 'Mecanizado de bridas de acero SAE 1045', daysAgo: 6, drafts: 1 },
    { factoryCuitBase: '3071234003', reference: null, description: 'Piñones y poleas para cosechadora', daysAgo: 4, drafts: 1 },
    { factoryCuitBase: '3071234004', reference: 'REQ-77', description: 'Conectores roscados con tratamiento térmico', daysAgo: 2, drafts: 1 },
    { factoryCuitBase: '3071234009', reference: 'LS-2026-31', description: 'Rodillos de acero inoxidable para envasadora', daysAgo: 0, drafts: 0 },
  ];

  let number = ((await prisma.quoteRequest.aggregate({ _max: { number: true } }))._max.number ?? 0) + 1;
  let quotesCreated = 0;
  for (const req of REQUESTS) {
    const factory = await prisma.factory.findUnique({ where: { cuit: cuitDigits(req.factoryCuitBase) } });
    const customer = factory && (await prisma.customer.findFirst({ where: { factoryId: factory.id }, orderBy: { id: 'asc' } }));
    if (!factory || !customer) throw new Error(`Falta la fabrica con CUIT base ${req.factoryCuitBase}.`);

    const request = await prisma.quoteRequest.create({
      data: {
        number: number++,
        statusId: statusId('QUOTE_REQUEST', req.drafts > 0 ? 'IN_QUOTATION' : 'PENDING'),
        managerFactoryId: factory.id,
        managerCustomerId: customer.id,
        assignedUserId: quoter.id,
        createdByUserId: reception.id,
        requestDate: daysAgo(req.daysAgo),
        customerReference: req.reference,
        description: req.description,
        descriptionKey: req.description
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .toLowerCase(),
        lastQuoteSequence: req.drafts,
      },
    });

    for (let sequence = 1; sequence <= req.drafts; sequence++) {
      await prisma.quote.create({
        data: {
          quoteRequestId: request.id,
          sequence,
          statusId: statusId('QUOTE', 'DRAFT'),
          responsibleUserId: quoter.id,
          currency: sequence === 1 ? 'ARS' : 'USD',
          exchangeRate: sequence === 1 ? '1.00' : '1200.00',
          validityDays: 15,
        },
      });
      quotesCreated++;
    }
  }
  console.log(`Solicitudes -> creadas: ${REQUESTS.length}, cotizaciones en borrador: ${quotesCreated}`);
}

/** Un usuario por rol. Ver `DEV_USERS` para los nombres de usuario. */
async function seedUsers(): Promise<void> {
  const hasher = new BcryptPasswordHasher(Number(process.env.BCRYPT_COST ?? DEFAULT_BCRYPT_COST));

  const { created, existing } = await seedDevUsers(prisma, hasher);

  console.log(
    `Usuarios de desarrollo -> creados: ${created.join(', ') || '(ninguno)'}; ya existian: ${existing.join(', ') || '(ninguno)'}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
