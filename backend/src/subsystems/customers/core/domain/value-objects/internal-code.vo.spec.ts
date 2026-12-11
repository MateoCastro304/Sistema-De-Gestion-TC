import { InternalCode } from './internal-code.vo';
import { PartValidationError } from '../errors/part-validation.error';

describe('InternalCode', () => {
  it.each([
    [1, 'OXY-0001'],
    [42, 'OXY-0042'],
    [9999, 'OXY-9999'],
  ])('arma el correlativo %i como %s', (sequence, expected) => {
    const code = InternalCode.create('OXY', sequence);
    expect(code.getValue()).toBe(expected);
    expect(code.getSequence()).toBe(sequence);
  });

  it.each([[0], [-1], [10000], [1.5]])('rechaza el correlativo %p', (sequence) => {
    expect(() => InternalCode.create('OXY', sequence)).toThrow(PartValidationError);
  });
});
