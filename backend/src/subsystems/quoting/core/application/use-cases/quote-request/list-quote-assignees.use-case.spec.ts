import { ListQuoteAssignees } from './list-quote-assignees.use-case';
import { FakeAssigneeDirectory } from '../test-support/quoting-fakes';

describe('ListQuoteAssignees', () => {
  it('ordena por nombre y apellido', async () => {
    const assignees = new FakeAssigneeDirectory();
    assignees.active = [
      { id: 1, firstName: 'Federico', lastName: 'Paz' },
      { id: 2, firstName: 'Daniel', lastName: 'Castro' },
      { id: 3, firstName: 'Daniel', lastName: 'Álvarez' },
    ];

    const sorted = await new ListQuoteAssignees(assignees).execute();

    expect(sorted.map((assignee) => assignee.id)).toEqual([3, 2, 1]);
  });

  it('sin Encargados de Cotización activos devuelve una lista vacía', async () => {
    const assignees = new FakeAssigneeDirectory();
    assignees.active = [];

    await expect(new ListQuoteAssignees(assignees).execute()).resolves.toEqual([]);
  });
});
