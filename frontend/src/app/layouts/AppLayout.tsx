import { Fragment, useEffect, useMemo, useState, type ComponentType } from 'react'
import { Outlet, Link, useLocation } from 'react-router'
import { UserMenu } from '@/app/layouts/UserMenu'
import { BreadcrumbContext } from '@/app/providers/BreadcrumbContext'
import { UnsavedChangesContext } from '@/app/providers/UnsavedChangesContext'
import { useSession } from '@/app/providers/SessionContext'
import { PANELS, canOpen, panelOf, visibleItems, type Panel } from '@/features/catalogs/panels'
import { cn } from '@/shared/lib/cn'
import logoBlanco from '@/assets/logo-castro-white.png'
import logoMarino from '@/assets/logo-castro-navy.png'

/**
 * ============================================================
 * AppLayout — el marco de toda la app
 * ============================================================
 *
 * QUÉ CAMBIÓ EN EL REDISEÑO
 * El árbol de la página (aside + main + Outlet) y las rutas son los
 * mismos. Lo que se agregó es el manejo del menú:
 *   - en escritorio, la barra se puede colapsar a un riel de íconos;
 *   - en celular, la barra es un cajón que entra desde la izquierda;
 *   - los ítems ahora salen de un array y llevan ícono.
 * Nada de esto toca datos ni navegación: sólo estado local de la UI.
 *
 * DOS ESTADOS, NO UNO
 * `collapsed` y `drawerOpen` son cosas distintas a propósito, porque
 * el gesto es distinto: en escritorio la barra se achica y el
 * contenido se corre; en celular la barra entra por encima del
 * contenido y se cierra sola al navegar.
 */

/**
 * El menú va agrupado y cada ítem es un panel de tarjetas, no un
 * listado: "Clientes" lleva a Encargados, Fábricas y Rubros; "Gestión",
 * a Proveedores. Un listado marca en el menú el panel del que cuelga.
 * Un ítem que no es un panel (Cotizaciones › Solicitudes y Cotizaciones) lleva directo a
 * su listado: se ve si los roles lo pueden abrir y queda marcado en sus
 * pantallas de abajo.
 */
type NavItem = { to: string; label: string; icon: ComponentType; panel?: Panel }

const panelItem = (panel: Panel, icon: ComponentType): NavItem => ({ to: panel.to, label: panel.label, icon, panel })

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Cotizaciones',
    items: [
      { to: '/solicitudes', label: 'Solicitudes', icon: IconSolicitud },
      { to: '/cotizaciones', label: 'Cotizaciones', icon: IconCotizacion },
    ],
  },
  {
    // Órdenes de trabajo (CU-19): el Jefe de Taller y el ERP.
    label: 'Taller',
    items: [{ to: '/ordenes-de-trabajo', label: 'Órdenes de trabajo', icon: IconOrdenTrabajo }],
  },
  {
    label: 'Catálogos',
    items: [panelItem(PANELS.clientes, IconFabrica), panelItem(PANELS.gestion, IconEngranaje)],
  },
  {
    label: 'Administración',
    items: [panelItem(PANELS.administracion, IconEscudo)],
  },
]

const isUnder = (pathname: string, base: string) => pathname === base || pathname.startsWith(base + '/')

/** El ítem del menú que no es un panel y del que cuelga la URL. */
function linkItemOf(pathname: string): NavItem | undefined {
  return NAV_GROUPS.flatMap((group) => group.items).find((item) => !item.panel && isUnder(pathname, item.to))
}

/** Los listados con el formato del Sprint 4 del prototipo. */
const STYLED_LISTS = ['/ordenes-de-trabajo', '/solicitudes', '/cotizaciones']

/**
 * Los modificadores del `main` del prototipo (Sprint 4): `main--lista` da el
 * formato de los listados (N.º en azul, estado en color, fila que se marca al
 * pasar el mouse) y `main--legible`, texto más grande y oscuro. Los llevan las
 * órdenes de trabajo (CU-19), las solicitudes (CU-67; el alta no) y el listado
 * de cotizaciones (CU-15).
 */
function mainModifiers(pathname: string): string | undefined {
  if (STYLED_LISTS.includes(pathname)) return 'main--lista main--legible'
  if (pathname.startsWith('/ordenes-de-trabajo/')) return 'main--legible'
  if (/^\/solicitudes\/\d+$/.test(pathname)) return 'main--legible'
  return undefined
}

/** Un tramo de la miga de pan. Con `to` es un enlace. */
type Crumb = { label: string; to?: string }

/**
 * La miga de pan sale de la URL, como en el prototipo:
 *   panel    → CATÁLOGOS / CLIENTES (o ADMINISTRACIÓN / ADMINISTRACIÓN)
 *   listado  → CLIENTES / ENCARGADOS
 *   alta     → CLIENTES / ENCARGADOS / NUEVO
 *   detalle  → CLIENTES / ENCARGADOS / Laura Gómez
 * El nombre del detalle lo publica la pantalla (useCrumbTitle).
 */
function breadcrumb(pathname: string, title: string | null, allowed: boolean): Crumb[] {
  if (pathname === '/') return [{ label: 'Sistema' }, { label: 'Inicio' }]
  if (!allowed) return [{ label: 'Sistema' }, { label: 'Acceso denegado' }]
  // Cotizar (CU-14) no cuelga de un panel: como en el prototipo, va bajo el
  // grupo Cotizaciones, en Solicitudes (datos generales) o en Cotizaciones
  // (carga del borrador). El último tramo lo publica la pantalla.
  if (pathname.startsWith('/cotizar/')) {
    const section = pathname.startsWith('/cotizar/borrador/')
      ? { label: 'Cotizaciones', to: '/cotizaciones' }
      : { label: 'Solicitudes', to: '/solicitudes' }
    return [{ label: 'Cotizaciones' }, section, ...(title ? [{ label: title }] : [])]
  }
  // La orden de compra de una cotización (CU-23) va bajo Cotizaciones, como
  // la carga del borrador. El último tramo ("COT-x · Orden de compra") lo
  // publica la pantalla.
  if (/^\/cotizaciones\/[^/]+\/orden-de-compra$/.test(pathname)) {
    return [{ label: 'Cotizaciones' }, { label: 'Cotizaciones', to: '/cotizaciones' }, ...(title ? [{ label: title }] : [])]
  }

  // Un listado que cuelga del menú directo: COTIZACIONES / SOLICITUDES, y
  // su alta SOLICITUDES / REGISTRAR, como el prototipo.
  const link = linkItemOf(pathname)
  if (link) {
    const group = NAV_GROUPS.find((g) => g.items.includes(link))
    if (pathname === link.to) return [{ label: group?.label ?? '' }, { label: link.label }]
    return [{ label: link.label, to: link.to }, { label: pathname.endsWith('/nueva') ? 'Registrar' : (title ?? '') }]
  }

  const panel = panelOf(pathname)
  if (!panel) return [{ label: 'Sistema' }, { label: 'Página no encontrada' }]
  if (pathname === panel.to) {
    // El primer tramo es el grupo del menú: Catálogos o Administración.
    const group = NAV_GROUPS.find((g) => g.items.some((i) => i.panel === panel))
    return [{ label: group?.label ?? 'Catálogos' }, { label: panel.label }]
  }

  const item = panel.items.find((i) => pathname === i.to || pathname.startsWith(i.to + '/'))
  if (!item || pathname === item.to) return [{ label: panel.label }, { label: item?.label ?? '' }]

  const last = pathname.endsWith('/nuevo') ? 'Nuevo' : title
  return [
    { label: panel.label },
    { label: item.label, to: item.to },
    ...(last ? [{ label: last }] : []),
  ]
}

export function AppLayout() {
  const { pathname } = useLocation()
  const activePanel = panelOf(pathname)

  /** El menú sólo muestra los paneles con alguna tarjeta para los roles (CU-53). */
  const roles = useSession().user?.roles ?? []
  const navGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      item.panel ? visibleItems(item.panel, roles).length > 0 : canOpen(item.to, roles),
    ),
  })).filter((group) => group.items.length > 0)

  /** Nombre del registro abierto, para la miga de pan (ver BreadcrumbContext). */
  const [crumbTitle, setCrumbTitle] = useState<string | null>(null)
  const crumbs = breadcrumb(pathname, crumbTitle, canOpen(pathname, roles))

  /** ¿La pantalla abierta tiene datos sin guardar? La publica useUnsavedChanges(). */
  const [dirty, setDirty] = useState(false)
  const unsaved = useMemo(() => ({ setDirty }), [])

  /** Escritorio: barra ancha o riel de íconos. */
  const [collapsed, setCollapsed] = useState(false)
  /** Celular: cajón abierto o cerrado. */
  const [drawerOpen, setDrawerOpen] = useState(false)

  /* Al navegar el cajón se cierra solo (ver el onClick de los
     Link del menú más abajo). Se hace en el evento y no en un useEffect
     sobre `pathname` porque llamar a setState dentro de un efecto
     dispara un render en cascada, y el lint del proyecto lo marca
     como error (react-hooks/set-state-in-effect). */

  /* Al cruzar el corte de 900px el cajón se cierra. Si no, quedaba
     abierto "de fondo" al agrandar la ventana y reaparecía abierto al
     volver a achicarla. El setState va en el callback del evento, no en
     el cuerpo del efecto, así que no choca con set-state-in-effect.
     El 901 tiene que coincidir con el max-width: 900px de styles.css. */
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 901px)')
    const onChange = () => setDrawerOpen(false)
    desktop.addEventListener('change', onChange)
    return () => desktop.removeEventListener('change', onChange)
  }, [])

  /** Escape cierra el cajón: gratis y esperable. */
  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  const sidebarClass = [
    'sidebar',
    collapsed && 'sidebar--collapsed',
    drawerOpen && 'sidebar--open',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="app">
      <aside className={sidebarClass}>
        {/* Marca. Colapsada, el CSS esconde el logo y el botón de tres
            líneas ocupa su lugar. Se renderiza siempre (y no con
            `!collapsed &&`) porque `collapsed` sobrevive al achicar la
            ventana: en el cajón de celular, que nunca se colapsa, la
            marca desaparecía. */}
        <div className="sidebar__brand">
          <img className="sidebar__logo" src={logoBlanco} alt="Castro Tornería S.R.L." />
          <button
            type="button"
            className="sidebar__burger"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Abrir el menú' : 'Achicar el menú'}
            aria-expanded={!collapsed}
          >
            <span />
            <span />
            <span />
          </button>
        </div>

        <nav className="sidebar__nav">
          {navGroups.map((group) => (
            <div key={group.label} className="sidebar__section">
              <span className="sidebar__section-label">{group.label}</span>
              <ul className="sidebar__list">
                {group.items.map(({ to, label, panel, icon: Icon }) => {
                  const active = panel ? activePanel === panel : isUnder(pathname, to)
                  return (
                  <li key={to}>
                    <Link
                      to={to}
                      /* El title es lo que queda cuando la barra está
                         colapsada y sólo se ve el ícono. */
                      title={label}
                      /* En celular, entrar a una sección cierra el
                         cajón; en escritorio no hay cajón abierto, así
                         que esto no hace nada. */
                      onClick={() => setDrawerOpen(false)}
                      /* Activo también dentro de sus listados: en
                         Encargados queda marcado "Clientes". */
                      aria-current={active ? 'page' : undefined}
                      className={cn('sidebar__link', active && 'sidebar__link--active')}
                    >
                      <Icon />
                      {/* El span es necesario: el CSS lo esconde en modo
                          riel sin tocar el ícono. */}
                      <span className="sidebar__link-text">{label}</span>
                    </Link>
                  </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <span className="sidebar__tagline">
          Transformando metales con precisión desde 1977.
        </span>
      </aside>

      {/* Fondo oscurecido del cajón. Sólo existe en celular y sólo
          cuando está abierto; tocarlo cierra. Es un <button> y no un
          <div> para que también se pueda cerrar con teclado. */}
      {drawerOpen && (
        <button
          type="button"
          className="app__backdrop"
          aria-label="Cerrar el menú"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <div className={cn('main', mainModifiers(pathname))}>
        <header className="topbar">
          {/* Escritorio: dónde estás. Celular: el CSS lo esconde y muestra
              el logo, porque ahí el menú (y su logo) está guardado. */}
          <nav className="topbar__breadcrumb" aria-label="Estás en">
            {crumbs.map((crumb, i) => {
              const last = i === crumbs.length - 1
              return (
                <Fragment key={i}>
                  {i > 0 && <span aria-hidden="true">/</span>}
                  {crumb.to ? (
                    <Link to={crumb.to} className="topbar__breadcrumb-link">{crumb.label}</Link>
                  ) : (
                    <span className={last ? 'topbar__breadcrumb-item--current' : undefined}>{crumb.label}</span>
                  )}
                </Fragment>
              )
            })}
          </nav>
          <img className="topbar__logo" src={logoMarino} alt="Castro Tornería S.R.L." />
          {/* Menú de usuario: el único lugar del sistema con "Cerrar sesión" (CU-52). */}
          <UserMenu dirty={dirty} />
          {/* Este botón sólo se ve en celular (display:none arriba de
              900px). El de escritorio vive dentro de la barra lateral. */}
          <button
            type="button"
            className="topbar__burger"
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir el menú"
          >
            <span />
            <span />
            <span />
          </button>
        </header>

        <div className="content">
          <BreadcrumbContext.Provider value={setCrumbTitle}>
            <UnsavedChangesContext.Provider value={unsaved}>
              <Outlet />
            </UnsavedChangesContext.Provider>
          </BreadcrumbContext.Provider>
        </div>
      </div>
    </div>
  )
}


/* ---- Íconos ----
   Inline y con stroke="currentColor" para que tomen el color del
   estado (claro normal, azul en el activo) sin CSS extra. Están
   declarados con `function` (no const) para poder referenciarlos
   desde NAV_GROUPS, que está más arriba en el archivo. Son los mismos
   trazos del prototipo: Clientes usa la fábrica; Gestión, el engranaje. */

function IconFabrica() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 17V8.5l4.5 3V8.5l4.5 3V5h5v12z" />
    </svg>
  )
}

/** El ícono de solicitud del prototipo (`IC.sol`). */
function IconSolicitud() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 3h6v2.5H7zM5.5 4.2H4v13.3h12V4.2h-1.5M7 9.5h6M7 12.5h6M7 15.5h3.5" />
    </svg>
  )
}

function IconOrdenTrabajo() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 3.5h12v13H4zM7 7h6M7 10h6M7 13h3.5M13.5 12.5l1 1 2-2.5" />
    </svg>
  )
}

function IconEscudo() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2.5l6 2.5v4.5c0 3.6-2.6 6.3-6 7.5-3.4-1.2-6-3.9-6-7.5V5z" />
    </svg>
  )
}

function IconEngranaje() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 7a3 3 0 1 1 0 6a3 3 0 1 1 0-6M10 2.5V5M10 15v2.5M2.5 10H5M15 10h2.5M4.7 4.7l1.8 1.8M13.5 13.5l1.8 1.8M4.7 15.3l1.8-1.8M13.5 6.5l1.8-1.8" />
    </svg>
  )
}

function IconCotizacion() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 2.5h7l3.5 3.5v11.5H5zM12 2.5V6h3.5M8 11.5l1.8 1.8L13 10" />
    </svg>
  )
}
