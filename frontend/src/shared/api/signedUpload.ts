import { http } from './http'

/**
 * La URL firmada que devuelve la API para subir el contenido de un archivo
 * (`upload` de §3.15 y §3.16): se le hace un `PUT` con esos headers antes de
 * que venza.
 */
export interface SignedUpload {
  method: 'PUT'
  url: string
  headers: Record<string, string>
  expiresAt: string
}

/**
 * Sube el contenido directo a la URL firmada, con los headers que dio la API.
 * `http` no le agrega Authorization a una URL absoluta, y acá tampoco se
 * mandan cookies.
 */
export async function uploadToSignedUrl(upload: SignedUpload, file: Blob): Promise<void> {
  await http.request({
    method: upload.method,
    url: upload.url,
    data: file,
    headers: upload.headers,
    withCredentials: false,
    // Un archivo de 50 MB tarda más que los 15 s de una llamada a la API.
    timeout: 0,
  })
}
