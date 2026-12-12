
## Turno cerrado 03/11/2026 15:13:25

### Cambios respecto de HEAD

```
M	backend/src/subsystems/technical-catalog/core/application/use-cases/modify-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/query-process-types.use-cases.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.spec.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.modify.spec.ts
D	backend/src/subsystems/technical-catalog/core/domain/errors/change-author-unknown.error.ts
M	backend/src/subsystems/technical-catalog/core/domain/ports/process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/controllers/process-types.controller.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/filters/technical-catalog-domain-error.filter.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/process-type-list.response.spec.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/in-memory/in-memory-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/prisma-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/process-type-prisma.mapper.ts
M	backend/test/modules/technical-catalog/process-type/process-types.int.spec.ts
M	docs/arquitectura/backend.md
M	docs/dominio/historias-de-usuario/hu-10-modificar-tipo-de-proceso.md
M	infrastructure/docker/docker-compose.yaml
```

### Verificado automáticamente

- Compilación (`tsc --noEmit`): **FALLÓ**

```
src/app.setup.ts(2,26): error TS2307: Cannot find module 'cookie-parser' or its corresponding type declarations.
src/app.setup.ts(3,20): error TS2307: Cannot find module 'helmet' or its corresponding type declarations.
src/subsystems/identity/infrastructure/bootstrap/dev-users.seed.ts(92,29): error TS2322: Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(39,47): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(55,34): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(70,32): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(80,24): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(88,38): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(10,23): error TS2353: Object literal may only specify known properties, and 'role' does not exist in type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(13,42): error TS2344: Type '{ include: { employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }; }' does not satisfy the constraint 'boolean | UserDefaultArgs<DefaultArgs> | null | undefined'.
  Type '{ include: { employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }; }' is not assignable to type 'UserDefaultArgs<DefaultArgs>'.
    The types of 'include.roles' are incompatible between these types.
      Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'boolean | User$rolesArgs<DefaultArgs> | undefined'.
        Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'User$rolesArgs<DefaultArgs>'.
          Types of property 'include' are incompatible.
            Type '{ role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }' has no properties in common with type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(30,7): error TS2322: Type '{ employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }' is not assignable to type 'UserInclude<DefaultArgs>'.
  Types of property 'roles' are incompatible.
    Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'boolean | User$rolesArgs<DefaultArgs> | undefined'.
      Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'User$rolesArgs<DefaultArgs>'.
        Types of property 'include' are incompatible.
          Type '{ role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }' has no properties in common with type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(32,52): error TS2345: Argument of type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is not assignable to parameter of type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; } & { ...'.
  Type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is missing the following properties from type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; }': employee, roles
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(38,7): error TS2322: Type '{ employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }' is not assignable to type 'UserInclude<DefaultArgs>'.
  Types of property 'roles' are incompatible.
    Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'boolean | User$rolesArgs<DefaultArgs> | undefined'.
      Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'User$rolesArgs<DefaultArgs>'.
        Types of property 'include' are incompatible.
          Type '{ role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }' has no properties in common with type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(40,52): error TS2345: Argument of type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is not assignable to parameter of type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; } & { ...'.
  Type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is missing the following properties from type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; }': employee, roles
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(45,56): error TS2339: Property 'sortOrder' does not exist on type 'never'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(45,75): error TS2339: Property 'sortOrder' does not exist on type 'never'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(45,104): error TS2339: Property 'code' does not exist on type 'never'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(47,50): error TS2339: Property 'permissions' does not exist on type 'never'.
test/modules/identity/authorization.int.spec.ts(174,36): error TS2339: Property 'role' does not exist on type 'PrismaService'.
test/modules/identity/authorization.int.spec.ts(175,72): error TS2561: Object literal may only specify known properties, but 'roleId' does not exist in type 'Without<UserRoleCreateInput, UserRoleUncheckedCreateInput> & UserRoleUncheckedCreateInput & object'. Did you mean to write 'role'?
test/modules/identity/dev-users-seed.int.spec.ts(35,84): error TS2353: Object literal may only specify known properties, and 'role' does not exist in type 'UserRoleInclude<DefaultArgs>'.
test/modules/identity/dev-users-seed.int.spec.ts(37,31): error TS2339: Property 'roles' does not exist on type '{ id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; }'.
test/modules/identity/identity-persistence.int.spec.ts(86,18): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/login.int.spec.ts(42,18): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/login.int.spec.ts(125,32): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/modules/identity/login.int.spec.ts(129,32): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/modules/identity/login.int.spec.ts(201,32): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/modules/identity/logout.int.spec.ts(41,29): error TS2322: Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/refresh.int.spec.ts(41,18): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/refresh.int.spec.ts(112,68): error TS2561: Object literal may only specify known properties, but 'roleId' does not exist in type 'Without<UserRoleCreateInput, UserRoleUncheckedCreateInput> & UserRoleUncheckedCreateInput & object'. Did you mean to write 'role'?
test/modules/identity/refresh.int.spec.ts(132,31): error TS2339: Property 'role' does not exist on type 'PrismaService'.
test/shared/factories/identity-cleanup.ts(11,16): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/shared/harness/auth.ts(54,16): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
```

### NO verificado — revisar a mano

- **Contrato de API**: la forma de la respuesta y el status HTTP no se verificaron contra `API_CONTRACT_V3.md`. Eso lo cubren los tests de integración: `npm run test:int`.
- Tests unitarios: **no se corrieron** en este hook. Correlos con `npm test` en `backend/`.
- Tests de integración: no se corrieron. `npm run test:int` (levanta PostgreSQL en contenedor, no toca tu base de desarrollo).
- Nada de esto verifica que la solución tenga **sentido de negocio**. Eso lo revisás vos leyendo `git diff HEAD`.

---

## Turno cerrado 03/11/2026 15:14:33

### Cambios respecto de HEAD

```
M	backend/src/subsystems/technical-catalog/core/application/use-cases/modify-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/query-process-types.use-cases.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.spec.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.modify.spec.ts
D	backend/src/subsystems/technical-catalog/core/domain/errors/change-author-unknown.error.ts
M	backend/src/subsystems/technical-catalog/core/domain/ports/process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/controllers/process-types.controller.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/filters/technical-catalog-domain-error.filter.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/process-type-list.response.spec.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/in-memory/in-memory-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/prisma-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/process-type-prisma.mapper.ts
M	backend/test/modules/technical-catalog/process-type/process-types.int.spec.ts
M	docs/arquitectura/backend.md
M	docs/dominio/historias-de-usuario/hu-10-modificar-tipo-de-proceso.md
M	infrastructure/docker/docker-compose.yaml
```

### Verificado automáticamente

- Compilación (`tsc --noEmit`): **FALLÓ**

```
src/app.setup.ts(2,26): error TS2307: Cannot find module 'cookie-parser' or its corresponding type declarations.
src/app.setup.ts(3,20): error TS2307: Cannot find module 'helmet' or its corresponding type declarations.
src/subsystems/identity/infrastructure/bootstrap/dev-users.seed.ts(92,29): error TS2322: Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(39,47): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(55,34): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(70,32): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(80,24): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(88,38): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(10,23): error TS2353: Object literal may only specify known properties, and 'role' does not exist in type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(13,42): error TS2344: Type '{ include: { employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }; }' does not satisfy the constraint 'boolean | UserDefaultArgs<DefaultArgs> | null | undefined'.
  Type '{ include: { employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }; }' is not assignable to type 'UserDefaultArgs<DefaultArgs>'.
    The types of 'include.roles' are incompatible between these types.
      Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'boolean | User$rolesArgs<DefaultArgs> | undefined'.
        Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'User$rolesArgs<DefaultArgs>'.
          Types of property 'include' are incompatible.
            Type '{ role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }' has no properties in common with type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(30,7): error TS2322: Type '{ employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }' is not assignable to type 'UserInclude<DefaultArgs>'.
  Types of property 'roles' are incompatible.
    Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'boolean | User$rolesArgs<DefaultArgs> | undefined'.
      Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'User$rolesArgs<DefaultArgs>'.
        Types of property 'include' are incompatible.
          Type '{ role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }' has no properties in common with type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(32,52): error TS2345: Argument of type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is not assignable to parameter of type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; } & { ...'.
  Type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is missing the following properties from type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; }': employee, roles
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(38,7): error TS2322: Type '{ employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }' is not assignable to type 'UserInclude<DefaultArgs>'.
  Types of property 'roles' are incompatible.
    Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'boolean | User$rolesArgs<DefaultArgs> | undefined'.
      Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'User$rolesArgs<DefaultArgs>'.
        Types of property 'include' are incompatible.
          Type '{ role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }' has no properties in common with type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(40,52): error TS2345: Argument of type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is not assignable to parameter of type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; } & { ...'.
  Type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is missing the following properties from type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; }': employee, roles
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(45,56): error TS2339: Property 'sortOrder' does not exist on type 'never'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(45,75): error TS2339: Property 'sortOrder' does not exist on type 'never'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(45,104): error TS2339: Property 'code' does not exist on type 'never'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(47,50): error TS2339: Property 'permissions' does not exist on type 'never'.
test/modules/identity/authorization.int.spec.ts(174,36): error TS2339: Property 'role' does not exist on type 'PrismaService'.
test/modules/identity/authorization.int.spec.ts(175,72): error TS2561: Object literal may only specify known properties, but 'roleId' does not exist in type 'Without<UserRoleCreateInput, UserRoleUncheckedCreateInput> & UserRoleUncheckedCreateInput & object'. Did you mean to write 'role'?
test/modules/identity/dev-users-seed.int.spec.ts(35,84): error TS2353: Object literal may only specify known properties, and 'role' does not exist in type 'UserRoleInclude<DefaultArgs>'.
test/modules/identity/dev-users-seed.int.spec.ts(37,31): error TS2339: Property 'roles' does not exist on type '{ id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; }'.
test/modules/identity/identity-persistence.int.spec.ts(86,18): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/login.int.spec.ts(42,18): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/login.int.spec.ts(125,32): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/modules/identity/login.int.spec.ts(129,32): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/modules/identity/login.int.spec.ts(201,32): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/modules/identity/logout.int.spec.ts(41,29): error TS2322: Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/refresh.int.spec.ts(41,18): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/refresh.int.spec.ts(112,68): error TS2561: Object literal may only specify known properties, but 'roleId' does not exist in type 'Without<UserRoleCreateInput, UserRoleUncheckedCreateInput> & UserRoleUncheckedCreateInput & object'. Did you mean to write 'role'?
test/modules/identity/refresh.int.spec.ts(132,31): error TS2339: Property 'role' does not exist on type 'PrismaService'.
test/shared/factories/identity-cleanup.ts(11,16): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/shared/harness/auth.ts(54,16): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
```

### NO verificado — revisar a mano

- **Contrato de API**: la forma de la respuesta y el status HTTP no se verificaron contra `API_CONTRACT_V3.md`. Eso lo cubren los tests de integración: `npm run test:int`.
- Tests unitarios: **no se corrieron** en este hook. Correlos con `npm test` en `backend/`.
- Tests de integración: no se corrieron. `npm run test:int` (levanta PostgreSQL en contenedor, no toca tu base de desarrollo).
- Nada de esto verifica que la solución tenga **sentido de negocio**. Eso lo revisás vos leyendo `git diff HEAD`.

---

## Turno cerrado 03/11/2026 15:18:33

### Cambios respecto de HEAD

```
M	backend/package-lock.json
M	backend/src/subsystems/technical-catalog/core/application/use-cases/modify-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/query-process-types.use-cases.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.spec.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.modify.spec.ts
D	backend/src/subsystems/technical-catalog/core/domain/errors/change-author-unknown.error.ts
M	backend/src/subsystems/technical-catalog/core/domain/ports/process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/controllers/process-types.controller.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/filters/technical-catalog-domain-error.filter.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/process-type-list.response.spec.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/in-memory/in-memory-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/prisma-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/process-type-prisma.mapper.ts
M	backend/test/modules/technical-catalog/process-type/process-types.int.spec.ts
M	docs/arquitectura/backend.md
M	docs/dominio/historias-de-usuario/hu-10-modificar-tipo-de-proceso.md
```

### Verificado automáticamente

- Compilación (`tsc --noEmit`): **FALLÓ**

```
src/subsystems/identity/infrastructure/bootstrap/dev-users.seed.ts(92,29): error TS2322: Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(39,47): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(55,34): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(70,32): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(80,24): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-login-throttle.ts(88,38): error TS2339: Property 'loginAttempt' does not exist on type 'TransactionClient'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(10,23): error TS2353: Object literal may only specify known properties, and 'role' does not exist in type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(13,42): error TS2344: Type '{ include: { employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }; }' does not satisfy the constraint 'boolean | UserDefaultArgs<DefaultArgs> | null | undefined'.
  Type '{ include: { employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }; }' is not assignable to type 'UserDefaultArgs<DefaultArgs>'.
    The types of 'include.roles' are incompatible between these types.
      Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'boolean | User$rolesArgs<DefaultArgs> | undefined'.
        Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'User$rolesArgs<DefaultArgs>'.
          Types of property 'include' are incompatible.
            Type '{ role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }' has no properties in common with type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(30,7): error TS2322: Type '{ employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }' is not assignable to type 'UserInclude<DefaultArgs>'.
  Types of property 'roles' are incompatible.
    Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'boolean | User$rolesArgs<DefaultArgs> | undefined'.
      Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'User$rolesArgs<DefaultArgs>'.
        Types of property 'include' are incompatible.
          Type '{ role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }' has no properties in common with type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(32,52): error TS2345: Argument of type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is not assignable to parameter of type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; } & { ...'.
  Type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is missing the following properties from type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; }': employee, roles
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(38,7): error TS2322: Type '{ employee: true; roles: { include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }; }' is not assignable to type 'UserInclude<DefaultArgs>'.
  Types of property 'roles' are incompatible.
    Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'boolean | User$rolesArgs<DefaultArgs> | undefined'.
      Type '{ include: { role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }; }' is not assignable to type 'User$rolesArgs<DefaultArgs>'.
        Types of property 'include' are incompatible.
          Type '{ role: { include: { permissions: { include: { permission: boolean; }; }; }; }; }' has no properties in common with type 'UserRoleInclude<DefaultArgs>'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(40,52): error TS2345: Argument of type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is not assignable to parameter of type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; } & { ...'.
  Type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }' is missing the following properties from type '{ employee: { id: number; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; dni: string; firstName: string; lastName: string; position: EmployeePosition; address: string | null; email: string | null; phone: string | null; searchKey: string; }; roles: ({ ...; } & { ...; })[]; }': employee, roles
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(45,56): error TS2339: Property 'sortOrder' does not exist on type 'never'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(45,75): error TS2339: Property 'sortOrder' does not exist on type 'never'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(45,104): error TS2339: Property 'code' does not exist on type 'never'.
src/subsystems/identity/infrastructure/persistence/prisma/prisma-user-auth.repository.ts(47,50): error TS2339: Property 'permissions' does not exist on type 'never'.
test/modules/identity/authorization.int.spec.ts(174,36): error TS2339: Property 'role' does not exist on type 'PrismaService'.
test/modules/identity/authorization.int.spec.ts(175,72): error TS2561: Object literal may only specify known properties, but 'roleId' does not exist in type 'Without<UserRoleCreateInput, UserRoleUncheckedCreateInput> & UserRoleUncheckedCreateInput & object'. Did you mean to write 'role'?
test/modules/identity/dev-users-seed.int.spec.ts(35,84): error TS2353: Object literal may only specify known properties, and 'role' does not exist in type 'UserRoleInclude<DefaultArgs>'.
test/modules/identity/dev-users-seed.int.spec.ts(37,31): error TS2339: Property 'roles' does not exist on type '{ id: number; employeeId: number; username: string; passwordHash: string; failedLoginAttempts: number; blockedAt: Date | null; isActive: boolean; createdByUserId: number | null; createdAt: Date; updatedAt: Date; }'.
test/modules/identity/identity-persistence.int.spec.ts(86,18): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/login.int.spec.ts(42,18): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/login.int.spec.ts(125,32): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/modules/identity/login.int.spec.ts(129,32): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/modules/identity/login.int.spec.ts(201,32): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/modules/identity/logout.int.spec.ts(41,29): error TS2322: Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/refresh.int.spec.ts(41,18): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
test/modules/identity/refresh.int.spec.ts(112,68): error TS2561: Object literal may only specify known properties, but 'roleId' does not exist in type 'Without<UserRoleCreateInput, UserRoleUncheckedCreateInput> & UserRoleUncheckedCreateInput & object'. Did you mean to write 'role'?
test/modules/identity/refresh.int.spec.ts(132,31): error TS2339: Property 'role' does not exist on type 'PrismaService'.
test/shared/factories/identity-cleanup.ts(11,16): error TS2339: Property 'loginAttempt' does not exist on type 'PrismaService'.
test/shared/harness/auth.ts(54,16): error TS2322: Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type '(((Without<UserRoleCreateWithoutUserInput, UserRoleUncheckedCreateWithoutUserInput> & UserRoleUncheckedCreateWithoutUserInput) | (Without<...> & UserRoleCreateWithoutUserInput)) & object) | UserRoleCreateWithoutUserInput[] | UserRoleUncheckedCreateWithoutUserInput[] | undefined'.
  Type '{ role: { connect: { code: string; }; }; }[]' is not assignable to type 'UserRoleCreateWithoutUserInput[]'.
    Type '{ role: { connect: { code: string; }; }; }' is not assignable to type 'UserRoleCreateWithoutUserInput'.
      Types of property 'role' are incompatible.
        Type '{ connect: { code: string; }; }' is not assignable to type 'Role'.
```

### NO verificado — revisar a mano

- **Contrato de API**: la forma de la respuesta y el status HTTP no se verificaron contra `API_CONTRACT_V3.md`. Eso lo cubren los tests de integración: `npm run test:int`.
- Tests unitarios: **no se corrieron** en este hook. Correlos con `npm test` en `backend/`.
- Tests de integración: no se corrieron. `npm run test:int` (levanta PostgreSQL en contenedor, no toca tu base de desarrollo).
- Nada de esto verifica que la solución tenga **sentido de negocio**. Eso lo revisás vos leyendo `git diff HEAD`.

---

## Turno cerrado 03/11/2026 15:25:05

### Cambios respecto de HEAD

```
M	backend/package-lock.json
M	backend/src/subsystems/technical-catalog/core/application/use-cases/modify-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/query-process-types.use-cases.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.spec.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.modify.spec.ts
D	backend/src/subsystems/technical-catalog/core/domain/errors/change-author-unknown.error.ts
M	backend/src/subsystems/technical-catalog/core/domain/ports/process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/controllers/process-types.controller.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/filters/technical-catalog-domain-error.filter.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/process-type-list.response.spec.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/in-memory/in-memory-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/prisma-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/process-type-prisma.mapper.ts
M	backend/test/modules/technical-catalog/process-type/process-types.int.spec.ts
M	docs/arquitectura/backend.md
M	docs/dominio/historias-de-usuario/hu-10-modificar-tipo-de-proceso.md
```

### Verificado automáticamente

- Compilación (`tsc --noEmit`): **OK**
- Tests unitarios (`npm test`): **OK** — Tests:       485 passed, 485 total

### NO verificado — revisar a mano

- **Contrato de API**: la forma de la respuesta y el status HTTP no se verificaron contra `API_CONTRACT_V3.md`. Eso lo cubren los tests de integración: `npm run test:int`.
- Tests de integración: no se corrieron. `npm run test:int` (levanta PostgreSQL en contenedor, no toca tu base de desarrollo).
- Nada de esto verifica que la solución tenga **sentido de negocio**. Eso lo revisás vos leyendo `git diff HEAD`.

---

## Turno cerrado 03/11/2026 15:26:17

### Cambios respecto de HEAD

```
M	backend/src/subsystems/technical-catalog/core/application/use-cases/modify-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/query-process-types.use-cases.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.spec.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.modify.spec.ts
D	backend/src/subsystems/technical-catalog/core/domain/errors/change-author-unknown.error.ts
M	backend/src/subsystems/technical-catalog/core/domain/ports/process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/controllers/process-types.controller.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/filters/technical-catalog-domain-error.filter.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/process-type-list.response.spec.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/in-memory/in-memory-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/prisma-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/process-type-prisma.mapper.ts
M	backend/test/modules/technical-catalog/process-type/process-types.int.spec.ts
M	docs/arquitectura/backend.md
M	docs/dominio/historias-de-usuario/hu-10-modificar-tipo-de-proceso.md
```

### Verificado automáticamente

- Compilación (`tsc --noEmit`): **OK**
- Tests unitarios (`npm test`): **OK** — Tests:       485 passed, 485 total

### NO verificado — revisar a mano

- **Contrato de API**: la forma de la respuesta y el status HTTP no se verificaron contra `API_CONTRACT_V3.md`. Eso lo cubren los tests de integración: `npm run test:int`.
- Tests de integración: no se corrieron. `npm run test:int` (levanta PostgreSQL en contenedor, no toca tu base de desarrollo).
- Nada de esto verifica que la solución tenga **sentido de negocio**. Eso lo revisás vos leyendo `git diff HEAD`.

---

## Turno cerrado 03/11/2026 15:36:29

### Cambios respecto de HEAD

```
M	backend/src/subsystems/technical-catalog/core/application/use-cases/modify-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/query-process-types.use-cases.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.spec.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.modify.spec.ts
D	backend/src/subsystems/technical-catalog/core/domain/errors/change-author-unknown.error.ts
M	backend/src/subsystems/technical-catalog/core/domain/ports/process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/controllers/process-types.controller.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/filters/technical-catalog-domain-error.filter.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/process-type-list.response.spec.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/in-memory/in-memory-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/prisma-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/process-type-prisma.mapper.ts
M	backend/test/modules/technical-catalog/process-type/process-types.int.spec.ts
M	docs/arquitectura/backend.md
M	docs/dominio/historias-de-usuario/hu-10-modificar-tipo-de-proceso.md
```

### Verificado automáticamente

- Compilación (`tsc --noEmit`): **OK**
- Tests unitarios (`npm test`): **OK** — Tests:       485 passed, 485 total

### NO verificado — revisar a mano

- **Contrato de API**: la forma de la respuesta y el status HTTP no se verificaron contra `API_CONTRACT_V3.md`. Eso lo cubren los tests de integración: `npm run test:int`.
- Tests de integración: no se corrieron. `npm run test:int` (levanta PostgreSQL en contenedor, no toca tu base de desarrollo).
- Nada de esto verifica que la solución tenga **sentido de negocio**. Eso lo revisás vos leyendo `git diff HEAD`.

---

## Turno cerrado 03/11/2026 15:40:31

### Cambios respecto de HEAD

```
M	backend/src/subsystems/technical-catalog/core/application/use-cases/modify-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/query-process-types.use-cases.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.spec.ts
M	backend/src/subsystems/technical-catalog/core/application/use-cases/register-process-type.use-case.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.spec.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.entity.ts
M	backend/src/subsystems/technical-catalog/core/domain/entities/process-type.modify.spec.ts
D	backend/src/subsystems/technical-catalog/core/domain/errors/change-author-unknown.error.ts
M	backend/src/subsystems/technical-catalog/core/domain/ports/process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/controllers/process-types.controller.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/filters/technical-catalog-domain-error.filter.ts
M	backend/src/subsystems/technical-catalog/infrastructure/http/process-type-list.response.spec.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/in-memory/in-memory-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/prisma-process-type.repository.ts
M	backend/src/subsystems/technical-catalog/infrastructure/persistence/prisma/process-type-prisma.mapper.ts
M	backend/test/modules/technical-catalog/process-type/process-types.int.spec.ts
M	docs/arquitectura/backend.md
M	docs/dominio/historias-de-usuario/hu-10-modificar-tipo-de-proceso.md
```

### Verificado automáticamente

- Compilación (`tsc --noEmit`): **OK**
- Tests unitarios (`npm test`): **OK** — Tests:       485 passed, 485 total

### NO verificado — revisar a mano

- **Contrato de API**: la forma de la respuesta y el status HTTP no se verificaron contra `API_CONTRACT_V3.md`. Eso lo cubren los tests de integración: `npm run test:int`.
- Tests de integración: no se corrieron. `npm run test:int` (levanta PostgreSQL en contenedor, no toca tu base de desarrollo).
- Nada de esto verifica que la solución tenga **sentido de negocio**. Eso lo revisás vos leyendo `git diff HEAD`.

---
