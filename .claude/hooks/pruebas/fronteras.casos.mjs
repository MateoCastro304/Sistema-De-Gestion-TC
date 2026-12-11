// Casos de prueba de las reglas de fronteras: [nombre, archivo, contenido, chequeos esperados].

const S = 'backend/src/subsystems';

export const casosReglas = [
  // F1 — entre subsistemas
  ['F1 core importa el core de otro', `${S}/quoting/core/application/use-cases/x.use-case.ts`, "import { Material } from '../../../../technical-catalog/core/domain/entities/material.entity';", ['F1']],
  ['F1 http importa el repositorio de otro', `${S}/quoting/infrastructure/http/x.controller.ts`, "import { X } from '../../../identity/infrastructure/persistence/prisma/prisma-user.repository';", ['F1']],
  ['F1 permite ACL → caso de uso', `${S}/quoting/infrastructure/acl/material-catalog.adapter.ts`, "import { GetMaterial } from '../../../technical-catalog/core/application/use-cases/get-material.use-case';", []],
  ['F1 ACL → entidad de otro: no', `${S}/quoting/infrastructure/acl/material-catalog.adapter.ts`, "import { Material } from '../../../technical-catalog/core/domain/entities/material.entity';", ['F1']],
  ['F1 permite módulo → módulo en infrastructure/', `${S}/quoting/infrastructure/quoting.module.ts`, "import { TechnicalCatalogModule } from '../../technical-catalog/infrastructure/technical-catalog.module';", []],
  ['F1 permite módulo → módulo en infrastructure/ (files)', `${S}/quoting/infrastructure/quoting.module.ts`, "import { FilesModule } from '../../files/infrastructure/files.module';", []],
  ['F1 módulo → caso de uso de otro: no', `${S}/quoting/infrastructure/quoting.module.ts`, "import { RegisterFileUpload } from '../../files/core/application/use-cases/register-file-upload.use-case';", ['F1']],
  ['F1 módulo → puerto de otro: no', `${S}/quoting/infrastructure/quoting.module.ts`, "import { FileRepository } from '../../files/core/domain/ports/file.repository';", ['F1']],
  ['F1 módulo → repositorio de otro: no', `${S}/quoting/infrastructure/quoting.module.ts`, "import { PrismaFileRepository } from '../../files/infrastructure/persistence/prisma/prisma-file.repository';", ['F1']],
  ['F1 módulo → adaptador de otro: no', `${S}/quoting/infrastructure/quoting.module.ts`, "import { S3FileStorageAdapter } from '../../files/infrastructure/external/s3-file-storage.adapter';", ['F1']],
  ['F1 módulo → algo que no es un módulo, aunque salga de un módulo: no', `${S}/quoting/infrastructure/quoting.module.ts`, "import { FilesModule, PrismaFileRepository } from '../../files/infrastructure/files.module';", ['F1']],
  ['F1 módulo → alias con nombre de módulo: no', `${S}/quoting/infrastructure/quoting.module.ts`, "import { PrismaFileRepository as FilesModule } from '../../files/infrastructure/files.module';", ['F1']],
  ['F1 módulo reexporta todo otro módulo: no', `${S}/quoting/infrastructure/quoting.module.ts`, "export * from '../../files/infrastructure/files.module';", ['F1']],
  ['F1 módulo → archivo .module en una subcarpeta de otro: no', `${S}/quoting/infrastructure/quoting.module.ts`, "import { XModule } from '../../files/infrastructure/persistence/x.module';", ['F1']],
  ['F1 módulo fuera de infrastructure/ → módulo: no', `${S}/quoting/quoting.module.ts`, "import { FilesModule } from '../files/infrastructure/files.module';", ['F1']],
  ['F1 módulo → módulo fuera de infrastructure/: no', `${S}/quoting/infrastructure/quoting.module.ts`, "import { FilesModule } from '../../files/files.module';", ['F1']],
  ['F1 ACL → módulo de otro: no', `${S}/quoting/infrastructure/acl/files-request-documents.adapter.ts`, "import { FilesModule } from '../../../files/infrastructure/files.module';", ['F1']],
  ['F1 caso de uso → módulo de otro: no', `${S}/quoting/core/application/use-cases/x.use-case.ts`, "import { FilesModule } from '../../../../files/infrastructure/files.module';", ['F1', 'F3']],
  ['F1 repositorio → repositorio de otro: no', `${S}/quoting/infrastructure/persistence/prisma/prisma-quote.repository.ts`, "import { PrismaFileRepository } from '../../../../files/infrastructure/persistence/prisma/prisma-file.repository';", ['F1']],
  ['F1 permite shared', `${S}/quoting/core/domain/entities/quote.entity.ts`, "import { DomainError } from '../../../../../shared/domain/errors/domain.error';", []],
  ['F1 permite el propio subsistema', `${S}/quoting/core/application/use-cases/x.use-case.ts`, "import { Quote } from '../../domain/entities/quote.entity';", []],

  // F2 — dominio puro
  ['F2 dominio importa NestJS', `${S}/quoting/core/domain/entities/quote.entity.ts`, "import { Injectable } from '@nestjs/common';", ['F2']],
  ['F2 dominio importa application', `${S}/quoting/core/domain/entities/quote.entity.ts`, "import { X } from '../../application/use-cases/x.use-case';", ['F2']],
  ['F2 dominio importa Prisma generado', `${S}/quoting/core/domain/entities/quote.entity.ts`, "import { Quote } from '../../../../../generated/prisma/client';", ['F2']],
  ['F2 dominio importa class-validator', 'backend/src/shared/domain/cuit.ts', "import { IsString } from 'class-validator';", ['F2']],
  ['F2 permite ClockPort', `${S}/quoting/core/domain/entities/quote.entity.ts`, "import { ClockPort } from '../../../../../shared/clock/clock.port';", []],

  // F3 — aplicación
  ['F3 excepción HTTP', `${S}/quoting/core/application/use-cases/x.use-case.ts`, "import { Injectable, NotFoundException } from '@nestjs/common';", ['F3']],
  ['F3 excepción HTTP multilínea', `${S}/quoting/core/application/use-cases/x.use-case.ts`, "import {\n  Injectable,\n  ConflictException,\n} from '@nestjs/common';", ['F3']],
  ['F3 permite Injectable', `${S}/quoting/core/application/use-cases/x.use-case.ts`, "import { Injectable } from '@nestjs/common';", []],
  ['F3 relativo a persistencia (hueco DA-07)', `${S}/quoting/core/application/use-cases/x.use-case.ts`, "import { PrismaQuoteRepository } from '../../../infrastructure/persistence/prisma/prisma-quote.repository';", ['F3']],

  // F4 — Prisma fuera de persistencia
  ['F4 controller importa Prisma', `${S}/quoting/infrastructure/http/controllers/x.controller.ts`, "import { Prisma } from '../../../../../generated/prisma/client';", ['F4']],
  ['F4 permite repositorio Prisma', `${S}/quoting/infrastructure/persistence/prisma/prisma-quote.repository.ts`, "import { Prisma } from '../../../../../generated/prisma/client';", []],
  ['F4 permite shared/infrastructure/prisma', 'backend/src/shared/infrastructure/prisma/prisma.service.ts', "import { PrismaClient } from '../../../generated/prisma/client';", []],

  // F5 — puertos opcionales
  ['F5 parámetro opcional', `${S}/quoting/core/application/use-cases/x.use-case.ts`, 'export class X {\n  constructor(\n    private readonly repo: QuoteRepository,\n    private readonly query?: MaterialQuery,\n  ) {}\n}', ['F5']],
  ['F5 @Optional()', `${S}/quoting/core/application/use-cases/x.use-case.ts`, 'export class X {\n  constructor(@Optional() private readonly q: MaterialQuery) {}\n}', ['F5']],
  ['F5 permite decorador con paréntesis', `${S}/quoting/core/application/use-cases/x.use-case.ts`, 'export class X {\n  constructor(@Inject(TOKEN) private readonly q: MaterialQuery) {}\n}', []],
  ['F5 permite ternario en el cuerpo', `${S}/quoting/core/application/use-cases/x.use-case.ts`, 'export class X {\n  constructor(private readonly r: R) {}\n  run(a?: number) { return a ? 1 : 2; }\n}', []],

  // F6 — reloj
  ['F6 new Date() en entidad', `${S}/quoting/core/domain/entities/quote.entity.ts`, 'const ahora = new Date();', ['F6']],
  ['F6 Date.now() en caso de uso', `${S}/quoting/core/application/use-cases/x.use-case.ts`, 'const t = Date.now();', ['F6']],
  ['F6 permite fecha derivada', `${S}/quoting/core/domain/entities/quote.entity.ts`, 'const fin = new Date(inicio.getTime() + 1000);', []],
  ['F6 permite en persistencia', `${S}/quoting/infrastructure/persistence/in-memory/in-memory-quote.repository.ts`, 'const ahora = new Date();', []],
  ['F6 ignora comentarios', `${S}/quoting/core/domain/entities/quote.entity.ts`, '// antes usaba new Date()\n/* y Date.now() */\nconst x = 1;', []],
  ['F6 ignora strings', `${S}/quoting/core/domain/entities/quote.entity.ts`, "const ayuda = 'no uses new Date()';", []],

  // Alcance
  ['ignora specs', `${S}/quoting/core/domain/entities/quote.entity.spec.ts`, "import { Injectable } from '@nestjs/common';\nconst a = new Date();", []],
  ['ignora test-support', `${S}/quoting/core/application/use-cases/test-support/fakes.ts`, 'const a = new Date();', []],
  ['ignora fuera de backend/src', 'backend/test/modules/x.int.spec.ts', 'const a = new Date();', []],
];

/** Casos del hook (PostToolUse): [nombre, evento, espera, escenario]. Los escenarios los arma correr.mjs. */
export const casosHook = [
  ['hook bloquea una violación nueva', { tool_name: 'Edit', tool_input: { file_path: `${S}/quoting/core/application/use-cases/x.use-case.ts` } }, 'bloquea', 'fronteras'],
  ['hook permite un desvío de la línea base', { tool_name: 'Edit', tool_input: { file_path: `${S}/customers/core/application/use-cases/old.use-case.ts` } }, 'permite', 'fronteras'],
  ['hook permite un archivo limpio', { tool_name: 'Write', tool_input: { file_path: `${S}/quoting/core/domain/entities/quote.entity.ts` } }, 'permite', 'fronteras'],
  ['hook ignora lo que no es backend', { tool_name: 'Write', tool_input: { file_path: 'docs/README.md' } }, 'permite', 'fronteras'],
];
