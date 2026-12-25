import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** Un conjunto o una reparación, de primer nivel o componente, quedaría sin componentes (CU-14.2, escenario 11). */
export class AssemblyWithoutComponents extends DomainError {
  readonly code = 'ASSEMBLY_WITHOUT_COMPONENTS';

  constructor() {
    super('Un conjunto o una reparación tiene que tener al menos un componente.');
  }
}
