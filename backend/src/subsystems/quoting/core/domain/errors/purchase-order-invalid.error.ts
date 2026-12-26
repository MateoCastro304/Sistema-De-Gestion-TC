import { QuotingValidationError } from './quoting-validation.error';

export type ValidationIssue = { field: string; message: string };

/**
 * Los datos de la orden de compra no cumplen sus reglas. Informa todos los datos inválidos juntos, en el orden del
 * formulario (escenario 14): `field` y el mensaje son los del primero, y `issues` trae todos para `details`.
 */
export class PurchaseOrderInvalid extends QuotingValidationError {
  constructor(readonly issues: ValidationIssue[]) {
    super(issues[0].field, issues[0].message);
  }
}
