import { Controller, Get, Param, Query, UseFilters } from '@nestjs/common';
import { RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import { GetPartQuotationHistory } from '../../../core/application/use-cases/quote-item/get-part-quotation-history.use-case';
import { SearchFactoryParts } from '../../../core/application/use-cases/quote-item/search-factory-parts.use-case';
import { ByDrawingCriteria, WithoutDrawingCriteria } from '../../../core/domain/part-search-criteria';
import { GetPartQuotationHistoryRequestDto } from '../dto/get-part-quotation-history.request.dto';
import { SearchFactoryPartsRequestDto } from '../dto/search-factory-parts.request.dto';
import { QuotingDomainErrorFilter } from '../filters/quoting-domain-error.filter';
import { FactoryPartsResponse } from '../mappers/factory-parts.response';
import { PartQuotationHistoryResponse } from '../mappers/part-quotation-history.response';

const FACTORY_ID = () => new ParseIntegerPathPipe('factoryId', 'El identificador de la fábrica no es válido.');

/**
 * Búsqueda de las piezas de una fábrica para el paso "Pieza" de la carga del ítem y el historial de cotizaciones de una
 * pieza (contrato §3.13). Rol: EC.
 */
@Controller('factories/:factoryId/parts')
@RequirePermissions('quote:manage')
@UseFilters(QuotingDomainErrorFilter)
export class FactoryPartsController {
  constructor(
    private readonly searchFactoryParts: SearchFactoryParts,
    private readonly getPartQuotationHistory: GetPartQuotationHistory,
  ) {}

  @Get()
  async byDrawing(@Param('factoryId', FACTORY_ID()) factoryId: number, @Query() query: SearchFactoryPartsRequestDto) {
    const result = await this.searchFactoryParts.execute({
      factoryId,
      criteria: new ByDrawingCriteria(query.drawingNumber, query.revision),
    });
    return FactoryPartsResponse.byDrawing(result);
  }

  @Get('history')
  async history(
    @Param('factoryId', FACTORY_ID()) factoryId: number,
    @Query() query: GetPartQuotationHistoryRequestDto,
  ) {
    const groups = await this.getPartQuotationHistory.execute({ factoryId, drawing: query.drawing });
    return PartQuotationHistoryResponse.of(groups);
  }

  @Get('without-drawing')
  async withoutDrawing(@Param('factoryId', FACTORY_ID()) factoryId: number) {
    const result = await this.searchFactoryParts.execute({ factoryId, criteria: new WithoutDrawingCriteria() });
    return FactoryPartsResponse.withoutDrawing(result);
  }
}
