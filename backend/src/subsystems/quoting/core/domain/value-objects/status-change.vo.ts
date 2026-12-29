/**
 * Un cambio de estado para el historial (RN49): de qué estado a cuál, en qué instante y quién lo hizo. Sin usuario
 * (`changedByUserId` `null`) lo hizo el sistema, como el vencimiento de una oferta o el cierre automático de una
 * solicitud (actor `SYSTEM` en la API).
 */
export class StatusChange<S extends string> {
  private constructor(
    private readonly from: S,
    private readonly to: S,
    private readonly at: Date,
    private readonly changedByUserId: number | null,
    private readonly reason: string | null = null,
  ) {}

  /** Un cambio que hizo un proceso automático, sin usuario. */
  static bySystem<S extends string>(from: S, to: S, at: Date): StatusChange<S> {
    return new StatusChange(from, to, new Date(at.getTime()), null);
  }

  /** Un cambio que hizo un usuario, con su motivo si la transición lo pide (la desestimación). */
  static byUser<S extends string>(
    from: S,
    to: S,
    at: Date,
    userId: number,
    reason: string | null = null,
  ): StatusChange<S> {
    return new StatusChange(from, to, new Date(at.getTime()), userId, reason);
  }

  getFrom(): S {
    return this.from;
  }

  getTo(): S {
    return this.to;
  }

  getAt(): Date {
    return new Date(this.at.getTime());
  }

  /** `null`: lo hizo el sistema. */
  getChangedByUserId(): number | null {
    return this.changedByUserId;
  }

  getReason(): string | null {
    return this.reason;
  }

  isBySystem(): boolean {
    return this.changedByUserId === null;
  }

  equals(other: StatusChange<S>): boolean {
    return (
      this.from === other.from &&
      this.to === other.to &&
      this.at.getTime() === other.at.getTime() &&
      this.changedByUserId === other.changedByUserId &&
      this.reason === other.reason
    );
  }
}
