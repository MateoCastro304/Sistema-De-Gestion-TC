import { InMemoryMaterialRepository } from '../../../infrastructure/persistence/in-memory/in-memory-material.repository';
import { MaterialNotFound } from '../../domain/errors/material-not-found.error';
import { GetMaterialById } from './get-material-by-id.use-case';
import { RegisterMaterial } from './register-material.use-case';

describe('GetMaterialById', () => {
  let repository: InMemoryMaterialRepository;
  let useCase: GetMaterialById;

  beforeEach(() => {
    repository = new InMemoryMaterialRepository();
    useCase = new GetMaterialById(repository);
  });

  it('devuelve el material con ese id', async () => {
    const saved = await new RegisterMaterial(repository).execute({ name: 'Acero', quality: '1045', authorId: 1 });

    const material = await useCase.execute(saved.getId() as number);

    expect(material.getName()).toBe('Acero');
    expect(material.getQuality()).toBe('1045');
  });

  it('rechaza un id que no existe', async () => {
    await expect(useCase.execute(99)).rejects.toThrow(MaterialNotFound);
  });
});
