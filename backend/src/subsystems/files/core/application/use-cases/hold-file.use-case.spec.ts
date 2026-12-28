import { FilesWorld, REQUEST_ID } from '../../../infrastructure/persistence/in-memory/files-world';
import { HoldFile, HoldFileInput } from './hold-file.use-case';

describe('HoldFile', () => {
  let world: FilesWorld;
  let hold: HoldFile;

  const input = (fileId: string, overrides: Partial<HoldFileInput> = {}): HoldFileInput => ({
    owner: { entityType: 'QUOTE_REQUEST', entityId: REQUEST_ID },
    fileId,
    documentType: 'DRAWING',
    ...overrides,
  });

  beforeEach(() => {
    world = new FilesWorld();
    hold = new HoldFile(world.files);
  });

  it('bloquea un archivo confirmado de la entidad', async () => {
    const id = world.file().getId();

    await expect(hold.execute(input(id))).resolves.toBe(true);
  });

  it.each<[string, Partial<HoldFileInput>]>([
    ['es de otra entidad', { owner: { entityType: 'QUOTE_REQUEST', entityId: REQUEST_ID + 1 } }],
    ['es de otro tipo', { documentType: 'PURCHASE_ORDER' }],
  ])('no bloquea uno que %s', async (_case, overrides) => {
    const id = world.file().getId();

    await expect(hold.execute(input(id, overrides))).resolves.toBe(false);
  });

  it('no bloquea uno sin confirmar ni uno que la limpieza ya reservó', async () => {
    const pending = world.file({ confirmed: false }).getId();
    const claimed = world.file().getId();
    await world.files.claimConfirmedForPurge(claimed);

    await expect(hold.execute(input(pending))).resolves.toBe(false);
    await expect(hold.execute(input(claimed))).resolves.toBe(false);
  });
});
