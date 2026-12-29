/**
 * Baja un archivo con su nombre: un enlace `download` que se toca y se quita.
 * Con la URL firmada de S3 (otro origen) el navegador ignora `download` y usa
 * el nombre que manda S3 en `Content-Disposition`; con los mocks (`blob:`) lo
 * toma de acá.
 */
export function saveFile(url: string, fileName: string): void {
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.rel = 'noopener'
  document.body.append(link)
  link.click()
  link.remove()
}

/**
 * Baja un PDF por URL firmada con el nombre dado: lo trae a un `blob:` (del
 * mismo origen, así el navegador respeta `download`) y lo guarda. Si no se puede
 * traer (el almacenamiento no permite el pedido desde la app), cae a `saveFile`
 * con la URL, que depende de lo que mande el almacenamiento.
 */
export async function downloadPdf(url: string, fileName: string): Promise<void> {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`pdf failed to load: ${response.status}`)
    const blobUrl = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: 'application/pdf' }))
    saveFile(blobUrl, fileName)
    // El navegador ya empezó a guardarlo: se libera después, no en el mismo turno.
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000)
  } catch {
    saveFile(url, fileName)
  }
}
