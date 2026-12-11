/**
 * pdf.js y su worker se cargan recién cuando hacen falta (abrir o imprimir un
 * PDF): no entran en el bundle inicial (task, "4. Frontend").
 */
export async function loadPdfjs() {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  return pdfjs
}
