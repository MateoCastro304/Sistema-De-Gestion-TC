import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { BackLink } from './BackLink'

interface PageHeroProps {
  /** Rótulo chico arriba del título, p. ej. "Catálogo de". */
  eyebrow: string
  /** Última palabra del rótulo, resaltada en azul claro: "proveedores". */
  accent?: string
  title: string
  /** Foto del taller que va a la derecha (un import de imagen). */
  photo: string
  /**
   * Encuadre de la foto (background-position). Cada foto tiene el suyo;
   * sin esto va a 65% del ancho, centrada en el alto.
   */
  photoPosition?: string
  /**
   * El panel del que cuelga el listado: muestra "← Volver" arriba del rótulo.
   * Vuelve a la pantalla anterior; a este panel, si se abrió la URL directo.
   */
  back?: string
  /**
   * `panel`: la cabecera de un panel de tarjetas. No lleva la barra de
   * herramientas montada abajo, así que no le deja ese lugar.
   */
  variant?: 'list' | 'panel'
  /** Bajada opcional debajo del título. */
  children?: ReactNode
}

/**
 * Cabecera de un catálogo: panel marino con trama de puntos y una foto
 * del taller a la derecha que se funde hacia el marino.
 *
 * La foto viaja al CSS como la custom property `--hero-foto`: así el
 * degradado, el recorte y la versión de celular viven en styles.css y
 * acá no hay estilos en línea más que ese dato.
 */
export function PageHero({
  eyebrow,
  accent,
  title,
  photo,
  photoPosition,
  back,
  variant = 'list',
  children,
}: PageHeroProps) {
  const style = {
    '--hero-foto': `url(${photo})`,
    ...(photoPosition && { '--hero-pos': photoPosition }),
  } as CSSProperties

  return (
    <div className={cn('page-header page-header--hero', variant === 'panel' && 'page-header--panel')} style={style}>
      {back && <BackLink fallback={back} />}
      <span className="page-header__eyebrow">
        {eyebrow}
        {accent && <span className="page-header__eyebrow-accent"> {accent}</span>}
      </span>
      <span className="page-header__line" aria-hidden="true" />
      <h1 className="page-header__title">{title}</h1>
      {children && <p className="page-header__subtitle">{children}</p>}
    </div>
  )
}
