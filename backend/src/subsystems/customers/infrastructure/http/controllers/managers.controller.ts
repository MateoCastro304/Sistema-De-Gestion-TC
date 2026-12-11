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
  UseFilters,
} from '@nestjs/common';
import { CurrentUser, RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import type { AuthenticatedUser } from '../../../../../shared/domain/authenticated-user';
import { CreateManager } from '../../../core/application/use-cases/create-manager.use-case';
import { GetManagerById } from '../../../core/application/use-cases/get-manager-by-id.use-case';
import { ListManagers } from '../../../core/application/use-cases/list-managers.use-case';
import { UpdateManager } from '../../../core/application/use-cases/update-manager.use-case';
import { DeactivateManager } from '../../../core/application/use-cases/deactivate-manager.use-case';
import { CreateManagerDto } from '../dto/create-manager.dto';
import { UpdateManagerDto } from '../dto/update-manager.dto';
import { ListManagersQueryDto } from '../dto/list-managers-query.dto';
import { DeactivationRequestDto } from '../dto/deactivation-request.dto';
import { CustomersDomainErrorFilter } from '../filters/customers-domain-error.filter';
import { ManagerMapper } from '../mappers/manager.mapper';

const factoryIdPipe = new ParseIntegerPathPipe('factoryId', 'El identificador de la fábrica no es válido.');
const managerIdPipe = new ParseIntegerPathPipe('managerId', 'El identificador del encargado no es válido.');

@Controller()
@UseFilters(CustomersDomainErrorFilter)
export class ManagersController {
  constructor(
    private readonly createManager: CreateManager,
    private readonly getManagerById: GetManagerById,
    private readonly listManagers: ListManagers,
    private readonly updateManager: UpdateManager,
    private readonly deactivateManager: DeactivateManager,
  ) {}

  @Get('managers')
  @RequirePermissions('customer:read')
  async list(@Query() query: ListManagersQueryDto) {
    const { items, total } = await this.listManagers.execute(query);
    return {
      items: items.map((item) => ManagerMapper.toResponseWithFactory(item)),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  @Get('factories/:factoryId/managers/:managerId')
  @RequirePermissions('customer:manage')
  async findOne(
    @Param('factoryId', factoryIdPipe) factoryId: number,
    @Param('managerId', managerIdPipe) managerId: number,
  ) {
    return ManagerMapper.toResponse(await this.getManagerById.execute(factoryId, managerId));
  }

  @Post('factories/:factoryId/managers')
  @RequirePermissions('customer:manage')
  @HttpCode(HttpStatus.CREATED)
  async create(@Param('factoryId', factoryIdPipe) factoryId: number, @Body() body: CreateManagerDto) {
    return ManagerMapper.toResponse(await this.createManager.execute(factoryId, body));
  }

  @Patch('factories/:factoryId/managers/:managerId')
  @RequirePermissions('customer:manage')
  async update(
    @Param('factoryId', factoryIdPipe) factoryId: number,
    @Param('managerId', managerIdPipe) managerId: number,
    @Body() body: UpdateManagerDto,
  ) {
    return ManagerMapper.toResponse(await this.updateManager.execute(factoryId, managerId, body));
  }

  @Delete('factories/:factoryId/managers/:managerId')
  @RequirePermissions('customer:manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivate(
    @Param('factoryId', factoryIdPipe) factoryId: number,
    @Param('managerId', managerIdPipe) managerId: number,
    @Body() body: DeactivationRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.deactivateManager.execute(factoryId, managerId, { reason: body.reason, userId: user.userId });
  }
}
