import { Link, useNavigate } from 'react-router'
import { useToast } from '@/app/providers/ToastContext'
import { usePartHistory, type PartHistoryGroup, type PartHistoryQuotation } from '@/features/parts'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { Button, StatusBadge, Table, ValueOrDash } from '@/shared/components/ui'
import type { Column } from '@/shared/components/ui'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import { formatArs } from '@/shared/lib/money'
import fotoCnc from '@/assets/foto-cnc.webp'
import { formatAmount, formatDate, formatPercentage, partLabel, QUOTATION_STATUS } from '../utils/format'
import { historyCount } from '../utils/partHistory'

interface PartHistoryProps {
  factoryId: string
  /** "OxyCAM": la fábrica de la solicitud. */
  factoryName: string
  /** El número de plano o el código interno que se consulta. */
  query: string
  /** Vuelve a la carga del ítem, con lo ya ingresado. */
  onBack: () => void
  /** La URL de la carga del ítem: es el destino del enlace "Volver" (se atiende con `onBack`). */
  backTo: string
  /** A dónde lleva "Ver": el detalle de solo lectura de esa cotización. */
  viewPath: (quotationId: number) => string
  /**
   * "Usar como base" (CU-17): solo al dar de alta un ítem del primer nivel, y en
   * las filas que son ítems (un componente no se usa como base). Sin él, el
   * historial es de solo lectura.
   */
  onUseAsBase?: (quotationId: number, itemId: number) => void
}

/** El título de la tarjeta de una pieza: "P-450 rev. B · variante · con chaveta" (prototipo, `pzLabel`). */
const groupTitle = (group: PartHistoryGroup) =>
  partLabel(group.part) + (group.part.variant ? ` · ${group.part.variant}` : '')

const cotizaciones = (count: number) => (count === 1 ? '1 cotización' : `${count} cotizaciones`)

/**
 * CU-16 Consultar historial de cotizaciones de una pieza: las cotizaciones
 * emitidas (vigentes o no) de un plano en la fábrica de la solicitud, con todas
 * sus revisiones y variantes, una tarjeta por pieza. Desde acá se vuelve a la
 * carga del ítem, se abre el detalle de una cotización o, en el alta de un
 * ítem, se la usa como base (CU-17).
 */
export function PartHistory({ factoryId, factoryName, query, onBack, backTo, viewPath, onUseAsBase }: PartHistoryProps) {
  const showToast = useToast()
  const navigate = useNavigate()
  const { data, isPending, error, refetch } = usePartHistory(factoryId, query)

  const columns: Column<PartHistoryQuotation>[] = [
    { header: 'Fecha', render: (q) => <span className="table__cell--mono">{formatDate(q.quotedAt)}</span> },
    {
      header: 'Cotización',
      render: (q) => (
        <span className="quotation-item">
          <b className="table__cell--mono">{q.quotationCode}</b>
          <span className="quotation-item__detail">{QUOTATION_STATUS[q.quotationStatus].label}</span>
        </span>
      ),
    },
    {
      header: 'Ítem',
      render: (q) => (
        <span className="quotation-item">
          <StatusBadge tone={q.awarded ? 'verde' : 'neutral'}>{q.awarded ? 'Adjudicado' : 'No adjudicado'}</StatusBadge>
          <span className="quotation-item__detail">
            {/* Un componente no tiene precio: queda el guion. */}
            {q.unitPrice === null ? '—' : `${formatAmount(q.currency, q.unitPrice)} c/u`} · {q.quantity} u.
          </span>
        </span>
      ),
    },
    { header: 'Dólar', render: (q) => <span className="table__cell--mono">{formatArs(q.exchangeRate)}</span> },
    {
      header: 'Desvío de costo',
      render: (q) =>
        q.costDeviation === null ? (
          <span className="table__cell--vacio" title="El trabajo no se realizó o no está finalizado">
            Sin desvío
          </span>
        ) : (
          <span className="table__cell--mono" title="Trabajo finalizado con desvío de costo">
            {q.costDeviation > 0 ? '+' : ''}
            {formatPercentage(q.costDeviation)}
          </span>
        ),
    },
    {
      header: 'Observaciones',
      render: (q) => <ValueOrDash value={q.notes} />,
    },
    {
      header: '',
      align: 'center',
      cellClassName: 'table__cell--fin',
      render: (q) => (
        <span className="history-actions">
          <button
            type="button"
            className="history-ver"
            title="Ver el detalle de la cotización"
            onClick={() => void navigate(viewPath(q.quotationId))}
          >
            Ver
          </button>
          {q.workOrderId !== null && (
            // La hoja de ruta se incorpora más adelante (D-104): por ahora solo se informa.
            <button
              type="button"
              className="history-futuro"
              title="Hoja de ruta: se incorpora más adelante"
              onClick={() =>
                showToast('info', 'La hoja de ruta todavía no está disponible: se incorpora más adelante.')
              }
            >
              Hoja de ruta
            </button>
          )}
          {onUseAsBase && !q.isComponent && (
            <Button onClick={() => onUseAsBase(q.quotationId, q.itemId)}>Usar como base</Button>
          )}
        </span>
      ),
    },
  ]

  const groups = data?.items ?? []
  const title = `Historial de ${groups[0]?.part.drawingNumber ?? groups[0]?.part.internalCode ?? query}`
  const total = data ? historyCount(data) : 0

  let body
  if (error) {
    body = (
      <EmptyState
        card
        kind="error"
        title="No se pudo cargar el historial."
        action={<Button onClick={() => refetch()}>Reintentar</Button>}
      >
        {isApiError(error) ? error.message : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  } else if (isPending) {
    body = (
      <div className="empty-state">
        <p className="empty-state__text">Cargando el historial…</p>
      </div>
    )
  } else {
    const empty =
      total === 0 ? (
      <EmptyState
        card
        kind="no-results"
        title={`No hay cotizaciones anteriores de ${query} en ${factoryName}.`}
        action={
          <Button variant="secondary" onClick={onBack}>
            Volver a la carga del ítem
          </Button>
        }
      >
        Seguí con la carga del ítem sin base: no se cambió nada.
      </EmptyState>
      ) : null
    // Sin cotizaciones se avisa y, si la fábrica tiene piezas con ese plano, igual se ven sus tarjetas (prototipo).
    body = (
      <>
        {empty}
        {groups.map((group) => (
      <section key={group.part.id} className="card history-group">
        <div className="history-group__head">
          <h2 className="history-group__title">{groupTitle(group)}</h2>
          <span className="history-group__name">
            {group.part.name} · {cotizaciones(group.quotations.length)}
          </span>
        </div>
        {group.quotations.length === 0 ? (
          <p className="field__value field__value--muted">Esta pieza no tiene cotizaciones emitidas.</p>
        ) : (
          <Table
            columns={columns}
            data={group.quotations}
            rowKey={(q) => `${q.quotationId}-${q.itemId}-${q.isComponent ? 'c' : 'i'}`}
          />
        )}
      </section>
        ))}
      </>
    )
  }

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoCnc)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <Link
              to={backTo}
              className="back-link"
              onClick={(event) => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                onBack()
              }}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Volver a la carga del ítem
            </Link>
            <div>
              <h1 className="page-header__title">{title}</h1>
              <p className="page-header__subtitle">
                {factoryName} · todas las revisiones y variantes · sólo cotizaciones emitidas, vigentes o no
              </p>
            </div>
          </div>
        </div>
      </div>
      {body}
    </>
  )
}
