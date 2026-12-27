import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { PurchaseOrderDocumentUploadRequestDto } from './purchase-order-document-upload.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

const aDocument = { fileName: 'orden.pdf', mimeType: 'application/pdf', sizeBytes: 1024 };

async function fieldsOf(body: Record<string, unknown>): Promise<string[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype: PurchaseOrderDocumentUploadRequestDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string }[] }).details.map((detail) => detail.field);
    }
    throw error;
  }
  return [];
}

describe('PurchaseOrderDocumentUploadRequestDto', () => {
  it('acepta un documento completo', async () => {
    await expect(fieldsOf(aDocument)).resolves.toEqual([]);
  });

  it.each(['fileName', 'mimeType', 'sizeBytes'])('pide %s si falta', async (field) => {
    await expect(fieldsOf({ ...aDocument, [field]: undefined })).resolves.toEqual([field]);
  });
});
