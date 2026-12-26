import { PurchaseOrderDocumentResponse } from '../purchase-order-document.response';
import {
  ComponentDetail,
  ItemDetail,
  NodeDetail,
  PurchaseOrderDetail,
  QuotationDetail,
  StatusChangeDetail,
} from '../../../core/application/use-cases/quote/get-quotation-detail.use-case';

/**
 * De la cotización completa al recurso que define el contrato (§3.12 y §3.13). Con `includeCosts` es la versión del
 * `EC`; sin él, la del `ERP`, que ve el árbol de componentes pero no las partidas ni los costos (D-65).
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
    return {
      id: item.id,
      position: item.position,
      type: item.type,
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
      ...(includeCosts ? QuotationResponse.costs(item) : {}),
      components: item.components.map((component) => QuotationResponse.component(component, includeCosts)),
    };
  }

  /** Un componente no tiene cantidad, plazo, descuento ni precios. */
  private static component(component: ComponentDetail, includeCosts: boolean): object {
    return {
      id: component.id,
      position: component.position,
      type: component.type,
      part: component.part,
      description: component.description,
      quantityPerAssembly: component.quantityPerAssembly,
      effectiveQuantity: component.effectiveQuantity,
      documents: component.documents,
      ...(includeCosts ? QuotationResponse.costs(component) : {}),
      components: component.components.map((child) => QuotationResponse.component(child, includeCosts)),
    };
  }

  /** Las partidas y los costos de un ítem o de un componente: el `ERP` no los recibe (D-65). */
  private static costs(node: NodeDetail) {
    const supplier = (ref: { id: number; legalName: string; active: boolean }) => ({
      id: ref.id,
      legalName: ref.legalName,
      active: ref.active,
    });
    return {
      material: node.material && {
        materialId: node.material.data.materialId,
        name: node.material.ref.name,
        quality: node.material.ref.quality,
        active: node.material.ref.active,
        presentation: node.material.data.presentation,
        unit: node.material.data.unit,
        supplier: supplier(node.material.supplier),
        quantity: node.material.data.quantity,
        unitPrice: node.material.data.unitPrice,
        cost: node.material.cost,
      },
      ownProcesses: node.ownProcesses.map((process) => ({
        id: process.id,
        processTypeId: process.processTypeId,
        processTypeName: process.processType.name,
        description: process.description,
        hoursPerUnit: process.hoursPerUnit,
        hourlyRate: process.hourlyRate,
        costPerUnit: process.costPerUnit,
      })),
      outsourcedProcesses: node.outsourcedProcesses.map((process) => ({
        id: process.id,
        name: process.name,
        description: process.description,
        supplier: supplier(process.supplier),
        totalCost: process.totalCost,
      })),
      painting: node.painting
        ? {
            paintType: node.painting.paintType,
            supplier: supplier(node.painting.supplier),
            liters: node.painting.liters,
            pricePerLiter: node.painting.pricePerLiter,
            supplyCost: node.painting.supplyCost,
            hoursPerUnit: node.painting.hoursPerUnit,
            hourlyRate: node.painting.hourlyRate,
            laborCostPerUnit: node.painting.laborCostPerUnit,
          }
        : null,
      spareParts: node.spareParts.map((part) => ({
        id: part.id,
        description: part.description,
        supplier: supplier(part.supplier),
        quantityPerUnit: part.quantityPerUnit,
        unitPrice: part.unitPrice,
        costPerUnit: part.costPerUnit,
      })),
      costs: node.costs,
    };
  }
}
