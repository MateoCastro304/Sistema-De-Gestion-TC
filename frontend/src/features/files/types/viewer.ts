/**
 * Lo que la ventana "Ver en grande" le pide a cada visor (imagen, PDF, 3D):
 * imprimir lo que muestra y, en el 3D, volver a la vista inicial.
 */
export interface ViewerHandle {
  /** Abre el diálogo de impresión; falla si no se pudo cargar lo que se imprime. */
  print: () => Promise<void>
  /** "Restablecer vista" (solo el visor 3D). */
  reset?: () => void
}
