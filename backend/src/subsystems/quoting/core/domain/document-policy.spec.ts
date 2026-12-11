import { DocumentCandidate, DocumentPolicy } from './document-policy';
import { InvalidDocument } from './errors/invalid-document.error';
import type { DocumentType } from './value-objects/document-type';

const candidate = (overrides: Partial<DocumentCandidate> = {}): DocumentCandidate => ({
  type: 'DRAWING',
  fileName: 'plano.pdf',
  sizeBytes: 1024,
  ...overrides,
});

const rejectedFields = (document: DocumentCandidate): string[] => {
  try {
    DocumentPolicy.validate(document);
  } catch (error) {
    if (error instanceof InvalidDocument) {
      return (error.details ?? []).map((detail) => detail.field);
    }
    throw error;
  }
  return [];
};

describe('DocumentPolicy', () => {
  describe('extensiones', () => {
    it.each<[DocumentType, string[]]>([
      ['REQUEST_PDF', ['pdf']],
      ['DRAWING', ['pdf', 'dwg', 'dxf']],
      ['PATTERN_PHOTO', ['jpg', 'jpeg', 'png']],
      ['MODEL_3D', ['step', 'stp', 'iges', 'igs', 'sldprt', 'stl', 'obj']],
    ])('%s acepta las del contrato', (type, extensions) => {
      for (const extension of extensions) {
        expect(DocumentPolicy.validate(candidate({ type, fileName: `a.${extension}` }))).toEqual({ extension });
      }
    });

    it('compara sin distinguir mayúsculas y devuelve minúsculas', () => {
      expect(DocumentPolicy.validate(candidate({ fileName: 'PLANO.DWG' }))).toEqual({ extension: 'dwg' });
    });

    it.each<[DocumentType, string]>([
      ['MODEL_3D', 'foto.jpg'],
      ['REQUEST_PDF', 'pedido.dwg'],
      ['PATTERN_PHOTO', 'foto.pdf'],
      ['DRAWING', 'plano'],
    ])('%s rechaza "%s"', (type, fileName) => {
      expect(rejectedFields(candidate({ type, fileName }))).toEqual(['fileName']);
    });

    it.each(['', '   ', `${'a'.repeat(252)}.pdf`])('rechaza un nombre vacío o demasiado largo (%#)', (fileName) => {
      expect(rejectedFields(candidate({ fileName }))).toEqual(['fileName']);
    });
  });

  describe('tamaño', () => {
    it('acepta exactamente 52.428.800 bytes', () => {
      expect(rejectedFields(candidate({ sizeBytes: 52_428_800 }))).toEqual([]);
    });

    it.each([52_428_801, 0, -1, 1.5])('rechaza %p bytes', (sizeBytes) => {
      expect(rejectedFields(candidate({ sizeBytes }))).toEqual(['sizeBytes']);
    });
  });

  describe('cantidad', () => {
    it('solo el PDF de la solicitud admite uno', () => {
      const types: DocumentType[] = ['REQUEST_PDF', 'DRAWING', 'PATTERN_PHOTO', 'MODEL_3D'];

      expect(types.filter((type) => DocumentPolicy.isSingle(type))).toEqual(['REQUEST_PDF']);
    });

    it('señala el grupo ocupado en `type`', () => {
      expect(DocumentPolicy.occupiedSlot().details?.map((detail) => detail.field)).toEqual(['type']);
    });
  });
});
