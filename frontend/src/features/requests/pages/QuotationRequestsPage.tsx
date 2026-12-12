import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, PageHero, Pagination, SearchField } from '@/shared/components/ui'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { DEFAULT_PAGE_SIZE } from '@/shared/api/pagination'
import { isApiError } from '@/shared/api/ApiError'
import { canAccess } from '@/domain/roles'
import { useSession } from '@/app/providers/SessionContext'
import fotoHero from '@/assets/hero-castro.webp'
import { useQuotationRequests } from '../api/quotation-requests.queries'
import { QuotationRequestsTable } from '../components/QuotationRequestsTable'
import { NEW_REQUEST_PATH } from '../utils/paths'

/**
 * Listado de solicitudes de cotización, de la más nueva a la más vieja, con
 * búsqueda. Lo ven el Encargado de Recepción y el Encargado de Cotización;
 * "+ Registrar solicitud" solo el que puede registrar (contrato vigente,
 * "Matriz por recurso").
 */
export function QuotationRequestsPage() {
  // `search` es lo que se ve en el buscador; `debouncedSearch`, lo que viaja a la API.
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const navigate = useNavigate()
  const roles = useSession().user?.roles ?? []
  const canCreate = canAccess(roles, 'requestsCreate')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  const { data, isPending, isPlaceholderData, error, refetch } = useQuotationRequests({
    search: debouncedSearch || undefined,
    page,
    limit: DEFAULT_PAGE_SIZE,
  })

  const rows = data?.items ?? []
  const total = data?.total ?? 0

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  let emptyState
  if (error) {
    emptyState = (
      <EmptyState
        kind="error"
        title="No se pudieron cargar las solicitudes."
        action={<Button onClick={() => refetch()}>Reintentar</Button>}
      >
        {isApiError(error) ? error.message : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  } else if (!isPending && debouncedSearch !== '') {
    emptyState = (
      <EmptyState
        kind="no-results"
        title="No hay solicitudes que coincidan con la búsqueda."
        action={
          <Button variant="secondary" onClick={() => handleSearchChange('')}>
            Limpiar búsqueda
          </Button>
        }
      >
        Revisá cómo está escrito o buscá por N.º de pedido.
      </EmptyState>
    )
  } else if (!isPending) {
    emptyState = (
      <EmptyState
        title="Todavía no hay solicitudes registradas."
        action={canCreate && <Button onClick={() => void navigate(NEW_REQUEST_PATH)}>+ Registrar solicitud</Button>}
      >
        Cuando registres la primera va a aparecer acá.
      </EmptyState>
    )
  }

  return (
    <>
      <PageHero eyebrow="Pedidos de" accent="cotización" title="Solicitudes" photo={fotoHero} photoPosition="65% center">
        {isPending ? (
          'Cargando…'
        ) : (
          <>
            <strong>{total}</strong> {total === 1 ? 'solicitud registrada' : 'solicitudes registradas'}
          </>
        )}
      </PageHero>

      <div className="toolbar">
        <SearchField
          value={search}
          onChange={handleSearchChange}
          placeholder="Buscar por cliente, fábrica, N.º de pedido o descripción"
        />
        {canCreate && (
          <Button className="toolbar__cta" onClick={() => void navigate(NEW_REQUEST_PATH)}>
            + Registrar solicitud
          </Button>
        )}
      </div>

      <QuotationRequestsTable
        requests={rows}
        emptyState={emptyState}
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
    </>
  )
}
