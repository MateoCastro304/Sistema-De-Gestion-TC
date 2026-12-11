import { BusinessDays } from './business-days.vo';

describe('BusinessDays', () => {
  it('suma 7 días hábiles al viernes 20/11/2026 y da el martes 01/12/2026 (ejemplo de RN30)', () => {
    expect(BusinessDays.add('2026-11-20', 7)).toBe('2026-12-01');
  });

  it('desde un sábado, el primer día hábil es el lunes', () => {
    expect(BusinessDays.add('2026-11-21', 1)).toBe('2026-11-23');
  });

  it('con 0 días devuelve la misma fecha', () => {
    expect(BusinessDays.add('2026-11-20', 0)).toBe('2026-11-20');
  });
});
