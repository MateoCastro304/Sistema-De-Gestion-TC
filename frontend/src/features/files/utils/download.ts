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
