import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { CloudUpload, File, RefreshCw, X } from 'lucide-react'
import { useGlassMessages } from '../../locale/LocaleProvider'
import { useDisabled } from '../../config/GlassConfigProvider'
import { GlassButton } from '../GlassButton'
import { cx } from '../../lib/utils'

export interface GlassUploadFile<T = unknown> {
  uid: string
  name: string
  file?: File
  status: 'ready' | 'uploading' | 'done' | 'error'
  percent?: number
  response?: T
  error?: string
}
export interface GlassUploadRequest {
  file: File
  signal: AbortSignal
  onProgress: (percent: number) => void
}
export interface GlassUploadProps<T = unknown> {
  id?: string
  /** File-selection mode is local only unless action or customRequest is set. */
  action?: string
  name?: string
  headers?: Record<string, string>
  data?: Record<string, string | Blob>
  withCredentials?: boolean
  customRequest?: (request: GlassUploadRequest) => Promise<T>
  beforeUpload?: (file: File) => boolean | Promise<boolean>
  onReject?: (file: File, reason: string) => void
  onRemove?: (file: GlassUploadFile<T>) => boolean | void
  value?: GlassUploadFile<T>[]
  defaultValue?: GlassUploadFile<T>[]
  onChange?: (files: GlassUploadFile<T>[]) => void
  onSuccess?: (response: T, file: File) => void
  onError?: (error: Error, file: File) => void
  multiple?: boolean
  accept?: string
  maxCount?: number
  /** Maximum bytes per file. */
  maxSize?: number
  drag?: boolean
  disabled?: boolean
  children?: ReactNode
  className?: string
  style?: CSSProperties
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  onBlur?: () => void
}

function accepts(file: File, accept?: string) {
  if (!accept?.trim()) return true
  return accept.split(',').some((token) => {
    const ext = token.trim().toLowerCase()
    if (ext === '*/*' || ext === '*') return true
    if (ext.startsWith('.')) return file.name.toLowerCase().endsWith(ext)
    if (ext.endsWith('/*')) return file.type.toLowerCase().startsWith(ext.slice(0, -1))
    return ext === file.type.toLowerCase()
  })
}

function post<T>(
  { file, signal, onProgress }: GlassUploadRequest,
  opts: GlassUploadProps<T>,
  networkError: string,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const req = new XMLHttpRequest()
    const body = new FormData()
    for (const [key, value] of Object.entries(opts.data ?? {})) body.append(key, value)
    body.append(opts.name ?? 'file', file)
    req.open('POST', opts.action!)
    req.withCredentials = !!opts.withCredentials
    for (const [key, value] of Object.entries(opts.headers ?? {})) req.setRequestHeader(key, value)
    req.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress((e.loaded / e.total) * 100)
    }
    req.onerror = () => reject(new Error(networkError))
    req.onabort = () => reject(new DOMException('Aborted', 'AbortError'))
    req.onload = () => {
      if (req.status < 200 || req.status >= 300) {
        reject(new Error('HTTP ' + req.status))
        return
      }
      try {
        resolve(JSON.parse(req.responseText))
      } catch {
        resolve(req.responseText as T)
      }
    }
    const cancel = () => req.abort()
    signal.addEventListener('abort', cancel, { once: true })
    req.onloadend = () => signal.removeEventListener('abort', cancel)
    req.send(body)
  })
}

let nextFile = 0

export function GlassUpload<T = unknown>(props: GlassUploadProps<T>) {
  const {
    id,
    multiple,
    accept,
    maxSize,
    maxCount,
    drag,
    disabled: off,
    className,
    style,
    children,
    value,
    defaultValue,
    beforeUpload,
    onReject,
    onRemove,
    onBlur,
  } = props
  const m = useGlassMessages()
  const disabled = useDisabled(off)
  const input = useRef<HTMLInputElement>(null)
  const [inner, setInner] = useState(defaultValue ?? [])
  const files = value ?? inner
  const latest = useRef(files)
  latest.current = files
  const callbacks = useRef(props)
  callbacks.current = props
  const controllers = useRef(new Map<string, AbortController>())
  const [hover, setHover] = useState(false)
  const [error, setError] = useState('')
  const alive = useRef(false)
  useEffect(() => {
    alive.current = true
    const pending = controllers.current
    return () => {
      alive.current = false
      pending.forEach((c) => c.abort())
      pending.clear()
    }
  }, [])
  useEffect(() => {
    controllers.current.forEach((controller, id) => {
      if (!files.some((f) => f.uid === id)) {
        controller.abort()
        controllers.current.delete(id)
      }
    })
  }, [files])

  const update = (next: GlassUploadFile<T>[]) => {
    if (!alive.current) return
    latest.current = next
    if (callbacks.current.value === undefined) setInner(next)
    callbacks.current.onChange?.(next)
  }
  const upload = async (entry: GlassUploadFile<T>) => {
    const opts = callbacks.current
    if (!entry.file || (!opts.action && !opts.customRequest)) return
    const uid = entry.uid
    const controller = new AbortController()
    controllers.current.get(uid)?.abort()
    controllers.current.set(uid, controller)
    const { signal } = controller
    const patch = (changes: Partial<GlassUploadFile<T>>) => {
      if (signal.aborted || !latest.current.some((f) => f.uid === uid)) return
      update(latest.current.map((f) => (f.uid === uid ? { ...f, ...changes } : f)))
    }
    patch({ status: 'uploading', percent: 0, error: undefined })
    const request = {
      file: entry.file,
      signal,
      onProgress: (p: number) => {
        if (Number.isFinite(p) && controllers.current.get(uid) === controller)
          patch({ percent: Math.round(Math.max(0, Math.min(100, p))) })
      },
    }
    try {
      const response = await (opts.customRequest
        ? opts.customRequest(request)
        : post(request, opts, m.networkError))
      if (signal.aborted) return
      patch({ status: 'done', response, percent: 100 })
      callbacks.current.onSuccess?.(response, entry.file)
    } catch (reason) {
      if (signal.aborted) return
      const err = reason instanceof Error ? reason : new Error(String(reason))
      patch({ status: 'error', error: err.message })
      callbacks.current.onError?.(err, entry.file)
    } finally {
      if (controllers.current.get(uid) === controller) controllers.current.delete(uid)
    }
  }
  const add = async (picked: FileList | null) => {
    if (disabled || !picked?.length) return
    const batch = Array.from(picked)
    setError('')
    for (const file of multiple ? batch : batch.slice(0, 1)) {
      let reason = !accepts(file, accept) ? m.fileType : maxSize != null && file.size > maxSize ? m.size : ''
      if (!reason && beforeUpload) {
        try {
          if (!(await beforeUpload(file))) reason = m.invalid
        } catch (e) {
          reason = e instanceof Error ? e.message : m.invalid
        }
      }
      if (!alive.current) return
      const replace = maxCount === 1
      if (!reason && !replace && maxCount != null && latest.current.length >= maxCount) reason = m.maxCount
      if (reason) {
        setError(file.name + ' · ' + reason)
        onReject?.(file, reason)
        continue
      }
      if (replace) controllers.current.forEach((c) => c.abort())
      const entry: GlassUploadFile<T> = { uid: 'lg-file-' + ++nextFile, name: file.name, file, status: 'ready' }
      update(replace ? [entry] : [...latest.current, entry])
      void upload(entry)
    }
  }
  const remove = (entry: GlassUploadFile<T>) => {
    if (onRemove?.(entry) === false) return
    controllers.current.get(entry.uid)?.abort()
    controllers.current.delete(entry.uid)
    update(latest.current.filter((f) => f.uid !== entry.uid))
  }
  const caption = drag ? m.drop : m.upload
  return (
    <div className={cx('lg-upload lg-base', className)} style={style}>
      <input
        type="file"
        hidden
        ref={input}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          void add(e.currentTarget.files)
          e.currentTarget.value = ''
        }}
      />
      <GlassButton
        id={id}
        className={cx(drag && 'lg-upload__drop', hover && 'is-over')}
        disabled={disabled}
        shape={drag ? 'round' : 'pill'}
        onClick={() => input.current?.click()}
        onBlur={onBlur}
        aria-label={props['aria-label'] ?? (children == null ? caption : undefined)}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={props['aria-describedby']}
        aria-invalid={props['aria-invalid']}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled && drag) setHover(true)
        }}
        onDragLeave={() => setHover(false)}
        onDrop={(e) => {
          e.preventDefault()
          setHover(false)
          if (drag) void add(e.dataTransfer.files)
        }}
      >
        <CloudUpload size={drag ? 32 : 18} />
        {children ?? caption}
      </GlassButton>
      {error && (
        <div role="alert" className="lg-error">
          {error}
        </div>
      )}
      <ul className="lg-upload__list" aria-live="polite">
        {files.map((f) => (
          <li className="lg-flexrow" key={f.uid}>
            <File size={16} />
            <div className="lg-grow">
              <div className="lg-truncate" title={f.name}>
                {f.name}
              </div>
              {f.status === 'uploading' && (
                <progress max={100} value={f.percent ?? 0} aria-label={m.uploading + ' ' + f.name} />
              )}
              {f.status === 'error' && (
                <small className="lg-error">
                  {m.failed} · {f.error}
                </small>
              )}
            </div>
            {f.status === 'done' && <small className="lg-upload__success">{m.uploaded}</small>}
            {f.status === 'error' && f.file && (
              <button
                className="lg-plain"
                type="button"
                disabled={disabled}
                onClick={() => void upload(f)}
                aria-label={m.retry + ' ' + f.name}
              >
                <RefreshCw size={15} />
              </button>
            )}
            <button
              className="lg-plain"
              type="button"
              disabled={disabled}
              onClick={() => remove(f)}
              aria-label={m.remove + ' ' + f.name}
            >
              <X size={16} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
