import { QuotingValidationError } from '../errors/quoting-validation.error';

export const REPORT_COMPONENTS = ['NONE', 'DESCRIPTION', 'WITH_PRICE'] as const;
export const REPORT_DISCOUNTS = ['ITEMIZED', 'INCLUDED'] as const;

export type ReportComponents = (typeof REPORT_COMPONENTS)[number];
export type ReportDiscounts = (typeof REPORT_DISCOUNTS)[number];

/** El nivel de detalle que se elige en cada informe; no se guarda como preferencia (CU-20). */
export class ReportOptions {
  private constructor(
    readonly components: ReportComponents,
    readonly discounts: ReportDiscounts,
  ) {}

  static create(input: { components?: ReportComponents; discounts?: ReportDiscounts }): ReportOptions {
    const components = input.components ?? 'NONE';
    if (!input.discounts) {
      throw new QuotingValidationError('discounts', 'Elegí cómo mostrar los descuentos');
    }
    if (components === 'WITH_PRICE' && input.discounts === 'INCLUDED') {
      throw new QuotingValidationError(
        'discounts',
        'Con componentes con precio, los descuentos tienen que ir discriminados',
      );
    }
    return new ReportOptions(components, input.discounts);
  }
}
