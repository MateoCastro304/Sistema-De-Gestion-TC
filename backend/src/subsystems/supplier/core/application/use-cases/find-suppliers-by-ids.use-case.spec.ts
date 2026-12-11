import { FindSuppliersByIds } from './find-suppliers-by-ids.use-case';
import { InMemorySupplierRepository } from '../../../infrastructure/persistence/in-memory/in-memory-supplier.repository';
import { Supplier } from '../../domain/entities/supplier';

describe('FindSuppliersByIds', () => {
  let repo: InMemorySupplierRepository;
  let useCase: FindSuppliersByIds;

  beforeEach(() => {
    repo = new InMemorySupplierRepository();
    useCase = new FindSuppliersByIds(repo);
  });

  it('devuelve los proveedores que existen, también el dado de baja, y omite los ids sin proveedor', async () => {
    const active = await repo.save(Supplier.create('Aceros del Sur', 'MATERIAL'));
    const inactive = await repo.save(Supplier.create('Pinturas Sur', 'PAINT'));
    inactive.deactivate();
    await repo.save(inactive);

    const found = await useCase.execute([active.getId()!, inactive.getId()!, 99]);

    expect(found.map((supplier) => supplier.getId())).toEqual([active.getId(), inactive.getId()]);
    expect(found[1].getActive()).toBe(false);
  });

  it('no repite el proveedor cuando el id llega dos veces', async () => {
    const supplier = await repo.save(Supplier.create('Aceros del Sur', 'MATERIAL'));

    const found = await useCase.execute([supplier.getId()!, supplier.getId()!]);

    expect(found).toHaveLength(1);
  });
});
