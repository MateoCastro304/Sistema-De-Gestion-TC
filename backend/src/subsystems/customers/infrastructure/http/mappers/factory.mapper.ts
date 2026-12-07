import { FactoryWithManagerCount } from '../../../core/application/use-cases/factory-with-manager-count';

export type FactoryResponse = {
  id: string;
  legalName: string;
  code: string;
  cuit: string | null;
  categoryId: string;
  address: string | null;
  paymentTerms: string | null;
  active: boolean;
  activeManagerCount: number;
};

export class FactoryMapper {
  static toResponse({ factory, activeManagerCount }: FactoryWithManagerCount): FactoryResponse {
    return {
      id: String(factory.getId()),
      legalName: factory.getName(),
      code: factory.getCode(),
      cuit: factory.getCuit(),
      categoryId: String(factory.getCategoryId()),
      address: factory.getAddress(),
      paymentTerms: factory.getPaymentTerms(),
      active: factory.isActive(),
      activeManagerCount,
    };
  }
}
