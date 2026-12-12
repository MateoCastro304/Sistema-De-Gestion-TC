import { INestApplication } from '@nestjs/common';

import { Api, signInAs } from './auth';

/** Roles sin ningún permiso sobre fábricas ni encargados. */
export const ROLES_WITHOUT_ACCESS = ['JT', 'ER', 'AT', 'AS'] as const;

/** Una sesión por rol: `{ EC: Api, JT: Api, … }`. */
export async function signInEachRole(
  app: INestApplication,
  roleCodes: readonly string[],
): Promise<Record<string, Api>> {
  const apis: Record<string, Api> = {};
  for (const code of roleCodes) {
    apis[code] = await signInAs(app, code);
  }
  return apis;
}
