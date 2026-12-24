import { PurchaseOrderDocumentResponse } from '../purchase-order-document.response';
import {
  ItemDetail,
  PurchaseOrderDetail,
  QuotationDetail,
  StatusChangeDetail,
} from '../../../core/application/use-cases/get-quotation-detail.use-case';

/**
 * De la cotización completa al recurso que define el contrato (§3.12 y §3.13). Con `includeCosts` es la versión del
 * `EC`; sin él, la del `ERP`, que no ve el desglose de componentes ni los costos (D-65).
 */
export class QuotationResponse {
  static from(detail: QuotationDetail, includeCosts: boolean) {
    const { header } = detail;
    const conditions = header.commercialConditions;
    const hasConditions =
      conditions.paymentTerms !== null ||
      conditions.generalDiscount !== null ||
      conditions.downPaymentPercentage !== null;
    return {
      id: header.id,
      code: header.code,
      sequence: header.sequence,
      status: header.status,
      request: header.request,
      responsible: header.responsible,
      currency: header.currency,
      exchangeRate: header.exchangeRate,
      validityDays: header.validityDays,
      notes: header.notes,
      createdAt: header.createdAt,
      quotedAt: header.quotedAt,
      expiresAt: header.expiresAt,
      projectedExpiresAt: detail.projectedExpiresAt,
      items: detail.items.map((item) => QuotationResponse.item(item, includeCosts)),
      commercialConditions: hasConditions ? conditions : null,
      totals: detail.totals,
      purchaseOrder: detail.purchaseOrder ? QuotationResponse.purchaseOrder(detail.purchaseOrder) : null,
      history: detail.history.map((change) => QuotationResponse.statusChange(change)),
    };
  }

  private static purchaseOrder(order: PurchaseOrderDetail) {
    return {
      type: order.type,
      number: order.number,
      reference: order.reference,
      date: order.date,
      document: order.document ? PurchaseOrderDocumentResponse.from(order.document) : null,
      notes: order.notes,
      totalAmount: order.totalAmount,
      registeredAt: order.registeredAt.toISOString(),
      registeredBy: {
        id: order.registeredBy.id,
        firstName: order.registeredBy.firstName,
        lastName: order.registeredBy.lastName,
      },
    };
  }

  private static statusChange(change: StatusChangeDetail) {
    return {
      at: change.at.toISOString(),
      from: change.from,
      to: change.to,
      actor: change.actor,
      user: change.user,
      reason: change.reason,
    };
  }

  private static item(item: ItemDetail, includeCosts: boolean) {
    const supplier = (ref: { id: number; legalName: string }) => ({ id: ref.id, legalName: ref.legalName });
    const base = {
      id: item.id,
      position: item.position,
      type: 'SINGLE_PART',
      part: item.part,
      description: item.description,
      quantity: item.quantity,
      deliveryDays: item.deliveryDays,
      documents: item.documents,
      discount: item.discount,
      generalDiscountAmount: item.pricing.generalDiscountAmount,
      itemDiscountAmount: item.pricing.itemDiscountAmount,
      grossUnitPrice: item.pricing.grossUnitPrice,
      grossTotalPrice: item.pricing.grossTotalPrice,
      unitPrice: item.pricing.unitPrice,
      totalPrice: item.pricing.totalPrice,
      awarded: item.awarded,
      agreedUnitPrice: item.agreedUnitPrice,
      agreedTotalPrice: item.agreedTotalPrice,
      workOrder: item.workOrder,
      // Hoy solo hay piezas individuales; los conjuntos con componentes llegan con HU-14.2.
      components: [],
    };
    if (!includeCosts) {
      return base;
    }
    return {
      ...base,
      material: {
        materialId: item.material.data.materialId,
        name: item.material.ref.name,
        quality: item.material.ref.quality,
        presentation: item.material.data.presentation,
        unit: item.material.data.unit,
        supplier: supplier(item.material.supplier),
        quantity: item.material.data.quantity,
        unitPrice: item.material.data.unitPrice,
        cost: item.material.cost,
      },
      ownProcesses: item.ownProcesses.map((process) => ({
        id: process.id,
        processTypeId: process.processTypeId,
        processTypeName: process.processType.name,
        description: process.description,
        hoursPerUnit: process.hoursPerUnit,
        hourlyRate: process.hourlyRate,
        costPerUnit: process.costPerUnit,
      })),
      outsourcedProcesses: item.outsourcedProcesses.map((process) => ({
        id: process.id,
        name: process.name,
        description: process.description,
        supplier: supplier(process.supplier),
        totalCost: process.totalCost,
      })),
      painting: item.painting
        ? {
            paintType: item.painting.paintType,
            supplier: supplier(item.painting.supplier),
            liters: item.painting.liters,
            pricePerLiter: item.painting.pricePerLiter,
            supplyCost: item.painting.supplyCost,
            hoursPerUnit: item.painting.hoursPerUnit,
            hourlyRate: item.painting.hourlyRate,
            laborCostPerUnit: item.painting.laborCostPerUnit,
          }
        : null,
      spareParts: item.spareParts.map((part) => ({
        id: part.id,
        description: part.description,
        supplier: supplier(part.supplier),
        quantityPerUnit: part.quantityPerUnit,
        unitPrice: part.unitPrice,
        costPerUnit: part.costPerUnit,
      })),
      costs: {
        batchCost: item.pricing.batchCost,
        unitCost: item.pricing.unitCost,
        totalCost: item.pricing.totalCost,
      },
    };
  }
}
