/**
 * Importe con dos decimales (D-71). Guarda centavos enteros y redondea cada resultado a dos decimales, mitad hacia
 * arriba, sin pasar por números de punto flotante. Los importes de esta clase no son negativos.
 */
export class Money {
  private constructor(private readonly cents: bigint) {}

  static of(amount: number): Money {
    return new Money(BigInt(Math.round(amount * 100)));
  }

  static zero(): Money {
    return new Money(0n);
  }

  plus(other: Money): Money {
    return new Money(this.cents + other.cents);
  }

  minus(other: Money): Money {
    return new Money(this.cents - other.cents);
  }

  /** Multiplica por una cantidad (hasta dos decimales) y redondea: `r2(importe × factor)`. */
  times(factor: number): Money {
    return new Money((this.cents * BigInt(Math.round(factor * 100)) + 50n) / 100n);
  }

  /** Aplica un descuento porcentual (hasta dos decimales): `r2(importe × (1 − porcentaje / 100))`. */
  withDiscount(percentage: number | null): Money {
    if (percentage === null) return this;
    return new Money((this.cents * BigInt(10000 - Math.round(percentage * 100)) + 5000n) / 10000n);
  }

  /** Aplica un porcentaje: `r2(importe × porcentaje / 100)`. */
  percentage(percentage: number): Money {
    return new Money((this.cents * BigInt(Math.round(percentage * 100)) + 5000n) / 10000n);
  }

  /** Divide por un entero positivo y redondea: `r2(importe / n)`. */
  dividedBy(n: number): Money {
    const divisor = BigInt(n);
    return new Money((2n * this.cents + divisor) / (2n * divisor));
  }

  toNumber(): number {
    return Number(this.cents) / 100;
  }
}
