import { BadRequestException, PipeTransform } from '@nestjs/common';

/**
 * Valida que un parámetro de ruta sea un UUID. Si no lo es, responde el 400 del
 * contrato: `code: INVALID_PATH_PARAMETER` y un `details` con el nombre del
 * parámetro. Sin esto, la base rechaza el valor y sale un 500.
 */
export class ParseUuidPathPipe implements PipeTransform<string, string> {
  private static readonly UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  constructor(
    private readonly field: string,
    private readonly message: string,
  ) {}

  transform(value: string): string {
    if (!ParseUuidPathPipe.UUID.test(value)) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        code: 'INVALID_PATH_PARAMETER',
        message: this.message,
        details: [{ field: this.field, message: 'Debe ser un identificador válido.' }],
      });
    }
    return value;
  }
}
