import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Avatar, Badge, Table, ValueOrDash } from '@/shared/components/ui'
import type { Column } from '@/shared/components/ui'
import { toneByStatus } from '@/shared/lib/rowTone'
import { cn } from '@/shared/lib/cn'
import type { Factory } from '../types/factory'
import type { Category } from '../types/category'
import { formatCuit } from '../schemas/factory.schema'

interface FactoriesTableProps {
  factories: Factory[]
  categories: Category[]
  /** Qué mostrar si no hay filas: sin registros, sin resultados o error. */
  emptyState?: ReactNode
  /** Pie del listado (la paginación). */
  footer?: ReactNode
}

/**
 * Listado de fábricas (CU-60), como el prototipo: nombre (con "Dada de baja"
 * si corresponde), código, CUIT, rubro y encargados activos.
 */
export function FactoriesTable({
  factories,
  categories,
  emptyState,
  footer,
}: FactoriesTableProps) {
  const categoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? '—'

  const columns: Column<Factory>[] = [
    {
      header: 'Nombre',
      render: (f) => (
        <span className="table__cell--nombre">
          <Avatar name={f.name} icon="fabrica" tone={toneByStatus(f.active)} />
          <b>{f.name}</b>
          {!f.active && <Badge variant="neutral">Dada de baja</Badge>}
        </span>
      ),
    },
    // Código y CUIT en monoespaciada: son identificadores, y así quedan
    // alineados de una fila a la otra.
    {
      header: 'Código',
      render: (f) => <span className="table__cell--mono">{f.code}</span>,
    },
    {
      header: 'CUIT',
      render: (f) => <ValueOrDash value={f.cuit ? formatCuit(f.cuit) : ''} className="table__cell--mono" />,
    },
    // El rubro va como etiqueta pero sin tono de color: los rubros se
    // crean a mano, así que no hay una lista cerrada a la que asignarles
    // colores. El color de la fila lo da el estado.
    {
      header: 'Rubro',
      render: (f) => <Badge variant="suave" icon="rubro">{categoryName(f.categoryId)}</Badge>,
    },
    {
      header: 'Encargados',
      align: 'center',
      render: (f) => (
        <span className={cn('count-pill', f.activeManagerCount === 0 && 'count-pill--empty')}>
          {f.activeManagerCount}
        </span>
      ),
    },
    {
      header: '',
      align: 'center',
      cellClassName: 'table__cell--fin',
      render: (f) => (
        <Link className="link-btn" to={`/catalogos/fabricas/${f.id}`}>
          Ver
        </Link>
      ),
    },
  ]

  return (
    <Table
      variant="cards"
      gridTemplate="minmax(0,2fr) 90px 150px minmax(0,1fr) 120px 80px"
      rowClassName={(f) => cn(`table__row--${toneByStatus(f.active)}`)}
      // Tocar la fila abre el detalle, igual que "Ver".
      rowHref={(f) => `/catalogos/fabricas/${f.id}`}
      columns={columns}
      data={factories}
      rowKey={(f) => f.id}
      emptyState={emptyState}
      footer={footer}
    />
  )
}
