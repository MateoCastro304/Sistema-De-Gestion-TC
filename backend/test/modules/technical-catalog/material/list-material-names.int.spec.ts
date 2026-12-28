import { INestApplication } from '@nestjs/common';

import {
  TEST_MATERIAL_PREFIX as PREFIX,
  createMaterial,
  deleteTestMaterials,
} from '../../../shared/factories/material.factory';
import { Api, signInAs } from '../../../shared/harness/auth';
import { startTestApp, stopTestApp } from '../../../shared/harness/test-app';

/** CU-37 y CU-39: AT o EC (`material:manage`) piden los nombres de material para el filtro y el combo del alta. */
describe('GET /materials/names', () => {
  let app: INestApplication;
  let at: Api;

  beforeAll(async () => {
    app = await startTestApp();
    at = await signInAs(app, 'AT');
  });

  afterAll(async () => {
    await deleteTestMaterials();
    await stopTestApp();
  });

  beforeEach(async () => {
    await deleteTestMaterials();
    await createMaterial(`${PREFIX} Teflón`, 'Virgen');
    await createMaterial(`${PREFIX} Acero`, '1045');
    await createMaterial(`${PREFIX} Acero`, '1010');
    await createMaterial(`${PREFIX} Acero inoxidable`, 'AISI 304');
    await createMaterial(`${PREFIX} Bronce`, 'SAE 65');
  });

  const testNames = (names: string[]) => names.filter((name) => name.startsWith(PREFIX));

  it('200: the distinct names in alphabetical order, without pagination (escenario 6)', async () => {
    const res = await at.get('/materials/names');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: expect.any(Array) });
    expect(testNames(res.body.items)).toEqual([
      `${PREFIX} Acero`,
      `${PREFIX} Acero inoxidable`,
      `${PREFIX} Bronce`,
      `${PREFIX} Teflón`,
    ]);
  });

  it('does not repeat a name that has several qualities', async () => {
    const res = await at.get('/materials/names');

    expect(testNames(res.body.items).filter((name) => name === `${PREFIX} Acero`)).toHaveLength(1);
  });
});
