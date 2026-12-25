import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ModifyQuoteItemRequestDto } from '../dto/modify-quote-item.request.dto';
import { RegisterQuoteItemRequestDto } from '../dto/register-quote-item.request.dto';
import { QuoteItemRequestMapper } from './quote-item-request.mapper';

describe('QuoteItemRequestMapper', () => {
  it('rechaza el PATCH sin ningún dato a modificar con el 400 sobre `body`', () => {
    const empty = Object.assign(new ModifyQuoteItemRequestDto(), { documentIds: undefined, material: undefined });

    try {
      QuoteItemRequestMapper.toModifyInput(empty, 1, 2);
      fail('tendría que haber rechazado el cuerpo vacío');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        code: 'VALIDATION_ERROR',
        details: [{ field: 'body', message: expect.any(String) }],
      });
    }
  });

  it('no deja pasar las propiedades que el DTO declara sin valor: un cambio parcial del material no pisa el resto', () => {
    const dto = Object.assign(new ModifyQuoteItemRequestDto(), {
      material: { materialId: undefined, unitPrice: 3000 },
    });

    const { changes } = QuoteItemRequestMapper.toModifyInput(dto, 1, 2);

    expect(changes.material).toEqual({ unitPrice: 3000 });
    expect(Object.keys(changes.material as object)).toEqual(['unitPrice']);
  });

  it('arma la pieza existente solo con su id y la nueva solo con los datos que llegaron', () => {
    const base = { description: 'd', quantity: 1, deliveryDays: 1, material: {} };
    const existing = Object.assign(new RegisterQuoteItemRequestDto(), {
      ...base,
      part: { mode: 'EXISTING', partId: 4, name: undefined },
    });
    const created = Object.assign(new RegisterQuoteItemRequestDto(), {
      ...base,
      part: { mode: 'NEW', drawingNumber: 'P-450', name: 'Brida', variant: undefined, revision: undefined },
    });

    expect(QuoteItemRequestMapper.toRegisterInput(existing, 1, 7).part).toEqual({ mode: 'EXISTING', partId: 4 });
    expect(QuoteItemRequestMapper.toRegisterInput(created, 1, 7).part).toEqual({
      mode: 'NEW',
      drawingNumber: 'P-450',
      name: 'Brida',
    });
  });
});

describe('QuoteItemRequestMapper con un conjunto', () => {
  const component = {
    type: 'SINGLE_PART',
    part: { mode: 'NEW', name: 'Eje' },
    description: 'Eje',
    quantityPerAssembly: 2,
    material: { materialId: 2 },
  };

  it('arma los componentes nuevos de todos los niveles, cada uno con su pieza', () => {
    const dto = plainToInstance(RegisterQuoteItemRequestDto, {
      type: 'ASSEMBLY',
      part: { mode: 'EXISTING', partId: 4 },
      material: null,
      components: [{ ...component, type: 'ASSEMBLY', components: [component] }],
    });

    const input = QuoteItemRequestMapper.toRegisterInput(dto, 1, 7);

    expect(input).toMatchObject({ type: 'ASSEMBLY', material: null });
    expect(input.components?.[0].components?.[0]).toMatchObject({
      part: { mode: 'NEW', name: 'Eje' },
      quantityPerAssembly: 2,
    });
  });

  it('en el PATCH distingue el componente que se modifica del que se agrega', () => {
    const dto = plainToInstance(ModifyQuoteItemRequestDto, {
      components: [{ id: 62, quantityPerAssembly: 3 }, component],
    });

    const [changed, added] = QuoteItemRequestMapper.toModifyInput(dto, 1, 2).changes.components ?? [];

    expect(JSON.parse(JSON.stringify(changed))).toEqual({ id: 62, quantityPerAssembly: 3 });
    expect(added).not.toHaveProperty('id');
    expect(added).toMatchObject({ part: { mode: 'NEW', name: 'Eje' }, quantityPerAssembly: 2 });
  });
});
