import { IsString, Matches, MaxLength } from 'class-validator';

const MISSING_MESSAGE = 'Ingresá el número de plano o el código interno.';

/** Algo más que espacios, guiones y marcas de acento: lo que se descarta al comparar un número de plano (RN06). */
const HAS_CONTENT = /[^\s\-\u2010-\u2015\u0300-\u036f]/;

/** Parámetros de consulta de `GET /factories/{factoryId}/parts/history` (contrato §3.13). */
export class GetPartQuotationHistoryRequestDto {
  // Los decoradores se evalúan de abajo hacia arriba y se informa el primero que falla.
  @MaxLength(60, { message: 'El número de plano o código interno tiene como máximo 60 caracteres.' })
  @Matches(HAS_CONTENT, { message: MISSING_MESSAGE })
  @IsString({ message: MISSING_MESSAGE })
  drawing!: string;
}
