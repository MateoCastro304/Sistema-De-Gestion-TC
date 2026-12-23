/**
 * Quién pide ver un archivo, según los permisos de su sesión. Hoy ven los archivos quienes tienen el permiso de leer
 * documentación (`ERP` y `EC`); el acceso del Jefe de Taller, por vínculo con una orden de trabajo, se suma con esa
 * historia.
 */
export class FileViewer {
  static readonly READ_PERMISSION = 'file:read';

  private constructor(private readonly readsFiles: boolean) {}

  static fromPermissions(permissions: readonly string[]): FileViewer {
    return new FileViewer(permissions.includes(FileViewer.READ_PERMISSION));
  }

  canReadFiles(): boolean {
    return this.readsFiles;
  }

  equals(other: FileViewer): boolean {
    return this.readsFiles === other.readsFiles;
  }
}
