import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ListQuoteRequestsRequestDto } from './list-quote-requests.request.dto';

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

const transform = (query: Record<string, string>) =>
  pipe.transform(query, {
    type: 'query',
    metatype: ListQuoteRequestsRequestDto,
  }) as Promise<ListQuoteRequestsRequestDto>;

async function detailsOf(query: Record<string, string>): Promise<{ field: string; message: string }[]> {
  try {
    await transform(query);
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string; message: string }[] }).details;
    }
    throw error;
  }
  return [];
}

describe('ListQuoteRequestsRequestDto', () => {
  it('sin parámetros usa la página 1, el límite 20 y no filtra por asignado', async () => {
    const dto = await transform({});

    expect(dto).toMatchObject({ page: 1, limit: 20 });
    expect(dto.assigneeId).toBeUndefined();
  });

  it('convierte assigneeId en número', async () => {
    await expect(transform({ assigneeId: '7' })).resolves.toMatchObject({ assigneeId: 7 });
  });

  it.each(['0', '-1', 'abc', '1.5'])('rechaza assigneeId=%s con el mensaje del contrato', async (assigneeId) => {
    expect(await detailsOf({ assigneeId })).toEqual([
      { field: 'assigneeId', message: 'Debe ser un número entero mayor o igual a 1.' },
    ]);
  });

  it('acepta un assigneeId enorme: no es de ningún usuario y la lista sale vacía', async () => {
    expect(await detailsOf({ assigneeId: '99999999999' })).toEqual([]);
  });

  it('rechaza un parámetro desconocido', async () => {
    expect((await detailsOf({ unknown: '1' })).map((detail) => detail.field)).toEqual(['unknown']);
  });
});
