import { Money } from './money.vo';

describe('Money', () => {
  it('multiplica y redondea a dos decimales, mitad hacia arriba', () => {
    expect(Money.of(2547).times(0.5).toNumber()).toBe(1273.5);
    expect(Money.of(0.05).times(0.1).toNumber()).toBe(0.01);
    expect(Money.of(2900).times(12).toNumber()).toBe(34800);
  });

  it('divide por la cantidad y redondea', () => {
    expect(Money.of(100000).dividedBy(3).toNumber()).toBe(33333.33);
    expect(Money.of(84667.5).dividedBy(5).toNumber()).toBe(16933.5);
    expect(Money.of(0.05).dividedBy(2).toNumber()).toBe(0.03);
  });

  it('aplica un descuento porcentual', () => {
    expect(Money.of(100000).withDiscount(3).toNumber()).toBe(97000);
    expect(Money.of(97000).withDiscount(10).toNumber()).toBe(87300);
    expect(Money.of(100).withDiscount(null).toNumber()).toBe(100);
  });

  it('calcula un porcentaje del importe', () => {
    expect(Money.of(218262).percentage(30).toNumber()).toBe(65478.6);
  });

  it('suma y resta sin error de punto flotante', () => {
    expect(Money.of(0.1).plus(Money.of(0.2)).toNumber()).toBe(0.3);
    expect(Money.of(1).minus(Money.of(0.99)).toNumber()).toBe(0.01);
  });

  it('no se desborda con cantidades grandes', () => {
    expect(Money.of(1_000_000_000).times(1_000_000).toNumber()).toBe(1_000_000_000_000_000);
  });
});
