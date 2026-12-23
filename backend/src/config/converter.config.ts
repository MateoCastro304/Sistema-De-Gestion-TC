import { registerAs } from '@nestjs/config';

/** Tiempo máximo de espera del conversor si no se define `FILE_CONVERTER_TIMEOUT_MS`: 2 minutos (ADR-017). */
export const DEFAULT_CONVERTER_TIMEOUT_MS = 120_000;

export default registerAs('converter', () => ({
  // Sin URL no hay conversor: los archivos esperan en PROCESSING sin gastar intentos.
  url: process.env.FILE_CONVERTER_URL || undefined,
  timeoutMs: Number(process.env.FILE_CONVERTER_TIMEOUT_MS) || DEFAULT_CONVERTER_TIMEOUT_MS,
}));
