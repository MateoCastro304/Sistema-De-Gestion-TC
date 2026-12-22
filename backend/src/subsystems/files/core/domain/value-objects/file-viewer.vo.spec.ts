import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { FileViewer } from './file-viewer.vo';

describe('FileViewer', () => {
  it.each([
    ['con el permiso de leer archivos', ['file:read'], true],
    ['con ese permiso entre otros', ['quote-request:manage', 'file:read'], true],
    ['sin permisos', [], false],
    ['con otros permisos', ['quote-request:manage'], false],
  ])('%s, puede leer archivos: %s', (_caso, permissions, expected) => {
    expect(FileViewer.fromPermissions(permissions).canReadFiles()).toBe(expected);
  });

  it('dos visores con el mismo acceso son iguales', () => {
    expect(FileViewer.fromPermissions(['file:read']).equals(FileViewer.fromPermissions(['file:read', 'x']))).toBe(true);
    expect(FileViewer.fromPermissions(['file:read']).equals(FileViewer.fromPermissions([]))).toBe(false);
  });

  describe('sobre un archivo', () => {
    it('lo ve quien lee archivos si su subida está confirmada', () => {
      const viewer = FileViewer.fromPermissions(['file:read']);
      const world = new FilesWorld();

      expect(world.file().isVisibleTo(viewer)).toBe(true);
      expect(world.file({ confirmed: false }).isVisibleTo(viewer)).toBe(false);
    });

    it('no lo ve quien no lee archivos', () => {
      expect(new FilesWorld().file().isVisibleTo(FileViewer.fromPermissions([]))).toBe(false);
    });
  });
});
