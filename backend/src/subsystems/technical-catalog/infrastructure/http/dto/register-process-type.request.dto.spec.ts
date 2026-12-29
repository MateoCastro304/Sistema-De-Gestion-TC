import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { RegisterProcessTypeRequestDto } from './register-process-type.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

async function fieldsOf(body: Record<string, unknown>): Promise<string[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype: RegisterProcessTypeRequestDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string }[] }).details.map((detail) => detail.field);
    }
    throw error;
  }
  return [];
}

describe('RegisterProcessTypeRequestDto', () => {
  it('rechaza un campo que el contrato no define', async () => {
    await expect(fieldsOf({ name: 'Torneado', isActive: true })).resolves.toEqual(['isActive']);
  });
});
