import { SystemClock } from './system-clock';

describe('SystemClock', () => {
  afterEach(() => jest.useRealTimers());

  it.each([
    ['2026-12-24T01:30:00.000Z', '2026-12-23'],
    ['2026-12-24T03:00:00.000Z', '2026-12-24'],
  ])('dateOf(%s) es %s en la zona del negocio', (instant, date) => {
    expect(new SystemClock().dateOf(new Date(instant))).toBe(date);
  });

  it('usa la zona que recibe, no la del proceso', () => {
    expect(new SystemClock('UTC').dateOf(new Date('2026-12-24T01:30:00.000Z'))).toBe('2026-12-24');
  });

  it('toma como hoy el día de ahora en la zona del negocio', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-24T01:30:00.000Z'));

    expect(new SystemClock().today()).toBe('2026-12-23');
  });
});
