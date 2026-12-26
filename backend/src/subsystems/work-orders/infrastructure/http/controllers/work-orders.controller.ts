import { Controller, Get, Param, Query } from '@nestjs/common';
import { RequirePermissions } from '../../../../../shared/http/auth/auth.decorators';
import { ParseIntegerPathPipe } from '../../../../../shared/http/parse-integer-path.pipe';
import { GetWorkOrderDetail } from '../../../core/application/use-cases/get-work-order-detail.use-case';
import { ListWorkOrders } from '../../../core/application/use-cases/list-work-orders.use-case';
import { ListWorkOrdersRequestDto } from '../dto/list-work-orders.request.dto';
import { WorkOrderResponse } from '../mappers/work-order.response';

const WORK_ORDER_ID = () =>
  new ParseIntegerPathPipe('workOrderId', 'El identificador de la orden de trabajo no es válido.');

/** Órdenes de trabajo (contrato §3.17). Solo lectura: la consulta es del JT y del ERP (`work-order:read`). */
@Controller('work-orders')
export class WorkOrdersController {
  constructor(
    private readonly listWorkOrders: ListWorkOrders,
    private readonly getWorkOrderDetail: GetWorkOrderDetail,
  ) {}

  @Get()
  @RequirePermissions('work-order:read')
  async list(@Query() query: ListWorkOrdersRequestDto) {
    return WorkOrderResponse.list(await this.listWorkOrders.execute(query));
  }

  @Get(':workOrderId')
  @RequirePermissions('work-order:read')
  async get(@Param('workOrderId', WORK_ORDER_ID()) workOrderId: number) {
    return WorkOrderResponse.detail(await this.getWorkOrderDetail.execute(workOrderId));
  }
}
