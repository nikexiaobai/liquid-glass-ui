import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Clock,
  Cloud,
  Copy,
  Download,
  Edit,
  Eye,
  File,
  Folder,
  Globe,
  Heart,
  Home,
  Image,
  Info,
  Layers,
  Mail,
  Menu,
  Minus,
  Moon,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share,
  Star,
  Sun,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { GlassButton } from '../GlassButton'
import { cx } from '../../lib/utils'

type IconShape = React.ComponentType<React.SVGProps<SVGSVGElement> & { size?: string | number }>
export type GlassIconName =
  | 'ArrowDown'
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'ArrowUp'
  | 'Bell'
  | 'Calendar'
  | 'Check'
  | 'ChevronDown'
  | 'ChevronRight'
  | 'CircleAlert'
  | 'CircleCheck'
  | 'CircleHelp'
  | 'Clock'
  | 'Cloud'
  | 'Copy'
  | 'Download'
  | 'Edit'
  | 'Eye'
  | 'File'
  | 'Folder'
  | 'Globe'
  | 'Heart'
  | 'Home'
  | 'Image'
  | 'Info'
  | 'Layers'
  | 'Mail'
  | 'Menu'
  | 'Minus'
  | 'Moon'
  | 'MoreHorizontal'
  | 'Plus'
  | 'RefreshCw'
  | 'Search'
  | 'Settings'
  | 'Share'
  | 'Star'
  | 'Sun'
  | 'Trash2'
  | 'Upload'
  | 'User'
  | 'X'
export const glassIcons: Record<GlassIconName, IconShape> = {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Clock,
  Cloud,
  Copy,
  Download,
  Edit,
  Eye,
  File,
  Folder,
  Globe,
  Heart,
  Home,
  Image,
  Info,
  Layers,
  Mail,
  Menu,
  Minus,
  Moon,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share,
  Star,
  Sun,
  Trash2,
  Upload,
  User,
  X,
}
export interface GlassIconProps {
  name?: GlassIconName
  children?: ReactNode
  size?: number | string
  color?: string
  strokeWidth?: number
  spin?: boolean
  label?: string
  className?: string
  style?: CSSProperties
}

export function GlassIcon({
  name,
  children,
  size = '1em',
  color,
  strokeWidth = 1.8,
  spin,
  label,
  className,
  style,
}: GlassIconProps) {
  const Icon = name ? glassIcons[name] : undefined
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label || undefined}
      className={cx('lg-icon', spin && 'lg-icon--spin', className)}
      style={{ width: size, height: size, color, ...style }}
    >
      {Icon ? <Icon size="100%" strokeWidth={strokeWidth} /> : children}
    </span>
  )
}

export interface GlassTypographyProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType
  tone?: 'default' | 'secondary' | 'success' | 'warning' | 'danger'
  ellipsis?: boolean | number
  copyable?: boolean | string
  editable?: boolean
  onEdit?: (text: string) => void
  strong?: boolean
  code?: boolean
}

export function GlassTypography({
  as: Tag = 'span',
  tone = 'default',
  ellipsis,
  copyable,
  editable,
  onEdit,
  strong,
  code,
  className,
  children,
  style,
  ...rest
}: GlassTypographyProps) {
  const m = useGlassMessages()
  const [copy, setCopy] = useState(false)
  const [changed, setChanged] = useState<string>()
  const [editing, setEditing] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const content = useRef<HTMLSpanElement>(null)
  const cancelled = useRef(false)
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => setChanged(undefined), [children])
  const text = changed ?? children
  const doCopy = async () => {
    const value = typeof copyable === 'string' ? copyable : (content.current?.textContent ?? '')
    try {
      await navigator.clipboard.writeText(value)
      setCopy(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopy(false), 1800)
    } catch {
      const range = document.createRange()
      if (content.current) {
        range.selectNodeContents(content.current)
        window.getSelection()?.removeAllRanges()
        window.getSelection()?.addRange(range)
      }
    }
  }
  return (
    <Tag
      {...rest}
      className={cx('lg-typography', `lg-type--${tone}`, className)}
      style={{ fontWeight: strong ? 650 : undefined, ...style }}
    >
      {editing ? (
        <input
          autoFocus
          className="lg-text-control"
          defaultValue={String(text ?? '')}
          aria-label={m.edit}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              e.preventDefault()
              cancelled.current = true
              e.currentTarget.blur()
            }
          }}
          onBlur={(e) => {
            if (!cancelled.current) {
              setChanged(e.target.value)
              onEdit?.(e.target.value)
            }
            setEditing(false)
          }}
        />
      ) : (
        <span
          ref={content}
          style={
            ellipsis
              ? {
                  display: '-webkit-box',
                  WebkitLineClamp: typeof ellipsis === 'number' ? ellipsis : 1,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }
              : undefined
          }
        >
          {code ? <code>{text}</code> : text}
        </span>
      )}
      {editable && !editing && (
        <button
          type="button"
          className="lg-plain"
          aria-label={m.edit}
          onClick={() => {
            cancelled.current = false
            setEditing(true)
          }}
        >
          <Edit size={15} />
        </button>
      )}
      {copyable && (
        <button type="button" className="lg-plain" aria-label={copy ? m.copied : m.copy} onClick={doCopy}>
          {copy ? <Check size={15} /> : <Copy size={15} />}
        </button>
      )}
    </Tag>
  )
}

export interface GlassFloatButtonProps {
  icon?: ReactNode
  label?: string
  description?: ReactNode
  backTop?: boolean
  visibilityHeight?: number
  onClick?: () => void
  position?: 'fixed' | 'absolute' | 'static'
  offset?: number
  className?: string
  style?: CSSProperties
}

export function GlassFloatButton({
  icon,
  label,
  description,
  backTop,
  visibilityHeight = 400,
  onClick,
  position = 'fixed',
  offset = 24,
  className,
  style,
}: GlassFloatButtonProps) {
  const m = useGlassMessages()
  const [shown, setShown] = useState(!backTop)
  useEffect(() => {
    if (!backTop) {
      setShown(true)
      return
    }
    const sync = () => setShown(window.scrollY >= visibilityHeight)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [backTop, visibilityHeight])
  return shown ? (
    <GlassButton
      className={cx('lg-float-button', className)}
      variant="tinted"
      size="lg"
      iconOnly={!description}
      aria-label={label ?? (backTop ? m.toTop : typeof description === 'string' ? description : m.add)}
      style={{ position, bottom: offset, insetInlineEnd: offset, zIndex: 90, ...style }}
      onClick={() => {
        if (backTop)
          window.scrollTo({
            top: 0,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
          })
        onClick?.()
      }}
    >
      {icon ?? (backTop ? <ArrowUp /> : <Plus />)}
      {description}
    </GlassButton>
  ) : null
}
