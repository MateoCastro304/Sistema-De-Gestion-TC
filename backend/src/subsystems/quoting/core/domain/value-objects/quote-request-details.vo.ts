import type { ErrorDetail } from '../../../../../shared/domain/errors/error-detail';
import { InvalidQuoteRequestData } from '../errors/invalid-quote-request-data.error';

export type QuoteRequestDetailsInput = {
  requestDate: string;
  customerReference?: string | null;
  description: string;
};

type QuoteRequestDetailsValues = {
  requestDate: string;
  customerReference: string | null;
  description: string;
};

/**
 * Datos generales de una solicitud, ya validados y normalizados. Se crean antes
 * de mirar el cliente y el encargado de cotización: los errores de datos se
 * informan antes que las reglas de negocio.
 */
export class QuoteRequestDetails {
  // Anchos de las columnas de `quote_request`.
  private static readonly MAX_CUSTOMER_REFERENCE_LENGTH = 60;
  private static readonly MAX_DESCRIPTION_LENGTH = 1000;

  private constructor(private readonly values: QuoteRequestDetailsValues) {}

  /** `today` es la fecha del día en la zona del negocio (`AAAA-MM-DD`). */
  static create(input: QuoteRequestDetailsInput, today: string): QuoteRequestDetails {
    const customerReference = input.customerReference?.trim() || null;
    const description = input.description.trim();
    const details: ErrorDetail[] = [];

    if (!QuoteRequestDetails.isCalendarDate(input.requestDate)) {
      details.push({ field: 'requestDate', message: 'Valor inválido' });
    } else if (input.requestDate > today) {
      details.push({ field: 'requestDate', message: 'La fecha de solicitud no puede ser futura' });
    }
    if (customerReference !== null && customerReference.length > QuoteRequestDetails.MAX_CUSTOMER_REFERENCE_LENGTH) {
      details.push({ field: 'customerReference', message: 'Valor inválido' });
    }
    if (!description) {
      details.push({ field: 'description', message: 'Describí el trabajo solicitado' });
    } else if (description.length > QuoteRequestDetails.MAX_DESCRIPTION_LENGTH) {
      details.push({ field: 'description', message: 'Valor inválido' });
    }

    if (details.length > 0) {
      throw new InvalidQuoteRequestData(details);
    }
    return new QuoteRequestDetails({ requestDate: input.requestDate, customerReference, description });
  }

  /** Rehidrata datos ya guardados, sin volver a validarlos. */
  static reconstruct(values: QuoteRequestDetailsValues): QuoteRequestDetails {
    return new QuoteRequestDetails({ ...values });
  }

  getRequestDate(): string {
    return this.values.requestDate;
  }

  getCustomerReference(): string | null {
    return this.values.customerReference;
  }

  getDescription(): string {
    return this.values.description;
  }

  equals(other: QuoteRequestDetails): boolean {
    return (
      this.values.requestDate === other.values.requestDate &&
      this.values.customerReference === other.values.customerReference &&
      this.values.description === other.values.description
    );
  }

  /** `AAAA-MM-DD` de un día que existe (rechaza, por ejemplo, el 30 de febrero). */
  private static isCalendarDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
  }
}
