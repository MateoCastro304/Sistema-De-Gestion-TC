import { InvalidDocument } from './errors/invalid-document.error';
import { PurchaseOrderDocumentPolicy } from './purchase-order-document-policy';

describe('PurchaseOrderDocumentPolicy', () => {
  const detailsOf = (fileName: string, sizeBytes: number) => {
    try {
      PurchaseOrderDocumentPolicy.validate({ fileName, sizeBytes });
    } catch (error) {
      return (error as InvalidDocument).details ?? [];
    }
    return [];
  };

  it.each(['orden.pdf', 'orden.PDF', 'planilla.xlsx', 'foto.jpg', 'foto.jpeg', 'foto.png'])(
    'admite %s y devuelve su extensión en minúsculas',
    (fileName) => {
      expect(PurchaseOrderDocumentPolicy.validate({ fileName, sizeBytes: 100 }).extension).toBe(
        fileName.split('.').pop()?.toLowerCase(),
      );
    },
  );

  it('admite un archivo de exactamente 50 MB', () => {
    expect(detailsOf('orden.pdf', 52_428_800)).toEqual([]);
  });

  it.each(['orden.doc', 'orden', 'orden.exe'])('rechaza %s por su formato, con el mensaje del contrato', (fileName) => {
    expect(detailsOf(fileName, 100)).toEqual([
      { field: 'fileName', message: `«${fileName}» no es un formato admitido: subí un PDF, XLSX, JPG o PNG.` },
    ]);
  });

  it('rechaza un archivo de más de 50 MB con su peso en megabytes, con el mensaje del contrato', () => {
    expect(detailsOf('orden.pdf', 65_431_142)).toEqual([
      { field: 'sizeBytes', message: '«orden.pdf» pesa 62,4 MB: el máximo es 50 MB.' },
    ]);
  });

  it('rechaza un nombre vacío y un nombre de más de 255 caracteres', () => {
    expect(detailsOf('  ', 100).map((detail) => detail.field)).toEqual(['fileName']);
    expect(detailsOf(`${'a'.repeat(252)}.pdf`, 100).map((detail) => detail.field)).toEqual(['fileName']);
  });

  it.each([0, -5, 1.5])('rechaza un tamaño de %p bytes', (sizeBytes) => {
    expect(detailsOf('orden.pdf', sizeBytes).map((detail) => detail.field)).toEqual(['sizeBytes']);
  });

  it('un documento sin usar cumple su plazo a las 24 horas de confirmado', () => {
    expect(PurchaseOrderDocumentPolicy.unusedUpTo(new Date('2026-12-15T12:00:00.000Z'))).toEqual(
      new Date('2026-12-14T12:00:00.000Z'),
    );
  });

  it('informa juntos el formato y el tamaño inválidos', () => {
    expect(detailsOf('orden.doc', 65_431_142).map((detail) => detail.field)).toEqual(['fileName', 'sizeBytes']);
  });
});
