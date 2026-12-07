import type { Response } from 'supertest';

import { expectError } from './envelopes';

/**
 * Error con el `code` del catálogo y, si se pasa, `details` exacto.
 * No compara `message`. Con `details` omitido no se mira ese campo.
 */
export function expectErrorCode(
  res: Response,
  status: number,
  errorName: string,
  code: string,
  details?: Array<{ field: string; message: string | unknown }>,
): void {
  expectError(res, status, errorName);
  expect(res.body.code).toBe(code);
  if (details !== undefined) {
    expect(res.body.details).toEqual(details);
  }
}
