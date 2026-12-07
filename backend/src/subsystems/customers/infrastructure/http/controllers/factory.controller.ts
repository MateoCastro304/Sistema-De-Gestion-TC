import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseFilters,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser, RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import type { AuthenticatedUser } from '../../../../../shared/domain/authenticated-user';
import { CreateFactory } from '../../../core/application/use-cases/create-factory.use-case';
import { GetFactoryById } from '../../../core/application/use-cases/get-factory-by-id.use-case';
import { ListFactories } from '../../../core/application/use-cases/list-factories.use-case';
import { UpdateFactory } from '../../../core/application/use-cases/update-factory.use-case';
import { DeactivateFactory } from '../../../core/application/use-cases/deactivate-factory.use-case';
import { CreateFactoryDto } from '../dto/create-factory.dto';
import { UpdateFactoryDto } from '../dto/update-factory.dto';
import { ListFactoriesQueryDto } from '../dto/list-factories-query.dto';
import { DeactivationRequestDto } from '../dto/deactivation-request.dto';
import { CustomersDomainErrorFilter } from '../filters/customers-domain-error.filter';
import { FactoryMapper } from '../mappers/factory.mapper';

const factoryIdPipe = new ParseIntegerPathPipe('factoryId', 'El identificador de la fábrica no es válido.');

@Controller('factories')
@UseFilters(CustomersDomainErrorFilter)
export class FactoryController {
  constructor(
    private readonly createFactory: CreateFactory,
    private readonly getFactoryById: GetFactoryById,
    private readonly listFactories: ListFactories,
    private readonly updateFactory: UpdateFactory,
    private readonly deactivateFactory: DeactivateFactory,
  ) {}

  /** `201` si se creó una fábrica; `200` si el CUIT era de una dada de baja y se la reactivó. */
  @Post()
  @RequirePermissions('factory:manage')
  async create(@Body() body: CreateFactoryDto, @Res({ passthrough: true }) response: Response) {
    const { reactivated, ...result } = await this.createFactory.execute(body);
    response.status(reactivated ? HttpStatus.OK : HttpStatus.CREATED);
    return FactoryMapper.toResponse(result);
  }

  @Get()
  @RequirePermissions('factory:read')
  async list(@Query() query: ListFactoriesQueryDto) {
    const { items, total } = await this.listFactories.execute(query);
    return { items: items.map((item) => FactoryMapper.toResponse(item)), total, page: query.page, limit: query.limit };
  }

  @Get(':factoryId')
  @RequirePermissions('factory:read')
  async findOne(@Param('factoryId', factoryIdPipe) factoryId: number) {
    return FactoryMapper.toResponse(await this.getFactoryById.execute(factoryId));
  }

  @Patch(':factoryId')
  @RequirePermissions('factory:manage')
  async update(@Param('factoryId', factoryIdPipe) factoryId: number, @Body() body: UpdateFactoryDto) {
    return FactoryMapper.toResponse(await this.updateFactory.execute(factoryId, body));
  }

  @Delete(':factoryId')
  @RequirePermissions('factory:manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivate(
    @Param('factoryId', factoryIdPipe) factoryId: number,
    @Body() body: DeactivationRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.deactivateFactory.execute(factoryId, { reason: body.reason, userId: user.userId });
  }
}
