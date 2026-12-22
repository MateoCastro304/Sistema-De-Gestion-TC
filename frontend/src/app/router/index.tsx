import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/app/layouts/AppLayout'
import { ErrorPage } from '@/app/router/ErrorPage'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { HomePage } from '@/app/router/HomePage'
import { RequireAccess, RequireSession } from '@/app/router/guards'
import { LoginPage } from '@/features/auth'
import {
  SuppliersPage,
  NewSupplierPage,
  SupplierDetailPage,
} from '@/features/catalogs/suppliers'
import {
  CustomersPage,
  NewCustomerPage,
  CustomerDetailPage,
  FactoriesPage,
  NewFactoryPage,
  FactoryDetailPage,
} from '@/features/catalogs/customers'
import {
  ProcessTypesPage,
  NewProcessTypePage,
  ProcessTypeDetailPage,
} from '@/features/catalogs/process-types'
import { MaterialsPage } from '@/features/catalogs/materials'
import { EmployeesPage, NewEmployeePage, EmployeeDetailPage } from '@/features/catalogs/employees'
import { UsersPage, NewUserPage, UserDetailPage } from '@/features/catalogs/users'
import { CategoriesPage } from '@/features/catalogs/categories'
import { PanelPage } from '@/features/catalogs/panels'
import { QuotationRequestsPage, NewQuotationRequestPage, QuotationRequestDetailPage } from '@/features/requests'
import {
  CommercialConditionsPage,
  ItemPage,
  NewQuotationPage,
  PurchaseOrderPage,
  QuotationDetailPage,
  QuotationDraftPage,
  QuotationsPage,
} from '@/features/quotations'
import { WorkOrdersPage, WorkOrderDetailPage } from '@/features/work-orders'

export const router = createBrowserRouter([
  // Ingreso (CU-53): fuera del layout, sin menú.
  { path: '/ingresar', element: <LoginPage />, errorElement: <ErrorPage standalone /> },
  {
    // Todo lo demás pide sesión: sin ella, al ingreso (CU-53, escenario 7).
    element: <RequireSession />,
    children: [
      {
        // Un solo layout para toda la app. Antes cada sección montaba el suyo y
        // al cambiar de sección el menú se volvía a crear (perdía, por ejemplo,
        // si estaba colapsado).
        element: <AppLayout />,
        // Si lo que falla es el layout no hay marco donde mostrar el error.
        errorElement: <ErrorPage standalone />,
        children: [
          {
            // Ruta sin path ni pantalla propia: sólo existe para atrapar los
            // errores de las pantallas de abajo SIN perder el layout. El menú
            // sigue a la vista y se puede salir del error navegando.
            errorElement: <ErrorPage />,
            children: [
              {
                // Una pantalla de otro rol muestra "Acceso denegado" dentro del
                // marco (CU-53, escenario 8).
                element: <RequireAccess />,
                children: [
                  // Inicio: la primera pantalla del rol, o el saludo si no tiene módulos.
                  { index: true, element: <HomePage /> },
                  // Paneles de tarjetas: la puerta a los listados de cada grupo.
                  { path: '/catalogos/clientes', element: <PanelPage panel="clientes" /> },
                  { path: '/catalogos/gestion', element: <PanelPage panel="gestion" /> },
                  { path: '/administracion', element: <PanelPage panel="administracion" /> },
                  {
                    path: '/administracion/empleados',
                    children: [
                      { index: true, element: <EmployeesPage /> },
                      { path: 'nuevo', element: <NewEmployeePage /> },
                      { path: ':id', element: <EmployeeDetailPage /> },
                    ],
                  },
                  {
                    path: '/catalogos/proveedores',
                    children: [
                      { index: true, element: <SuppliersPage /> },
                      { path: 'nuevo', element: <NewSupplierPage /> },
                      { path: ':id', element: <SupplierDetailPage /> },
                    ],
                  },
                  {
                    path: '/catalogos/encargados',
                    children: [
                      { index: true, element: <CustomersPage /> },
                      { path: 'nuevo', element: <NewCustomerPage /> },
                      // A customer is addressed by its composite key (factoryId, id): `id` is
                      // only unique within a factory (DB `manager_customer(factory_id, id)`).
                      { path: ':factoryId/:id', element: <CustomerDetailPage /> },
                    ],
                  },
                  {
                    path: '/catalogos/fabricas',
                    children: [
                      { index: true, element: <FactoriesPage /> },
                      { path: 'nuevo', element: <NewFactoryPage /> },
                      { path: ':id', element: <FactoryDetailPage /> },
                    ],
                  },
                  {
                    path: '/catalogos/rubros',
                    children: [{ index: true, element: <CategoriesPage /> }],
                  },
                  {
                    path: '/catalogos/tipos-de-proceso',
                    children: [
                      { index: true, element: <ProcessTypesPage /> },
                      { path: 'nuevo', element: <NewProcessTypePage /> },
                      { path: ':id', element: <ProcessTypeDetailPage /> },
                    ],
                  },
                  {
                    // Materiales (CU-39, DTC-118). Sin alta ni detalle propios:
                    // "Nuevo material" es una ventana del listado (CU-37).
                    path: '/catalogos/materiales',
                    children: [{ index: true, element: <MaterialsPage /> }],
                  },
                  {
                    // Usuarios: listado (CU-07, DTC-131), alta (CU-05, DTC-129) y detalle.
                    path: '/administracion/usuarios',
                    children: [
                      { index: true, element: <UsersPage /> },
                      { path: 'nuevo', element: <NewUserPage /> },
                      { path: ':id', element: <UserDetailPage /> },
                    ],
                  },
                  {
                    // Solicitudes de cotización: listado y alta (CU-13, DTC-2) y
                    // detalle (CU-67, DTC-252).
                    path: '/solicitudes',
                    children: [
                      { index: true, element: <QuotationRequestsPage /> },
                      { path: 'nueva', element: <NewQuotationRequestPage /> },
                      { path: ':id', element: <QuotationRequestDetailPage /> },
                    ],
                  },
                  {
                    // Cotizar (CU-14, DTC-1): datos generales de una cotización nueva, carga del
                    // borrador, sus ítems (CU-14.1, DTC-228) y sus condiciones comerciales (CU-14.3, DTC-229). Solo el EC (módulo
                    // `quoting`). El detalle de la solicitud (/solicitudes/:id), adonde vuelven
                    // Cancelar y Salir, es de HU-67.
                    path: '/cotizar',
                    children: [
                      { path: 'borrador/:id', element: <QuotationDraftPage /> },
                      { path: 'borrador/:id/condiciones', element: <CommercialConditionsPage /> },
                      // Alta y modificación de un ítem del borrador (CU-14.1, DTC-228).
                      { path: 'borrador/:id/items/nuevo', element: <ItemPage /> },
                      { path: 'borrador/:id/items/:itemId', element: <ItemPage /> },
                      { path: ':requestId', element: <NewQuotationPage /> },
                    ],
                  },
                  {
                    // Consultar cotizaciones (CU-15, DTC-3): listado y detalle de solo lectura.
                    // ERP y EC (módulo `quotations`).
                    path: '/cotizaciones',
                    children: [
                      { index: true, element: <QuotationsPage /> },
                      { path: ':id', element: <QuotationDetailPage /> },
                    ],
                  },
                  {
                    // Registrar la orden de compra de una cotización (CU-23, DTC-10). Solo el ERP
                    // (módulo `purchaseOrders`). Al terminar vuelve al detalle /cotizaciones/:id (CU-15).
                    path: '/cotizaciones/:id/orden-de-compra',
                    element: <PurchaseOrderPage />,
                  },
                  {
                    // Órdenes de trabajo (CU-19, DTC-7): listado y detalle. JT y ERP (módulo `workOrders`).
                    path: '/ordenes-de-trabajo',
                    children: [
                      { index: true, element: <WorkOrdersPage /> },
                      { path: ':id', element: <WorkOrderDetailPage /> },
                    ],
                  },
                  // Cualquier otra URL.
                  { path: '*', element: <NotFoundPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
])