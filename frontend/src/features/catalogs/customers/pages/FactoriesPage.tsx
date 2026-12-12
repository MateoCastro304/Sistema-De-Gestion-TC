import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { isApiError } from '@/shared/api/ApiError'
import { Button, CheckBox, PageHero, Pagination, SearchField, Select } from '@/shared/components/ui'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import fotoTaller from '@/assets/foto-ejes.webp'
import { PANELS } from '@/features/catalogs/panels'
import { useFactories, useCategories } from '../api/customers.queries'
import { FactoriesTable } from '../components/FactoriesTable'

/** Tamaño de página del listado (coincide con el default del backend). */
const PAGE_SIZE = 20

/**
 * CU-60 Consultar Fábrica: el backend busca (nombre, código o CUIT), filtra
 * por rubro, incluye las dadas de baja si se pide y pagina (contrato §3.9).
 */
export function FactoriesPage() {
  const { data: categories = [] } = useCategories()

  // `search` es lo que se ve en el buscador; `debouncedSearch`, lo que viaja a la API.
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [page, setPage] = useState(1)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  const factoriesQuery = useFactories({
    search: debouncedSearch || undefined,
    categoryId: categoryId || undefined,
    includeInactive: includeInactive || undefined,
    page,
    limit: PAGE_SIZE,
  })
  // El encabezado cuenta las fábricas activas, sin búsqueda ni filtros: el
  // total de una página de un solo ítem lo da sin traer el catálogo.
  const activeCount = useFactories({ page: 1, limit: 1 })

  const factories = factoriesQuery.data?.items ?? []
  const total = factoriesQuery.data?.total ?? 0
  const isFiltering = debouncedSearch !== '' || categoryId !== ''

  // Buscar o filtrar vuelve a la primera página.
  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  const handleCategoryChange = (value: string) => {
    setCategoryId(value)
    setPage(1)
  }

  const handleIncludeInactiveChange = (checked: boolean) => {
    setIncludeInactive(checked)
    setPage(1)
  }

  // "Limpiar búsqueda" no espera al debounce: el botón ya dijo qué quiere.
  const clearFilters = () => {
    handleSearchChange('')
    setDebouncedSearch('')
    setCategoryId('')
  }

  const activeTotal = activeCount.data?.total ?? 0

  return (
    <>
      <PageHero
        eyebrow="Empresas"
        accent="clientes"
        title="Fábricas"
        photo={fotoTaller}
        photoPosition="center 45%"
        back={{ to: PANELS.clientes.to, label: PANELS.clientes.label }}
      >
        {activeCount.isPending ? (
          'Cargando…'
        ) : (
          <>
            <strong>{activeTotal}</strong> {activeTotal === 1 ? 'fábrica activa' : 'fábricas activas'}
          </>
        )}
      </PageHero>

      {/* Barra de herramientas: buscador, filtro por rubro, dadas de baja y alta. */}
      <div className="toolbar">
        <SearchField
          value={search}
          onChange={handleSearchChange}
          placeholder="Buscar por nombre, código o CUIT"
        />

        {/* "Todos los rubros" es una opción más (valor ''), no un
            placeholder: volver a elegirla limpia el filtro. */}
        <Select
          aria-label="Filtrar por rubro"
          value={categoryId}
          onChange={handleCategoryChange}
          options={[
            { value: '', label: 'Todos los rubros' },
            ...categories.map((category) => ({ value: category.id, label: category.name })),
          ]}
        />

        <label className="check-label">
          <CheckBox checked={includeInactive} onChange={() => handleIncludeInactiveChange(!includeInactive)} />
          Incluir dadas de baja
        </label>

        <Link to="/catalogos/fabricas/nuevo" className="btn btn--primary toolbar__cta">
          + Nueva fábrica
        </Link>
      </div>

      {factoriesQuery.isPending && (
        <div className="empty-state">
          <p className="empty-state__text">Cargando fábricas…</p>
        </div>
      )}

      {/* El error va dentro de la tarjeta del listado, con el encabezado
          de columnas a la vista. */}
      {factoriesQuery.isError && (
        <FactoriesTable
          factories={[]}
          categories={categories}
          emptyState={
            <EmptyState
              kind="error"
              title="No se pudieron cargar las fábricas."
              action={<Button onClick={() => factoriesQuery.refetch()}>Reintentar</Button>}
            >
              {isApiError(factoriesQuery.error)
                ? factoriesQuery.error.message
                : 'Revisá la conexión e intentá de nuevo.'}
            </EmptyState>
          }
        />
      )}

      {factoriesQuery.isSuccess && (
        <FactoriesTable
          factories={factories}
          categories={categories}
          emptyState={
            isFiltering ? (
              <EmptyState
                kind="no-results"
                title="No hay fábricas que coincidan con la búsqueda."
                action={
                  <Button variant="secondary" onClick={clearFilters}>
                    Limpiar búsqueda
                  </Button>
                }
              >
                Revisá cómo está escrito, buscá por código o CUIT, o probá con otro rubro.
              </EmptyState>
            ) : (
              <EmptyState
                title="Todavía no hay fábricas registradas."
                action={
                  <Link to="/catalogos/fabricas/nuevo" className="btn btn--primary">
                    + Nueva fábrica
                  </Link>
                }
              >
                Cuando cargues la primera va a aparecer acá.
              </EmptyState>
            )
          }
          footer={<Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />}
        />
      )}
    </>
  )
}
