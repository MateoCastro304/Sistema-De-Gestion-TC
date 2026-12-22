import { useEffect, useState } from 'react'
import { DEFAULT_PAGE_SIZE } from '@/shared/api/pagination'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { Button, PageHero, Pagination, SearchField } from '@/shared/components/ui'
import fotoHero from '@/assets/foto-brida.webp'
import {
  useFactoryFilterOptions,
  useManagerFilterOptions,
  useQuotationResponsibles,
  useQuotations,
} from '../api/quotations.queries'
import { QuotationFilters } from '../components/QuotationFilters'
import { QuotationsTable } from '../components/QuotationsTable'
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  isRangeInverted,
  SEARCH_MAX_LENGTH,
  toListParams,
  type QuotationFilterState,
} from '../utils/listFilters'

/**
 * CU-15 Consultar cotizaciones: todas las cotizaciones, borradores incluidos,
 * de la solicitud más reciente a la más antigua. Los filtros se aplican en
 * vivo; los de texto esperan un instante a que termine de escribir. Con el
 * rango de fechas al revés se avisa en el campo y no se busca.
 */
export function QuotationsPage() {
  // `filters` es lo que se ve en pantalla; `applied`, lo que viaja a la API.
  const [filters, setFilters] = useState<QuotationFilterState>(EMPTY_FILTERS)
  const [applied, setApplied] = useState<QuotationFilterState>(EMPTY_FILTERS)
  const [page, setPage] = useState(1)

  const rangeInvalid = isRangeInverted(filters)

  useEffect(() => {
    if (rangeInvalid) return
    const timer = setTimeout(() => setApplied(filters), 300)
    return () => clearTimeout(timer)
  }, [filters, rangeInvalid])

  const { data, isPending, isPlaceholderData, error, refetch } = useQuotations(
    toListParams(applied, page, DEFAULT_PAGE_SIZE),
  )
  const factories = useFactoryFilterOptions()
  const managers = useManagerFilterOptions(filters.factoryId || undefined, '')
  const responsibles = useQuotationResponsibles()

  const quotations = data?.items ?? []
  const total = data?.total ?? 0

  function changeFilters(patch: Partial<QuotationFilterState>) {
    setFilters((current) => ({ ...current, ...patch }))
    setPage(1)
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS)
    setApplied(EMPTY_FILTERS)
    setPage(1)
  }

  let emptyState
  if (error) {
    emptyState = (
      <EmptyState
        kind="error"
        title="No se pudieron cargar las cotizaciones."
        action={<Button onClick={() => refetch()}>Reintentar</Button>}
      >
        {isApiError(error) ? error.message : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  } else if (!isPending && hasActiveFilters(applied)) {
    emptyState = (
      <EmptyState
        kind="no-results"
        title="No hay cotizaciones para esos filtros."
      >
        Probá con otros filtros o limpialos.
      </EmptyState>
    )
  } else if (!isPending) {
    emptyState = (
      <EmptyState title="Todavía no hay cotizaciones.">
        Se crean desde el detalle de una solicitud, con «Cotizar».
      </EmptyState>
    )
  }

  return (
    <>
      <PageHero eyebrow="Ofertas a" accent="clientes" title="Cotizaciones" photo={fotoHero} photoPosition="center 40%">
        {isPending ? (
          'Cargando…'
        ) : (
          <>
            <strong>{total}</strong> {total === 1 ? 'cotización registrada' : 'cotizaciones registradas'}
          </>
        )}
      </PageHero>

      <div className="toolbar">
        <SearchField
          value={filters.search}
          onChange={(search) => changeFilters({ search: search.slice(0, SEARCH_MAX_LENGTH) })}
          placeholder="Buscar por descripción del trabajo solicitado"
          label="Buscar cotizaciones"
        />
      </div>

      <QuotationFilters
        value={filters}
        onChange={changeFilters}
        onClear={clearFilters}
        factories={factories.data ?? []}
        managers={managers.data ?? []}
        responsibles={responsibles.data ?? []}
        rangeInvalid={rangeInvalid}
      />

      <QuotationsTable
        quotations={quotations}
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
