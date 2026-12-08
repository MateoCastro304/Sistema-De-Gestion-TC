import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClockPort } from '../../../shared/clock/clock.port';
import { SystemClock } from '../../../shared/clock/system-clock';

import { CategoriesController } from './http/controllers/categories.controller';
import { ManagersController } from './http/controllers/managers.controller';
import { FactoryController } from './http/controllers/factory.controller';

import { CategoriesRepository } from '../core/domain/ports/categories.repository';
import { ManagerRepository } from '../core/domain/ports/manager.repository';
import { FactoryRepository } from '../core/domain/ports/factory.repository';
import { FactoryActiveQuotationsPort } from '../core/domain/ports/factory-active-quotations.port';
import { FactoryQuery } from '../core/domain/ports/factory-query.port';

import { CategoriesPrismaRepository } from './persistence/prisma/categories-prisma.repository';
import { PrismaManagerRepository } from './persistence/prisma/prisma-manager.repository';
import { PrismaFactoryRepository } from './persistence/prisma/prisma-factory.repository';
import { FactoryActiveQuotationsAdapter } from './acl/factory-active-quotations.adapter';
import { FactoryQueryAdapter } from './adapters/factory-query.adapter';

import { ActivateCategory } from '../core/application/use-cases/activate-category.use-case';
import { CreateCategory } from '../core/application/use-cases/create-category.use-case';
import { GetCategoryById } from '../core/application/use-cases/get-category-by-id.use-case';
import { ListCategories } from '../core/application/use-cases/list-categories.use-case';
import { UpdateCategory } from '../core/application/use-cases/update-category.use-case';
import { DeactivateCategory } from '../core/application/use-cases/deactivate-category.use-case';

import { CreateManager } from '../core/application/use-cases/create-manager.use-case';
import { GetManagerById } from '../core/application/use-cases/get-manager-by-id.use-case';
import { ListManagers } from '../core/application/use-cases/list-managers.use-case';
import { UpdateManager } from '../core/application/use-cases/update-manager.use-case';
import { DeactivateManager } from '../core/application/use-cases/deactivate-manager.use-case';

import { CreateFactory } from '../core/application/use-cases/create-factory.use-case';
import { GetFactoryById } from '../core/application/use-cases/get-factory-by-id.use-case';
import { ListFactories } from '../core/application/use-cases/list-factories.use-case';
import { UpdateFactory } from '../core/application/use-cases/update-factory.use-case';
import { DeactivateFactory } from '../core/application/use-cases/deactivate-factory.use-case';
import { FindRequester } from '../core/application/use-cases/find-requester.use-case';
import { FindMatchingManagers } from '../core/application/use-cases/find-matching-managers.use-case';

/**
 * Rubro (Category), Encargado (Manager) y Fábrica (Factory) son un único
 * subsystem: comparten reglas de negocio (la baja de una fábrica da de baja a
 * sus encargados; un rubro no se da de baja con fábricas activas).
 */
@Module({
  controllers: [CategoriesController, ManagersController, FactoryController],
  providers: [
    ActivateCategory,
    CreateCategory,
    GetCategoryById,
    ListCategories,
    UpdateCategory,
    DeactivateCategory,
    CreateManager,
    GetManagerById,
    ListManagers,
    UpdateManager,
    DeactivateManager,
    CreateFactory,
    GetFactoryById,
    ListFactories,
    UpdateFactory,
    DeactivateFactory,
    FindRequester,
    FindMatchingManagers,
    { provide: CategoriesRepository, useClass: CategoriesPrismaRepository },
    { provide: ManagerRepository, useClass: PrismaManagerRepository },
    { provide: FactoryRepository, useClass: PrismaFactoryRepository },
    { provide: FactoryActiveQuotationsPort, useClass: FactoryActiveQuotationsAdapter },
    { provide: FactoryQuery, useClass: FactoryQueryAdapter },
    {
      provide: ClockPort,
      useFactory: (config: ConfigService) => new SystemClock(config.get<string>('APP_TIMEZONE') || undefined),
      inject: [ConfigService],
    },
  ],
  exports: [FindRequester, FindMatchingManagers],
})
export class CustomersModule {}
