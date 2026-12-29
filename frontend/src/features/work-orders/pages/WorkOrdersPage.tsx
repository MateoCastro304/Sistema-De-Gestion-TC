import { useEffect, useState } from 'react'
import { Button, PageHero, Pagination } from '@/shared/components/ui'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { DEFAULT_PAGE_SIZE } from '@/shared/api/pagination'
import { isApiError } from '@/shared/api/ApiError'
import fotoCnc from '@/assets/foto-cnc.webp'
import { useWorkOrders } from '../api/work-orders.queries'
import { WorkOrderIndicators } from '../components/WorkOrderIndicators'
import { WorkOrdersTable } from '../components/WorkOrdersTable'
import { WorkOrdersToolbar, type WorkOrderFilter, type WorkOrderOrder } from '../components/WorkOrdersToolbar'
import type { WorkOrderListParams } from '../types/work-order'
import { workOrderPath } from '../utils/paths'

/** Lo que pide el filtro de la pantalla: un estado o "Demoradas"; "En curso" no envía nada. */
function filterParams(filter: WorkOrderFilter): Pick<WorkOrderListParams, 'status' | 'delayed'> {
  if (filter === '') return {}
  if (filter === 'DELAYED') return { delayed: true }
  return { status: filter }
}

/**
 * CU-19 Consultar órdenes de trabajo: el Jefe de Taller y el ERP. Por defecto
 * las en curso (sin Facturado ni Cancelado), de la más reciente a la más
 * antigua; los indicadores del taller filtran al tocarlos.
 */
export function WorkOrdersPage() {
  // `search` es lo que se ve en el buscador; `debouncedSearch`, lo que viaja a la API.
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filter, setFilter] = useState<WorkOrderFilter>('')
  const [order, setOrder] = useState<WorkOrderOrder>('desc')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  const { data, isPending, isPlaceholderData, error, refetch } = useWorkOrders({
    ...filterParams(filter),
    search: debouncedSearch || undefined,
    order,
    page,
    limit: DEFAULT_PAGE_SIZE,
  })
  // El encabezado cuenta las en curso, sin filtros (prototipo); sin filtros es la misma consulta.
  const inProgress = useWorkOrders({ order, page: 1, limit: DEFAULT_PAGE_SIZE })

  const rows = data?.items ?? []
  const total = data?.total ?? 0
  const inProgressTotal = inProgress.data?.total ?? 0
  const filtered = filter !== '' || debouncedSearch !== ''

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleFilterChange(value: WorkOrderFilter) {
    setFilter(value)
    setPage(1)
  }

  function handleOrderChange(value: WorkOrderOrder) {
    setOrder(value)
    setPage(1)
  }

  // "Limpiar filtros" vuelve a las en curso sin búsqueda y conserva el orden (prototipo).
  function clearFilters() {
    setSearch('')
    setDebouncedSearch('')
    handleFilterChange('')
  }

  let emptyState
  if (error) {
    emptyState = (
      <EmptyState
        card
        kind="error"
        title="No se pudieron cargar las órdenes de trabajo."
        action={<Button onClick={() => refetch()}>Reintentar</Button>}
      >
        {isApiError(error) ? error.message : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  } else if (!isPending && filtered) {
    emptyState = (
      <EmptyState
        card
        kind="no-results"
        title="No hay órdenes de trabajo para esos filtros."
        action={
          <Button variant="secondary" onClick={clearFilters}>
            Limpiar filtros
          </Button>
        }
      >
        Probá con otro estado o con otra descripción.
      </EmptyState>
    )
  } else if (!isPending) {
    emptyState = (
      <EmptyState card title="Todavía no hay órdenes de trabajo.">
        Se crean al registrar la orden de compra de una cotización.
      </EmptyState>
    )
  }

  return (
    <>
      <PageHero eyebrow="Trabajos en" accent="el taller" title="Órdenes de trabajo" photo={fotoCnc} photoPosition="center 55%">
        {inProgress.isPending ? (
          'Cargando…'
        ) : (
          <>
            <strong>{inProgressTotal}</strong>{' '}
            {inProgressTotal === 1 ? 'orden de trabajo en curso' : 'órdenes de trabajo en curso'}
          </>
        )}
      </PageHero>

      <WorkOrdersToolbar
        search={search}
        onSearchChange={handleSearchChange}
        filter={filter}
        onFilterChange={handleFilterChange}
        order={order}
        onOrderChange={handleOrderChange}
      />

      {data && <WorkOrderIndicators summary={data.summary} filter={filter} onFilterChange={handleFilterChange} />}

      {/* Sin filas, el aviso va en una tarjeta propia en lugar de la tabla (prototipo). */}
      {rows.length === 0 ? (
        emptyState
      ) : (
        <WorkOrdersTable
          workOrders={rows}
          detailPath={(workOrder) => workOrderPath(workOrder.id)}
          footer={
            <Pagination
              page={page}
              pageSize={DEFAULT_PAGE_SIZE}
              total={total}
              onPageChange={setPage}
              disabled={isPlaceholderData}
            />
          }
        />
      )}
    </>
  )
}
