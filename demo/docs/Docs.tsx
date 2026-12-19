import { useEffect, useRef, useState } from 'react'
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Grid2X2,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react'
import { GlassConfigProvider, GlassToaster } from '../../src'
import { glassLocales, htmlLang, readPreference, savePreference, saveLang, type Lang } from '../i18n'
import { Api } from './Api'
import { categories, entries, type Entry } from './catalog'
import { Example, samples } from './Example'
import { Guide, Theme } from './Guides'
import { VuePage } from './VuePage'
import './docs.css'

const live = entries.filter((r) => r.sections.every((s) => samples[s.id]))
const route = (key: string) => '#/components/' + key
function matches(item: Entry, query: string) {
  const norm = (s: string) => s.toLowerCase().replace(/[-\s]/g, '')
  return norm(item.title + item.name + ' Glass' + item.name).includes(norm(query))
}

function SearchDialog({ zh, close }: { zh: boolean; close: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [index, setIndex] = useState(0)
  const hits = live.filter((r) => matches(r, q))
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    input.current?.focus()
    return () => dialog.close()
  }, [])
  useEffect(() => {
    document.getElementById('match-' + index)?.scrollIntoView({ block: 'nearest' })
  }, [index])
  return (
    <dialog
      ref={ref}
      className="doc-search-panel"
      onCancel={close}
      onClick={(e) => {
        if (e.currentTarget === e.target) close()
      }}
      aria-label={zh ? '搜索文档' : 'Search docs'}
    >
      <div>
        <div className="doc-search-input">
          <Search />
          <input
            ref={input}
            aria-label={zh ? '搜索组件' : 'Search components'}
            value={q}
            placeholder={zh ? '输入组件名称，例如 表格 或 Table' : 'Find a component, e.g. Table'}
            onChange={(e) => {
              setQ(e.target.value)
              setIndex(0)
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || !hits.length) return
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                setIndex((index + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length)
              } else if (e.key === 'Enter') {
                location.hash = route(hits[index].key)
                close()
              }
            }}
          />
          <button className="doc-icon" aria-label={zh ? '关闭' : 'Close'} onClick={close}>
            <X />
          </button>
        </div>
        <div className="doc-hits">
          {hits.map(({ key, name, title, icon: Icon }, i) => (
            <a id={'match-' + i} key={key} data-current={index === i} href={route(key)} onClick={close}>
              <Icon />
              {zh ? title + ' ' : ''}
              {name}
              <CornerDownLeft />
            </a>
          ))}
          {!hits.length && <p>{zh ? '没有匹配的组件' : 'No matching components'}</p>}
        </div>
        <small>
          <ArrowUp />
          <ArrowDown />
          {zh ? '选择' : 'Navigate'} <CornerDownLeft />
          {zh ? '打开' : 'Open'}　Esc {zh ? '关闭' : 'Close'}
        </small>
      </div>
    </dialog>
  )
}

function Sidebar({ zh, current, onSelect }: { zh: boolean; current: string; onSelect: () => void }) {
  const side = useRef<HTMLElement>(null)
  useEffect(() => {
    const node = side.current?.querySelector<HTMLElement>('[aria-current]')
    const scroller = side.current
    if (!node || !scroller) return
    const r = node.getBoundingClientRect()
    const rail = scroller.getBoundingClientRect()
    if (r.top < rail.top || r.bottom > rail.bottom) scroller.scrollTop += r.top - rail.top - rail.height / 3
  }, [current])
  return (
    <nav className="doc-side" ref={side} aria-label={zh ? '组件目录' : 'Component navigation'}>
      <a
        className="doc-all"
        href="#/components"
        aria-current={current === 'all' ? 'page' : undefined}
        onClick={onSelect}
      >
        <Grid2X2 />
        {zh ? '组件总览' : 'Overview'}
      </a>
      {categories.map((g) => {
        const items = g.entries.filter((e) => live.includes(e))
        if (!items.length) return null
        return (
          <section key={g.title[1]}>
            <h3>{g.title[zh ? 0 : 1]}</h3>
            {items.map(({ key, name, title, icon: Icon }) => (
              <a
                href={route(key)}
                key={key}
                aria-current={key === current ? 'page' : undefined}
                onClick={onSelect}
              >
                <Icon />
                <div
                  className="doc-side-title"
                  data-long={(zh && name.length + 2 * title.length >= 20) || undefined}
                >
                  {zh && <span>{title}</span>}
                  <em>{name}</em>
                </div>
              </a>
            ))}
          </section>
        )
      })}
    </nav>
  )
}

function ComponentPage({ item, zh }: { item: Entry; zh: boolean }) {
  const [pane, setPane] = useState<'examples' | 'api'>('examples')
  const i = zh ? 0 : 1
  const idx = live.indexOf(item)
  return (
    <>
      <article className="doc-article">
        <h1>
          {zh ? item.title + ' ' : ''}
          {item.name}
        </h1>
        <p className="doc-intro">{item.blurb[i]}</p>
        <div className="doc-tabs">
          <button aria-pressed={pane === 'examples'} onClick={() => setPane('examples')}>
            {zh ? '示例' : 'Examples'}
          </button>
          <button aria-pressed={pane === 'api'} onClick={() => setPane('api')}>
            API
          </button>
        </div>
        {pane === 'examples' ? (
          item.sections.map((section, n) => (
            <section key={section.id} className="doc-section" id={'sample-' + section.id}>
              <h2>{section.name[i]}</h2>
              <Example id={section.id} zh={zh} number={n} />
            </section>
          ))
        ) : (
          <Api item={item} zh={zh} />
        )}
        <div className="doc-adjacent">
          {[live[idx - 1], live[idx + 1]].map((next, n) =>
            next ? (
              <a key={n} href={route(next.key)}>
                {n === 0 && <ChevronLeft />}
                {zh ? next.title + ' ' : ''}
                {next.name}
                {n === 1 && <ChevronRight />}
              </a>
            ) : (
              <span key={n} />
            ),
          )}
        </div>
      </article>
      {pane === 'examples' && <Contents item={item} zh={zh} />}
    </>
  )
}

// The article and all interactive examples stay mounted when the marker moves.
function Contents({ item, zh }: { item: Entry; zh: boolean }) {
  const [active, setActive] = useState(item.name)
  const i = zh ? 0 : 1
  useEffect(() => {
    const rail = matchMedia('(min-width: 1161px)')
    const nodes = item.sections.map((s) => document.getElementById('sample-' + s.id)!)
    let offsets: number[] = []
    let bottom = 0
    let previous = ''
    const update = () => {
      if (!rail.matches) return
      const top = window.scrollY
      let index = 0
      while (index + 1 < offsets.length && offsets[index + 1] < top + 145) index++
      if (top >= bottom) index = nodes.length - 1
      const next = item.sections[index].id
      if (previous !== next) {
        previous = next
        setActive(next)
      }
    }
    const measure = () => {
      if (!rail.matches) return
      const top = window.scrollY
      offsets = nodes.map((node) => top + node.getBoundingClientRect().top)
      bottom = document.documentElement.scrollHeight - innerHeight - 4
      update()
    }
    const observer = new ResizeObserver(measure)
    for (const section of nodes) observer.observe(section)
    observer.observe(nodes[0].parentElement!)
    measure()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', measure)
    }
  }, [item, zh])
  return (
    <nav className="doc-toc" aria-label={zh ? '本页目录' : 'On this page'}>
      <h3>{zh ? '本页目录' : 'On this page'}</h3>
      {item.sections.map((s) => (
        <button
          key={s.id}
          aria-current={s.id === active ? 'location' : undefined}
          onClick={() => {
            document.getElementById('sample-' + s.id)?.scrollIntoView({
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            })
          }}
        >
          {s.name[i]}
        </button>
      ))}
    </nav>
  )
}

function Overview({ zh }: { zh: boolean }) {
  const [query, setQuery] = useState('')
  const hits = live.filter((r) => matches(r, query))
  return (
    <article className="doc-article doc-overview">
      <h1>{zh ? '组件总览' : 'Components'}</h1>
      <div className="doc-find">
        <Search size={20} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={zh ? '筛选组件' : 'Filter components'}
          placeholder={zh ? '按名称筛选' : 'Filter by name'}
        />
        <span>
          {hits.length} / {live.length}
        </span>
      </div>
      {categories.map((g) => {
        const items = g.entries.filter((e) => hits.includes(e))
        return (
          !!items.length && (
            <section key={g.title[1]}>
              <h2>{g.title[zh ? 0 : 1]}</h2>
              <div className="doc-list">
                {items.map(({ title, name, key, icon: Icon }) => (
                  <a key={key} href={route(key)}>
                    <Icon />
                    {zh ? title + ' ' : ''}
                    {name}
                    <ChevronRight />
                  </a>
                ))}
              </div>
            </section>
          )
        )
      })}
      {!hits.length && <p>{zh ? '没有匹配的组件' : 'No matching components'}</p>}
    </article>
  )
}

export function Docs({ path }: { path: string }) {
  const [lang, setLang] = useState<Lang>(() => (readPreference('lg-docs-lang') === 'en' ? 'en' : 'zh'))
  const [dark, setDark] = useState(() => readPreference('lg-docs-theme') === 'dark')
  const [search, setSearch] = useState(false)
  const [mobile, setMobile] = useState(false)
  const zh = lang === 'zh'
  const key = path === '#/components' ? 'all' : (path.split('/')[2] ?? 'button')
  const guide = path === '#/guide'
  const theme = path === '#/theme'
  const vue = path === '#/vue'
  const item = live.find((e) => e.key === key)
  useEffect(() => {
    document.documentElement.lang = htmlLang[lang]
    document.documentElement.dataset.lgTheme = dark ? 'dark' : 'light'
    document.title =
      (guide
        ? zh
          ? '指南'
          : 'Guide'
        : theme
          ? zh
            ? '主题'
            : 'Theme'
          : vue
            ? 'Vue 3'
            : item
              ? (zh ? item.title + ' ' : '') + item.name
              : zh
                ? '组件总览'
                : 'Overview') + ' · Liquid Glass UI'
    savePreference('lg-docs-theme', dark ? 'dark' : 'light')
    saveLang(lang)
  }, [lang, dark, item, theme, guide, vue, zh])
  useEffect(() => {
    window.scrollTo(0, 0)
    setMobile(false)
    setSearch(false)
  }, [path])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch(true)
      }
      if (e.key === 'Escape') setMobile(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const sections = [
    ['#/guide', '指南', 'Guide'],
    ['#/components', '组件', 'Components'],
    ['#/theme', '主题', 'Theme'],
    ['#' + lang + (dark ? '-dark' : ''), '演示场', 'Playground'],
    ['#/vue', 'Vue 3', 'Vue 3'],
  ]
  const current = guide ? 0 : vue ? 4 : theme ? 2 : 1
  return (
    <GlassConfigProvider theme={dark ? 'dark' : 'light'} locale={glassLocales[lang]}>
      <div className={'docs' + (mobile ? ' is-menu' : '')}>
        <header className="docs-header">
          <button
            className="doc-icon docs-menu"
            aria-label={zh ? '菜单' : 'Menu'}
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <X /> : <AlignLeft />}
          </button>
          <a className="docs-brand" href="#/" aria-label="Liquid Glass UI">
            <img src="./art/drop.webp" alt="" />
            Liquid Glass UI
          </a>
          <nav className="doc-nav">
            {sections.map(([url, cn, en], i) => (
              <a href={url} key={url} aria-current={i === current ? 'page' : undefined}>
                {zh ? cn : en}
              </a>
            ))}
          </nav>
          <div className="docs-tools">
            <button
              className="docs-search"
              aria-label={zh ? '搜索文档' : 'Search docs'}
              onClick={() => setSearch(true)}
            >
              <Search />
              <span>{zh ? '搜索文档' : 'Search docs'}</span>
              <kbd>⌘ K</kbd>
            </button>
            <i />
            <button
              className="doc-icon doc-lang"
              aria-label={zh ? '切换至英文' : 'Switch to Chinese'}
              onClick={() => setLang(zh ? 'en' : 'zh')}
            >
              {zh ? 'EN' : '中'}
            </button>
            <button
              className="doc-icon doc-mode"
              aria-label={zh ? '切换主题' : 'Switch theme'}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Moon /> : <Sun />}
            </button>
          </div>
        </header>
        {mobile && <div className="docs-shade" onClick={() => setMobile(false)} />}
        <div className="doc-shell">
          <div className="doc-rail">
            <nav className="doc-phone-nav">
              {sections.map(([url, cn, en]) => (
                <a key={url} href={url} onClick={() => setMobile(false)}>
                  {zh ? cn : en}
                </a>
              ))}
            </nav>
            <Sidebar zh={zh} current={guide || theme || vue ? '' : key} onSelect={() => setMobile(false)} />
          </div>
          {guide ? (
            <Guide zh={zh} />
          ) : theme ? (
            <Theme zh={zh} />
          ) : vue ? (
            <VuePage zh={zh} />
          ) : key === 'all' ? (
            <Overview zh={zh} />
          ) : item ? (
            <ComponentPage zh={zh} item={item} key={item.key} />
          ) : (
            <article className="doc-article">
              <h1>{zh ? '未找到组件' : 'Component not found'}</h1>
              <a href="#/components">
                {zh ? '全部组件' : 'All components'} <ArrowUpRight />
              </a>
            </article>
          )}
        </div>
        {search && <SearchDialog zh={zh} close={() => setSearch(false)} />}
        <GlassToaster />
      </div>
    </GlassConfigProvider>
  )
}
