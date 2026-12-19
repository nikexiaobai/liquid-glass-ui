import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

const base = (size: number, props: SVGProps<SVGSVGElement>) => ({
  width: size,
  height: size,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...props,
})

export const CloseIcon = ({ size = 12, ...p }: IconProps) => (
  <svg {...base(size, p)}>
    <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
  </svg>
)

export const CheckIcon = ({ size = 12, ...p }: IconProps) => (
  <svg {...base(size, p)} strokeWidth={2.2}>
    <path d="M3 8.5l3.2 3.2L13 4.8" />
  </svg>
)

export const MinusIcon = ({ size = 12, ...p }: IconProps) => (
  <svg {...base(size, p)} strokeWidth={2.2}>
    <path d="M3.5 8h9" />
  </svg>
)

export const PlusIcon = ({ size = 12, ...p }: IconProps) => (
  <svg {...base(size, p)} strokeWidth={2.2}>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
)

export const ChevronIcon = ({
  size = 12,
  direction = 'down',
  ...p
}: IconProps & { direction?: 'up' | 'down' | 'left' | 'right' }) => {
  const rotate = { down: 0, left: 90, up: 180, right: 270 }[direction]
  return (
    <svg {...base(size, p)} style={{ transform: `rotate(${rotate}deg)`, ...p.style }}>
      <path d="M4 6l4 4 4-4" />
    </svg>
  )
}

export type StatusType = 'info' | 'success' | 'warning' | 'error'

export const StatusIcon = ({ type, size = 18 }: { type: StatusType; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="10" cy="10" r="9" fill="currentColor" />
    {type === 'success' && (
      <path
        d="M6 10.4l2.6 2.6L14 7.6"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
    {type === 'error' && (
      <path d="M7 7l6 6M13 7l-6 6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    )}
    {(type === 'warning' || type === 'info') && (
      <g fill="#fff">
        {type === 'warning' ? (
          <>
            <rect x="9" y="5" width="2" height="6.5" rx="1" />
            <circle cx="10" cy="14.2" r="1.2" />
          </>
        ) : (
          <>
            <circle cx="10" cy="5.8" r="1.2" />
            <rect x="9" y="8.5" width="2" height="6.5" rx="1" />
          </>
        )}
      </g>
    )}
  </svg>
)
