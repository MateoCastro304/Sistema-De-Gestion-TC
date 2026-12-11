import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ModifyQuoteItemRequestDto } from './modify-quote-item.request.dto';
import { RegisterQuoteItemRequestDto } from './register-quote-item.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

type Details = { field: string; message: string }[];

async function detailsOf(type: new () => object, value: unknown): Promise<Details | null> {
  try {
    await pipe.transform(value, { type: 'body', metatype: type });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: Details }).details;
    }
    throw error;
  }
  return null;
}

const NUMBER_MESSAGE = 'Tiene que ser un número mayor a 0 (hasta dos decimales)';

const aBody = (): Record<string, any> => ({
  type: 'SINGLE_PART',
  part: { mode: 'NEW', drawingNumber: 'EDA-PL-1043', revision: null, name: 'Eje de transmisión' },
  description: 'Eje de transmisión Ø 40 × 320 mm',
  quantity: 5,
  deliveryDays: 15,
  documentIds: ['6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b02'],
  material: { materialId: 2, presentation: 'Barra redonda', unit: 'KG', supplierId: 9, quantity: 12, unitPrice: 2900 },
  ownProcesses: [{ processTypeId: 2, description: 'Torneado', hoursPerUnit: 0.5, hourlyRate: 2547 }],
  outsourcedProcesses: [{ name: 'Templado', description: 'Templado y revenido', supplierId: 10, totalCost: 15000 }],
  painting: { paintType: 'Epoxi', supplierId: 6, liters: 2, pricePerLiter: 8000, hoursPerUnit: 0.5, hourlyRate: 1000 },
  spareParts: [{ description: 'Rodamiento', supplierId: 8, quantityPerUnit: 2, unitPrice: 1000 }],
});

/** Copia el cuerpo y deja `path` (`material.unit`, `ownProcesses[0].hourlyRate`) con `value`; `undefined` lo quita. */
function withPath(body: Record<string, any>, path: string, value: unknown): Record<string, any> {
  const copy = structuredClone(body);
  const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  const last = keys.pop() as string;
  const parent = keys.reduce((node, key) => node[key], copy);
  if (value === undefined) delete parent[last];
  else parent[last] = value;
  return copy;
}

describe('RegisterQuoteItemRequestDto (POST /quotations/:id/items body)', () => {
  it('acepta el ejemplo completo del contrato', async () => {
    expect(await detailsOf(RegisterQuoteItemRequestDto, aBody())).toBeNull();
  });

  it('acepta un ítem sin documentIds, sin pintura y con la pintura en null', async () => {
    const minimal = aBody();
    delete minimal.documentIds;
    delete minimal.painting;

    expect(await detailsOf(RegisterQuoteItemRequestDto, minimal)).toBeNull();
    expect(await detailsOf(RegisterQuoteItemRequestDto, { ...minimal, painting: null })).toBeNull();
  });

  describe('datos del ítem', () => {
    it.each([
      ['description', 'Ingresá la descripción del ítem'],
      ['quantity', 'Ingresá la cantidad'],
      ['deliveryDays', 'Ingresá el plazo de entrega'],
      ['material', 'El material es obligatorio: elegilo de la lista o registrá uno nuevo'],
      ['part', 'Indicá la pieza del ítem.'],
    ])('rechaza el cuerpo sin %s', async (field, message) => {
      expect(await detailsOf(RegisterQuoteItemRequestDto, withPath(aBody(), field, undefined))).toEqual([
        { field, message },
      ]);
    });

    it.each([
      ['description', '', 'Ingresá la descripción del ítem'],
      ['description', 'x'.repeat(301), 'Tiene como máximo 300 caracteres'],
      ['quantity', 0, 'La cantidad tiene que ser un número entero mayor a 0'],
      ['quantity', 1.5, 'La cantidad tiene que ser un número entero mayor a 0'],
      ['quantity', 'tres', 'La cantidad tiene que ser un número entero mayor a 0'],
      ['quantity', 1_000_001, 'La cantidad tiene que ser un número entero mayor a 0'],
      ['deliveryDays', 366, 'El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0'],
      ['deliveryDays', -1, 'El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0'],
    ])('rechaza %s con el valor %p', async (field, value, message) => {
      expect(await detailsOf(RegisterQuoteItemRequestDto, withPath(aBody(), field, value))).toEqual([
        { field, message },
      ]);
    });

    it('rechaza un tipo de ítem distinto de pieza individual', async () => {
      expect(await detailsOf(RegisterQuoteItemRequestDto, { ...aBody(), type: 'ASSEMBLY' })).toEqual([
        { field: 'type', message: 'En este sprint solo se cotizan piezas individuales.' },
      ]);
    });

    it.each([
      ['no es una lista', 'abc'],
      ['no es un UUID', ['no-es-un-uuid']],
    ])('rechaza documentIds que %s', async (_name, documentIds) => {
      const details = await detailsOf(RegisterQuoteItemRequestDto, { ...aBody(), documentIds });

      expect(details?.map((detail) => detail.field)).toEqual(['documentIds']);
    });
  });

  describe('componentes', () => {
    const REQUIRED: Record<string, string[]> = {
      material: ['materialId', 'presentation', 'unit', 'supplierId', 'quantity', 'unitPrice'],
      'ownProcesses[0]': ['processTypeId', 'description', 'hoursPerUnit', 'hourlyRate'],
      'outsourcedProcesses[0]': ['name', 'description', 'supplierId', 'totalCost'],
      painting: ['paintType', 'supplierId', 'liters', 'pricePerLiter', 'hoursPerUnit', 'hourlyRate'],
      'spareParts[0]': ['description', 'supplierId', 'quantityPerUnit', 'unitPrice'],
    };
    const MISSING = Object.entries(REQUIRED).flatMap(([component, fields]) =>
      fields.map((field) => `${component}.${field}`),
    );

    it.each(MISSING)('rechaza el cuerpo sin %s e informa su ruta', async (path) => {
      const details = await detailsOf(RegisterQuoteItemRequestDto, withPath(aBody(), path, undefined));

      expect(details).toEqual([{ field: path, message: expect.any(String) }]);
    });

    it.each([
      ['painting.liters', 0],
      ['painting.liters', 1.234],
      ['material.quantity', -1],
      ['ownProcesses[0].hourlyRate', 0],
      ['spareParts[0].unitPrice', 2.505],
      ['outsourcedProcesses[0].totalCost', 'mucho'],
    ])('rechaza %s con el valor %p', async (path, value) => {
      expect(await detailsOf(RegisterQuoteItemRequestDto, withPath(aBody(), path, value))).toEqual([
        { field: path, message: NUMBER_MESSAGE },
      ]);
    });

    it.each([
      ['material.presentation', 100],
      ['ownProcesses[0].description', 300],
      ['outsourcedProcesses[0].name', 100],
      ['outsourcedProcesses[0].description', 300],
      ['painting.paintType', 100],
      ['spareParts[0].description', 200],
      ['part.name', 120],
      ['part.drawingNumber', 60],
      ['part.revision', 20],
      ['part.variant', 500],
    ])('rechaza %s con más de %p caracteres', async (path, max) => {
      expect(await detailsOf(RegisterQuoteItemRequestDto, withPath(aBody(), path, 'x'.repeat(max + 1)))).toEqual([
        { field: path, message: `Tiene como máximo ${max} caracteres` },
      ]);
    });

    it.each([
      ['material.materialId', '5'],
      ['material.materialId', null],
      ['material.supplierId', 0],
      ['ownProcesses[0].processTypeId', -1],
      ['spareParts[0].supplierId', 'x'],
    ])('rechaza el identificador %s con el valor %p antes de que llegue al catálogo', async (path, value) => {
      const details = await detailsOf(RegisterQuoteItemRequestDto, withPath(aBody(), path, value));

      expect(details).toEqual([{ field: path, message: expect.any(String) }]);
    });

    it.each([
      ['un arreglo', (b: any) => [b.material]],
      ['dos materiales', (b: any) => [b.material, b.material]],
      ['un texto', () => 'Acero'],
    ])('rechaza el material como %s', async (_name, build) => {
      const body = aBody();

      expect(await detailsOf(RegisterQuoteItemRequestDto, { ...body, material: build(body) })).toEqual([
        { field: 'material', message: 'El material es obligatorio: elegilo de la lista o registrá uno nuevo' },
      ]);
    });

    it('rechaza la pintura con campos faltantes aunque llegue otro campo', async () => {
      const painting = { paintType: 'Epoxi' };

      const details = await detailsOf(RegisterQuoteItemRequestDto, { ...aBody(), painting });

      expect(details?.map((detail) => detail.field)).toEqual([
        'painting.supplierId',
        'painting.liters',
        'painting.pricePerLiter',
        'painting.hoursPerUnit',
        'painting.hourlyRate',
      ]);
    });

    it('rechaza un campo que el contrato no define dentro de un componente', async () => {
      const details = await detailsOf(RegisterQuoteItemRequestDto, withPath(aBody(), 'material.color', 'rojo'));

      expect(details).toEqual([{ field: 'material.color', message: expect.any(String) }]);
    });
  });

  describe('pieza', () => {
    it.each([['NEW'], ['NEW_REVISION'], ['NEW_VARIANT'], ['NEW_WITHOUT_DRAWING']])(
      'acepta el modo %s',
      async (mode) => {
        const part = { mode, drawingNumber: 'P-450', revision: 'A', variant: 'Galvanizada', name: 'Brida' };

        expect(await detailsOf(RegisterQuoteItemRequestDto, { ...aBody(), part })).toBeNull();
      },
    );

    it('acepta una pieza existente por su id', async () => {
      expect(
        await detailsOf(RegisterQuoteItemRequestDto, { ...aBody(), part: { mode: 'EXISTING', partId: 4 } }),
      ).toBeNull();
    });

    it.each([
      ['mode', { mode: 'OTRO' }, 'part.mode'],
      ['partId faltante en EXISTING', { mode: 'EXISTING' }, 'part.partId'],
      ['partId que no es un entero', { mode: 'EXISTING', partId: 'uno' }, 'part.partId'],
      ['nombre que no es un texto', { mode: 'NEW', name: 5 }, 'part.name'],
    ])('rechaza %s', async (_name, part, field) => {
      expect(await detailsOf(RegisterQuoteItemRequestDto, { ...aBody(), part })).toEqual([
        { field, message: expect.any(String) },
      ]);
    });
  });
});

describe('ModifyQuoteItemRequestDto (PATCH /quotations/:id/items/:itemId body)', () => {
  it('acepta cualquier subconjunto de campos, también el cuerpo vacío (lo rechaza el caso de uso)', async () => {
    expect(await detailsOf(ModifyQuoteItemRequestDto, {})).toBeNull();
    expect(await detailsOf(ModifyQuoteItemRequestDto, { quantity: 10 })).toBeNull();
    expect(await detailsOf(ModifyQuoteItemRequestDto, { material: { unitPrice: 3000 } })).toBeNull();
    expect(await detailsOf(ModifyQuoteItemRequestDto, { painting: null, documentIds: [] })).toBeNull();
  });

  it.each([
    ['type', { type: 'SINGLE_PART' }],
    ['part', { part: { mode: 'EXISTING', partId: 1 } }],
  ])('rechaza modificar %s e informa ese campo', async (field, body) => {
    expect(await detailsOf(ModifyQuoteItemRequestDto, body)).toEqual([
      { field, message: 'El tipo de ítem y la pieza no se modifican' },
    ]);
  });

  it('rechaza quitar el material con null', async () => {
    expect(await detailsOf(ModifyQuoteItemRequestDto, { material: null })).toEqual([
      { field: 'material', message: expect.any(String) },
    ]);
  });

  it.each([
    [{ quantity: 0 }, 'quantity'],
    [{ description: '' }, 'description'],
    [{ material: { quantity: -1 } }, 'material.quantity'],
    [
      { ownProcesses: [{ id: 'x', processTypeId: 2, description: 'a', hoursPerUnit: 1, hourlyRate: 1 }] },
      'ownProcesses[0].id',
    ],
  ])('rechaza el cambio %j e informa %s', async (body, field) => {
    const details = await detailsOf(ModifyQuoteItemRequestDto, body);

    expect(details?.map((detail) => detail.field)).toEqual([field]);
  });

  it('pide todos los campos de la pintura: el objeto reemplaza la pintura completa', async () => {
    const details = await detailsOf(ModifyQuoteItemRequestDto, { painting: { liters: 3 } });

    expect(details?.map((detail) => detail.field)).toEqual([
      'painting.paintType',
      'painting.supplierId',
      'painting.pricePerLiter',
      'painting.hoursPerUnit',
      'painting.hourlyRate',
    ]);
  });
});
