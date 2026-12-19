import type { CSSProperties } from 'react'
import { GlassSurface } from '../GlassSurface'
import { useControllableState } from '../../hooks/useControllableState'
import { cx } from '../../lib/utils'
import { useGlassLocale } from '../../locale/LocaleProvider'

export interface GlassPaginationProps {
  /** Total number of items. */
  total: number
  pageSize?: number
  current?: number
  defaultCurrent?: number
  onChange?: (page: number) => void
  /** Show "N total" text. */
  showTotal?: boolean
  /** Page buttons on each side of the current one. */
  siblings?: number
  className?: string
  style?: CSSProperties
}

function PageArrow({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === 'left' ? 'M9.75 3.25 5 8l4.75 4.75' : 'M6.25 3.25 11 8l-4.75 4.75'} />
    </svg>
  )
}

/** Page numbers to show, with `'…'` where pages are skipped. */
export function pageRange(current: number, count: number, siblings = 1): Array<number | '…'> {
  siblings = Math.max(0, Math.floor(siblings))
  const slots = siblings * 2 + 5
  if (count <= slots) return Array.from({ length: count }, (_, i) => i + 1)
  const left = Math.max(current - siblings, 2)
  const right = Math.min(current + siblings, count - 1)
  const showLeftDots = left > 3
  const showRightDots = right < count - 2
  if (!showLeftDots) {
    const end = 3 + siblings * 2
    return [...Array.from({ length: end }, (_, i) => i + 1), '…', count]
  }
  if (!showRightDots) {
    const start = count - (2 + siblings * 2)
    return [1, '…', ...Array.from({ length: count - start + 1 }, (_, i) => start + i)]
  }
  return [1, '…', ...Array.from({ length: right - left + 1 }, (_, i) => left + i), '…', count]
}

export function GlassPagination({
  total,
  pageSize = 10,
  current,
  defaultCurrent = 1,
  onChange,
  showTotal,
  siblings = 1,
  className,
  style,
}: GlassPaginationProps) {
  const locale = useGlassLocale()
  const count = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
  const [requested, setPage] = useControllableState(current, defaultCurrent, onChange)
  const page = Math.max(1, Math.min(requested, count))
  const go = (p: number) => {
    const next = Math.min(count, Math.max(1, p))
    if (next !== page) setPage(next)
  }

  return (
    <div className={cx('lg-pagination', className)} style={style}>
      <GlassSurface
        as="nav"
        aria-label={locale.pagination.label}
        radius={999}
        blur={10}
        refraction={16}
        className="lg-pagination__bar"
      >
        <button
          type="button"
          className="lg-page lg-page--nav"
          aria-label={locale.pagination.prev}
          disabled={page <= 1}
          onClick={() => go(page - 1)}
        >
          <PageArrow direction="left" />
        </button>
        {pageRange(page, count, siblings).map((p, i) =>
          p === '…' ? (
            <span key={`dots-${i}`} className="lg-page lg-page--dots" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              className={cx('lg-page', p === page && 'lg-page--active')}
              aria-label={locale.pagination.page(p)}
              aria-current={p === page ? 'page' : undefined}
              onClick={() => go(p)}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          className="lg-page lg-page--nav"
          aria-label={locale.pagination.next}
          disabled={page >= count}
          onClick={() => go(page + 1)}
        >
          <PageArrow direction="right" />
        </button>
      </GlassSurface>
      {showTotal && <span className="lg-pagination__total">{locale.pagination.total(total)}</span>}
    </div>
  )
}
