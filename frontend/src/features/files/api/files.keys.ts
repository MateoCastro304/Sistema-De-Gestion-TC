/**
 * Claves de React Query de los archivos. La vista se guarda con su propia
 * clave para poder descartarla al cerrar la ventana: su URL firmada no se
 * reutiliza (D-84).
 */
export const fileKeys = {
  all: ['files'] as const,
  detail: (fileId: string) => [...fileKeys.all, 'detail', fileId] as const,
  preview: (fileId: string) => [...fileKeys.all, 'preview', fileId] as const,
}
