import { useEffect, useId, useState, type ComponentType, type ReactNode } from 'react'
import { Check, ChevronDown, Code, Copy, Image as ImageIcon } from 'lucide-react'
import { examples } from 'virtual:glass-docs'
import { toast } from '../../src'

type Render = ComponentType<{ zh: boolean }>
const modules = import.meta.glob<Record<string, Render>>('./examples/*.tsx', { eager: true })
export const samples: Record<string, Render> = Object.assign({}, ...Object.values(modules))

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const el = document.createElement('textarea')
    const previous = document.activeElement as HTMLElement | null
    el.value = text
    el.style.cssText = 'position:fixed;left:-9999px;top:0'
    document.body.append(el)
    el.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      el.remove()
      previous?.focus({ preventScroll: true })
    }
  }
}

export function CopyButton({ text, zh }: { text: string; zh: boolean }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timer)
  }, [copied])
  const label = copied ? (zh ? '已复制' : 'Copied') : zh ? '复制代码' : 'Copy code'
  return (
    <button
      type="button"
      className="doc-icon doc-copy"
      aria-label={label}
      title={label}
      onClick={async () => {
        if (await copyText(text)) setCopied(true)
        else toast.error(zh ? '复制失败，请手动选择代码' : 'Select the code to copy it manually')
      }}
    >
      {copied ? <Check color="#117f4c" /> : <Copy />}
    </button>
  )
}

export function CodeBlock({ code, zh, copy = true }: { code: string; zh: boolean; copy?: boolean }) {
  const [html, setHtml] = useState('')
  useEffect(() => {
    let live = true
    Promise.all([
      import('highlight.js/lib/core'),
      import('highlight.js/lib/languages/typescript'),
      import('highlight.js/lib/languages/xml'),
    ])
      .then(([{ default: h }, { default: typescript }, { default: xml }]) => {
        if (!live) return
        if (!h.getLanguage('typescript')) {
          h.registerLanguage('xml', xml)
          h.registerLanguage('typescript', typescript)
        }
        setHtml(h.highlight(code, { language: 'typescript' }).value)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [code])
  return (
    <div className="doc-code">
      {copy && <CopyButton text={code} zh={zh} />}
      <pre tabIndex={0}>{html ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code}</code>}</pre>
    </div>
  )
}

export const wallpapers = ['tide', 'bloom', 'grid', 'plain'] as const
export function Example({
  id,
  zh,
  number,
  children,
}: {
  id: string
  zh: boolean
  number: number
  children?: ReactNode
}) {
  const [backdrop, setBackdrop] = useState(number % 2)
  const [expanded, setExpanded] = useState(false)
  const label = zh ? '切换预览背景' : 'Change preview background'
  const code = examples[id]?.replace('zh = true', zh ? 'zh = true' : 'zh = false') ?? ''
  const View = samples[id]
  const codeId = useId()
  return (
    <div className="doc-example" data-sample={id}>
      <div className="doc-scene" data-wall={wallpapers[backdrop]}>
        <button
          type="button"
          className="doc-wall doc-icon"
          aria-label={label}
          title={label}
          onClick={() => setBackdrop((i) => (i + 1) % wallpapers.length)}
        >
          <ImageIcon />
        </button>
        <div className="doc-sample">{children ?? (View && <View zh={zh} />)}</div>
      </div>
      <div className="doc-bar">
        <button
          type="button"
          className="doc-toggle"
          aria-expanded={expanded}
          aria-controls={codeId}
          onClick={() => setExpanded(!expanded)}
        >
          <Code />
          {expanded ? (zh ? '收起代码' : 'Hide code') : zh ? '显示代码' : 'Show code'}
          <ChevronDown size={19} />
        </button>
        <CopyButton text={code} zh={zh} />
      </div>
      <div hidden={!expanded} id={codeId}>
        {expanded && (
          <>
            {id === 'Image' && (
              <p className="doc-asset">
                <a href="./art/bloom.webp" download="bloom.webp">
                  {zh ? '下载示例图片' : 'Download the sample image'}
                </a>
                {zh
                  ? ' 并保存为 public/art/bloom.webp，或将 src 换成自己的图片。'
                  : ' to public/art/bloom.webp, or set src to your own image.'}
              </p>
            )}
            <CodeBlock key={code} code={code} zh={zh} copy={false} />
          </>
        )}
      </div>
    </div>
  )
}
