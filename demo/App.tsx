import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import {
  GlassAccordion,
  GlassAlert,
  GlassAvatar,
  GlassAvatarGroup,
  GlassBadge,
  GlassBreadcrumb,
  GlassButton,
  GlassCard,
  GlassCheckbox,
  GlassDivider,
  GlassDrawer,
  GlassDropdownMenu,
  GlassEmpty,
  GlassInput,
  GlassList,
  GlassListItem,
  GlassLocaleProvider,
  GlassModal,
  GlassNavbar,
  GlassPagination,
  GlassPopover,
  GlassProgress,
  GlassRadio,
  GlassRadioGroup,
  GlassSegmented,
  GlassSelect,
  GlassSkeleton,
  GlassSlider,
  GlassSpinner,
  GlassStepper,
  GlassSteps,
  GlassSurface,
  GlassSwitch,
  GlassTable,
  GlassTabs,
  GlassTag,
  GlassTextarea,
  GlassToaster,
  GlassTooltip,
  toast,
} from '../src'
import {
  glassLocales,
  htmlLang,
  initialLang,
  messages,
  saveLang,
  savePreference,
  type Lang,
  type Messages,
} from './i18n'

const NAV_ICONS = { overview: '⌂', form: '✎', feedback: '◎', navigation: '☰', display: '▦' } as const
type Section = keyof typeof NAV_ICONS

const FOLDERS = [
  ['#ff9f0a', 'toonhub'],
  ['#0a84ff', 'projects'],
  ['#30d158', 'assets'],
  ['#bf5af2', 'music'],
] as const

export function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const t = messages[lang]

  useEffect(() => {
    document.documentElement.lang = htmlLang[lang]
    document.title = t.heroTitle
    saveLang(lang)
  }, [lang, t])

  return (
    <GlassLocaleProvider locale={glassLocales[lang]}>
      <div className="demo">
        <Wallpaper />

        <GalleryHeader t={t} onLanguageChange={() => setLang(lang === 'zh' ? 'en' : 'zh')} />

        <main className="demo-main">
          <section id="overview" className="demo-hero">
            <h1>{t.heroTitle}</h1>
            <p>{t.heroSub}</p>
          </section>
          <Lens text={t.lensText} label={t.lensLabel} />

          <SectionTitle>{t.sections.general}</SectionTitle>
          <GeneralSection t={t} />

          <SectionTitle id="form">{t.sections.form}</SectionTitle>
          <FormSection t={t} />

          <SectionTitle id="feedback">{t.sections.feedback}</SectionTitle>
          <FeedbackSection t={t} />

          <SectionTitle id="navigation">{t.sections.navigation}</SectionTitle>
          <NavigationSection t={t} />

          <SectionTitle id="display">{t.sections.display}</SectionTitle>
          <DisplaySection t={t} />
        </main>

        <GlassToaster />
      </div>
    </GlassLocaleProvider>
  )
}

/* ---------------------------------------------------------------- */

function GalleryHeader({ t, onLanguageChange }: { t: Messages; onLanguageChange: () => void }) {
  const [dark, setDark] = useState(() => location.hash.includes('dark'))
  const [section, setSection] = useState<Section>('overview')

  // Theme lives on <html> so portaled components (modal, popups) pick it up too.
  useEffect(() => {
    document.documentElement.dataset.lgTheme = dark ? 'dark' : 'light'
    savePreference('lg-docs-theme', dark ? 'dark' : 'light')
  }, [dark])

  const go = (key: string) => {
    setSection(key as Section)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document
      .getElementById(key)
      ?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' })
  }

  const nav = (Object.keys(NAV_ICONS) as Section[]).map((key) => ({
    key,
    label: t.nav[key],
    icon: NAV_ICONS[key],
  }))

  return (
    <header className="demo-top">
      <a className="demo-back" href="#/components">
        ← {t.docs}
      </a>
      <GlassNavbar items={nav} active={section} onChange={go} />
      <div className="demo-top__right">
        <GlassSegmented
          size="sm"
          aria-label={t.theme.label}
          value={dark ? 'dark' : 'light'}
          onChange={(v) => setDark(v === 'dark')}
          options={[
            { value: 'light', label: t.theme.light },
            { value: 'dark', label: t.theme.dark },
          ]}
        />
        <GlassButton size="sm" className="demo-lang" aria-label={t.switchLangLabel} onClick={onLanguageChange}>
          {t.switchLang}
        </GlassButton>
      </div>
    </header>
  )
}

function SectionTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="demo-section-title">
      {children}
    </h2>
  )
}

function Panel({
  title,
  children,
  wide,
  span2,
}: {
  title: string
  children: ReactNode
  wide?: boolean
  span2?: boolean
}) {
  return (
    <GlassCard
      flatChildren
      className={['demo-panel', wide && 'demo-panel--wide', span2 && 'demo-panel--span2']
        .filter(Boolean)
        .join(' ')}
    >
      <h3>{title}</h3>
      {children}
    </GlassCard>
  )
}

/* ---------------------------------------------------------------- */

function GeneralSection({ t }: { t: Messages }) {
  return (
    <div className="demo-grid">
      <Panel title={t.buttons.title}>
        <div className="demo-row">
          <GlassButton onClick={() => toast(t.buttons.glass)}>{t.buttons.glass}</GlassButton>
          <GlassButton variant="tinted" onClick={() => toast(t.buttons.tinted)}>
            {t.buttons.tinted}
          </GlassButton>
          <GlassButton variant="tinted" color="#ff375f" onClick={() => toast(t.buttons.pink)}>
            {t.buttons.pink}
          </GlassButton>
        </div>
        <div className="demo-row">
          <GlassButton size="sm" onClick={() => toast(t.buttons.small)}>
            {t.buttons.small}
          </GlassButton>
          <GlassButton size="lg" variant="tinted" color="#30d158" onClick={() => toast(t.buttons.large)}>
            {t.buttons.large}
          </GlassButton>
        </div>
        <div className="demo-row">
          <GlassButton disabled>{t.buttons.disabled}</GlassButton>
          <GlassButton iconOnly aria-label={t.buttons.add} onClick={() => toast.success(t.buttons.add)}>
            ＋
          </GlassButton>
        </div>
      </Panel>
      <Panel title={t.solid.title} span2>
        <p className="demo-muted">{t.solid.caption}</p>
        <div className="demo-folders">
          {FOLDERS.map(([color, key]) => (
            <GlassCard key={key} variant="solid" color={color} className="demo-folder">
              <span className="demo-folder__count">{t.solid.items(12)}</span>
              <strong>{t.solid.folders[key]}</strong>
            </GlassCard>
          ))}
        </div>
      </Panel>
    </div>
  )
}

function VolumeControl({ label }: { label: string }) {
  const [volume, setVolume] = useState(60)
  return (
    <label className="demo-field">
      <span>
        {label} <b>{volume}</b>
      </span>
      <GlassSlider value={volume} onChange={setVolume} />
    </label>
  )
}

function FormSection({ t }: { t: Messages }) {
  const [fruits, setFruits] = useState<string[]>(['apple'])
  const fruitKeys = Object.keys(t.choices.fruits) as Array<keyof Messages['choices']['fruits']>
  const allChecked = fruits.length === fruitKeys.length
  const [wifi, setWifi] = useState(true)
  const [bt, setBt] = useState(false)

  return (
    <div className="demo-grid">
      <Panel title={t.inputs.title}>
        <div className="demo-stack">
          <GlassInput aria-label={t.inputs.search} placeholder={t.inputs.search} leading="⌕" clearable />
          <GlassSelect
            aria-label={t.inputs.city}
            options={(Object.keys(t.inputs.cities) as Array<keyof Messages['inputs']['cities']>).map((k) => ({
              value: k,
              label: t.inputs.cities[k],
              disabled: k === 'cd',
            }))}
            style={{ width: '100%' }}
          />
          <GlassTextarea aria-label={t.inputs.note} placeholder={t.inputs.note} rows={3} autoSize />
        </div>
      </Panel>

      <Panel title={t.choices.title}>
        <div className="demo-stack">
          <GlassCheckbox
            checked={allChecked}
            indeterminate={fruits.length > 0 && !allChecked}
            onChange={(c) => setFruits(c ? fruitKeys : [])}
          >
            {t.choices.all}
          </GlassCheckbox>
          <div className="demo-row demo-row--indent">
            {fruitKeys.map((k) => (
              <GlassCheckbox
                key={k}
                checked={fruits.includes(k)}
                onChange={(c) => setFruits(c ? [...fruits, k] : fruits.filter((f) => f !== k))}
              >
                {t.choices.fruits[k]}
              </GlassCheckbox>
            ))}
          </div>
          <GlassDivider />
          <GlassRadioGroup aria-label={t.choices.plan} defaultValue="pro" direction="horizontal">
            <GlassRadio value="free">{t.choices.plans.free}</GlassRadio>
            <GlassRadio value="pro">{t.choices.plans.pro}</GlassRadio>
            <GlassRadio value="team" disabled>
              {t.choices.plans.team}
            </GlassRadio>
          </GlassRadioGroup>
          <GlassDivider />
          <label className="demo-setting">
            <span>{t.choices.wifi}</span>
            <GlassSwitch checked={wifi} onChange={setWifi} />
          </label>
          <label className="demo-setting">
            <span>{t.choices.bluetooth}</span>
            <GlassSwitch checked={bt} onChange={setBt} color="#0a84ff" />
          </label>
        </div>
      </Panel>

      <Panel title={t.ranges.title}>
        <div className="demo-stack">
          <VolumeControl label={t.ranges.volume} />
          <label className="demo-field">
            <span>{t.ranges.brightness}</span>
            <GlassSlider defaultValue={30} color="#ff9f0a" />
          </label>
          <div className="demo-setting">
            <span>{t.ranges.guests}</span>
            <GlassStepper aria-label={t.ranges.guests} defaultValue={2} min={1} max={9} />
          </div>
          <GlassSegmented
            block
            aria-label={t.ranges.view}
            defaultValue="week"
            options={(Object.keys(t.ranges.views) as Array<keyof Messages['ranges']['views']>).map((k) => ({
              value: k,
              label: t.ranges.views[k],
            }))}
          />
        </div>
      </Panel>
    </div>
  )
}

function ProgressExamples({ t }: { t: Messages }) {
  const stack = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(64)
  const [loading, setLoading] = useState(true)

  // Passing through this panel shouldn't start a dozen animations mid-scroll.
  // Only listen for scrolls while the newly visible panel is waiting to start.
  useEffect(() => {
    if (!stack.current) return
    if (typeof IntersectionObserver === 'undefined') {
      setPlaying(true)
      return
    }
    let timer: number | undefined
    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        window.removeEventListener('scroll', schedule)
        setPlaying(true)
      }, 120)
    }
    const cancel = () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', schedule)
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries[entries.length - 1].isIntersecting) {
        window.addEventListener('scroll', schedule, { passive: true })
        schedule()
      } else {
        cancel()
        setPlaying(false)
      }
    })
    observer.observe(stack.current)
    return () => {
      observer.disconnect()
      cancel()
    }
  }, [])

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setProgress((p) => (p >= 100 ? 0 : p + 4)), 600)
    return () => clearInterval(id)
  }, [playing])

  return (
    <Panel title={t.progress.title}>
      <div ref={stack} className="demo-stack" data-paused={playing ? undefined : true}>
        <GlassProgress value={progress} showValue aria-label={t.progress.uploading} />
        <GlassProgress value={82} color="#30d158" showValue />
        <GlassProgress />
        <div className="demo-row demo-row--center">
          <GlassProgress type="circle" value={progress} showValue size={64} />
          <GlassProgress type="circle" value={30} color="#ff9f0a" showValue size={64} />
          <GlassProgress type="circle" size={40} />
          <GlassSpinner size={28} />
        </div>
        <button type="button" className="demo-skeleton" onClick={() => setLoading(!loading)}>
          {loading ? (
            <>
              <GlassSkeleton variant="circle" width={44} />
              <GlassSkeleton lines={2} style={{ flex: 1 }} />
            </>
          ) : (
            <>
              <GlassAvatar name="Lin Xiao" size={44} />
              <span style={{ flex: 1 }}>
                <strong>Lin Xiao</strong>
                <span className="demo-muted" style={{ display: 'block' }}>
                  {t.list.batteryDesc}
                </span>
              </span>
            </>
          )}
        </button>
      </div>
    </Panel>
  )
}

function FeedbackSection({ t }: { t: Messages }) {
  const [modal, setModal] = useState(() => location.hash.includes('modal'))
  const [drawer, setDrawer] = useState(() => location.hash.includes('drawer'))
  const [sheet, setSheet] = useState(() => location.hash.includes('sheet'))
  const [picked, setPicked] = useState<string | null>(null)
  const menuItems = t.floating.menuItems
  return (
    <div className="demo-grid">
      <Panel title={t.alerts.title}>
        <div className="demo-stack">
          <GlassAlert type="info" title={t.alerts.info[0]}>
            {t.alerts.info[1]}
          </GlassAlert>
          <GlassAlert type="success" title={t.alerts.success[0]} closable>
            {t.alerts.success[1]}
          </GlassAlert>
          <GlassAlert type="warning" title={t.alerts.warning[0]}>
            {t.alerts.warning[1]}
          </GlassAlert>
          <GlassAlert
            type="error"
            title={t.alerts.error[0]}
            action={
              <GlassButton size="sm" onClick={() => toast.info(t.alerts.retry)}>
                {t.alerts.retry}
              </GlassButton>
            }
          >
            {t.alerts.error[1]}
          </GlassAlert>
        </div>
      </Panel>

      <Panel title={t.overlays.title}>
        <div className="demo-row">
          <GlassButton variant="tinted" onClick={() => setModal(true)}>
            {t.overlays.modal}
          </GlassButton>
          <GlassButton onClick={() => setDrawer(true)}>{t.overlays.drawer}</GlassButton>
          <GlassButton onClick={() => setSheet(true)}>{t.overlays.sheet}</GlassButton>
        </div>
        <div className="demo-row">
          <GlassButton onClick={() => toast(t.overlays.toastMsg)}>{t.overlays.toast}</GlassButton>
          <GlassButton
            variant="tinted"
            color="#30d158"
            onClick={() => toast.success(t.overlays.toastOk, { description: t.overlays.toastOkDesc })}
          >
            {t.overlays.toastSuccess}
          </GlassButton>
          <GlassButton variant="tinted" color="#ff453a" onClick={() => toast.error(t.overlays.toastErr)}>
            {t.overlays.toastError}
          </GlassButton>
        </div>

        <h3 className="demo-subtitle">{t.floating.title}</h3>
        <div className="demo-row">
          <GlassTooltip content={t.floating.tooltipText}>
            <GlassButton>{t.floating.tooltip}</GlassButton>
          </GlassTooltip>
          <GlassPopover title={t.floating.popoverTitle} content={t.floating.popoverBody}>
            <GlassButton>{t.floating.popover}</GlassButton>
          </GlassPopover>
          <GlassDropdownMenu
            onSelect={(k) => setPicked(menuItems[k as keyof typeof menuItems])}
            items={[
              { key: 'copy', label: menuItems.copy, shortcut: '⌘C' },
              { key: 'paste', label: menuItems.paste, shortcut: '⌘V', disabled: true },
              { key: 'share', label: menuItems.share },
              { type: 'divider' },
              { key: 'rename', label: menuItems.rename },
              { key: 'delete', label: menuItems.delete, danger: true },
            ]}
          >
            <GlassButton>{t.floating.menu} ▾</GlassButton>
          </GlassDropdownMenu>
        </div>
        {picked && <p className="demo-muted">{t.floating.picked(picked)}</p>}
      </Panel>

      <ProgressExamples t={t} />

      <GlassModal
        open={modal}
        onClose={() => setModal(false)}
        title={t.modal.title}
        closable
        footer={
          <>
            <GlassButton onClick={() => setModal(false)}>{t.modal.deny}</GlassButton>
            <GlassButton variant="tinted" onClick={() => setModal(false)}>
              {t.modal.allow}
            </GlassButton>
          </>
        }
      >
        {t.modal.body}
      </GlassModal>

      <GlassDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        title={t.drawer.title}
        footer={
          <>
            <GlassButton onClick={() => setDrawer(false)}>{t.drawer.reset}</GlassButton>
            <GlassButton variant="tinted" onClick={() => setDrawer(false)}>
              {t.drawer.apply}
            </GlassButton>
          </>
        }
      >
        <p className="demo-muted">{t.drawer.body}</p>
        <div className="demo-stack">
          <GlassSelect
            aria-label={t.inputs.city}
            options={Object.entries(t.inputs.cities).map(([value, label]) => ({ value, label }))}
            style={{ width: '100%' }}
          />
          <GlassRadioGroup aria-label={t.choices.plan} defaultValue="free">
            <GlassRadio value="free">{t.choices.plans.free}</GlassRadio>
            <GlassRadio value="pro">{t.choices.plans.pro}</GlassRadio>
            <GlassRadio value="team">{t.choices.plans.team}</GlassRadio>
          </GlassRadioGroup>
          <GlassSlider defaultValue={40} />
        </div>
      </GlassDrawer>

      <GlassDrawer open={sheet} onClose={() => setSheet(false)} placement="bottom" title={t.list.header}>
        <SettingsList t={t} />
      </GlassDrawer>
    </div>
  )
}

function NavigationSection({ t }: { t: Messages }) {
  const [step, setStep] = useState(1)
  const tabKeys = Object.keys(t.tabs.items) as Array<keyof Messages['tabs']['items']>
  return (
    <div className="demo-grid">
      <Panel title={t.tabs.title}>
        <GlassTabs
          items={tabKeys.map((k) => ({ key: k, label: t.tabs.items[k][0], content: t.tabs.items[k][1] }))}
        />
      </Panel>

      <Panel title={t.crumbs.title}>
        <div className="demo-stack">
          <GlassBreadcrumb
            items={[
              { label: t.crumbs.home, href: '#/guide' },
              { label: t.crumbs.library, href: '#/components' },
              { label: t.crumbs.glass },
            ]}
          />
          <GlassPagination total={240} defaultCurrent={6} />
          <GlassPagination total={42} pageSize={10} showTotal />
        </div>
      </Panel>

      <Panel title={t.steps.title} wide>
        <GlassSteps current={step} items={t.steps.items.map(([title, description]) => ({ title, description }))} />
        <div className="demo-row demo-row--end" style={{ marginTop: 18 }}>
          <GlassButton disabled={step === 0} onClick={() => setStep(step - 1)}>
            {t.steps.prev}
          </GlassButton>
          <GlassButton variant="tinted" disabled={step === t.steps.items.length} onClick={() => setStep(step + 1)}>
            {t.steps.next}
          </GlassButton>
        </div>
      </Panel>
    </div>
  )
}

function SettingsList({ t }: { t: Messages }) {
  const [airplane, setAirplane] = useState(false)
  const icon = (bg: string, ch: string) => (
    <span className="demo-app-icon" style={{ background: bg }}>
      {ch}
    </span>
  )
  return (
    <GlassList header={t.list.header} footer={t.list.footer}>
      <GlassListItem
        leading={icon('#ff9f0a', '✈')}
        title={t.list.airplane}
        trailing={<GlassSwitch checked={airplane} onChange={setAirplane} aria-label={t.list.airplane} />}
      />
      <GlassListItem
        leading={icon('#0a84ff', '◠')}
        title={t.list.wifi}
        trailing={t.list.wifiValue}
        onClick={() => toast(t.list.wifiValue)}
      />
      <GlassListItem
        leading={icon('#ff3b30', '●')}
        title={t.list.notifications}
        trailing={<GlassBadge count={3} aria-label={t.tags.unread(3)} />}
        onClick={() => toast(t.tags.unread(3))}
      />
      <GlassListItem
        leading={icon('#30d158', '▮')}
        title={t.list.battery}
        description={t.list.batteryDesc}
        onClick={() => toast(t.list.batteryDesc)}
      />
    </GlassList>
  )
}

function DisplaySection({ t }: { t: Messages }) {
  const [tags, setTags] = useState(['design', 'react', 'glass'] as Array<keyof Messages['tags']['tags']>)
  const tagColors = { design: '#bf5af2', react: '#0a84ff', glass: '#30d158', new: '#ff9f0a' }
  const statusColor = { online: '#30d158', away: '#ff9f0a', offline: '#8e8e93' }

  return (
    <div className="demo-grid">
      <Panel title={t.list.title}>
        <SettingsList t={t} />
      </Panel>

      <Panel title={t.tags.title}>
        <div className="demo-stack">
          <div className="demo-row">
            <GlassBadge count={5} aria-label={t.tags.unread(5)}>
              <GlassAvatar name="Ava Chen" />
            </GlassBadge>
            <GlassBadge count={128} aria-label={t.tags.unread(128)}>
              <GlassAvatar name="林晓" shape="square" />
            </GlassBadge>
            <GlassBadge dot>
              <GlassAvatar name="Sam Lee" />
            </GlassBadge>
            <GlassAvatarGroup max={4} size={36}>
              {['周明', 'Ava Chen', 'Sam Lee', '陈雨', 'Kai Wu', 'Zoe Ma'].map((n) => (
                <GlassAvatar key={n} name={n} size={36} />
              ))}
            </GlassAvatarGroup>
          </div>
          <div className="demo-row">
            {tags.map((k) => (
              <GlassTag key={k} color={tagColors[k]} closable onClose={() => setTags(tags.filter((x) => x !== k))}>
                {t.tags.tags[k]}
              </GlassTag>
            ))}
            <GlassTag>{t.tags.tags.new}</GlassTag>
            <GlassBadge count={12} />
          </div>
        </div>
      </Panel>

      <Panel title={t.accordion.title}>
        <GlassAccordion
          defaultValue={['0']}
          items={t.accordion.items.map(([title, content], i) => ({ key: String(i), title, content }))}
        />
      </Panel>

      <Panel title={t.table.title} wide>
        <GlassTable
          rowKey={(r) => r[0]}
          data={t.table.rows}
          columns={[
            {
              key: 'name',
              title: t.table.cols.name,
              render: (r) => (
                <span className="demo-row demo-row--tight">
                  <GlassAvatar name={r[0]} size={28} />
                  {r[0]}
                </span>
              ),
            },
            { key: 'role', title: t.table.cols.role, render: (r) => r[1] },
            {
              key: 'status',
              title: t.table.cols.status,
              render: (r) => <GlassTag color={statusColor[r[2]]}>{t.table.status[r[2]]}</GlassTag>,
            },
            { key: 'commits', title: t.table.cols.commits, align: 'right', render: (r) => r[3] },
          ]}
        />
        <GlassDivider>{t.table.or}</GlassDivider>
        <GlassEmpty>
          <GlassButton
            size="sm"
            variant="tinted"
            onClick={() => {
              location.hash = '#/components/pro-form'
            }}
          >
            {t.table.emptyAction}
          </GlassButton>
        </GlassEmpty>
      </Panel>
    </div>
  )
}

/* ---------------------------------------------------------------- */

function Lens({ text, label }: { text: string; label: string }) {
  const pos = useRef({ x: 0, y: 0 })
  const surface = useRef<HTMLElement>(null)
  const bounds = useRef({ x: 0, y: 0 })
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null)
  const frame = useRef<number | null>(null)

  const place = (lens: HTMLElement) => {
    const limit = bounds.current
    const p = pos.current
    p.x = Math.max(-limit.x, Math.min(limit.x, p.x))
    p.y = Math.max(-limit.y, Math.min(limit.y, p.y))
    lens.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
  }

  useEffect(() => {
    const lens = surface.current!
    const stage = lens.parentElement!
    const observer = new ResizeObserver(() => {
      bounds.current = { x: Math.max(0, stage.clientWidth / 2 - 26), y: Math.max(0, stage.clientHeight / 2 - 26) }
      place(lens)
    })
    observer.observe(stage)
    return () => {
      observer.disconnect()
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    }
  }, [])

  const onDown = (e: PointerEvent<HTMLElement>) => {
    if (drag.current || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, dx: e.clientX - pos.current.x, dy: e.clientY - pos.current.y }
  }
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (drag.current?.id !== e.pointerId) return
    pos.current.x = e.clientX - drag.current.dx
    pos.current.y = e.clientY - drag.current.dy

    // A high-polling pointer can send several samples between two paints.
    if (frame.current !== null) return
    const lens = e.currentTarget
    frame.current = requestAnimationFrame(() => {
      frame.current = null
      place(lens)
    })
  }
  const onUp = (e: PointerEvent<HTMLElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null
  }

  return (
    <div className="demo-lens-stage">
      <div className="demo-lens-text" aria-hidden="true">
        {text}
      </div>
      <GlassSurface
        ref={surface}
        tabIndex={0}
        role="group"
        aria-label={label}
        onKeyDown={(event) => {
          const p = pos.current
          const step = event.shiftKey ? 36 : 12
          if (event.key === 'Home') pos.current = { x: 0, y: 0 }
          else if (event.key === 'ArrowRight') p.x += step
          else if (event.key === 'ArrowLeft') p.x -= step
          else if (event.key === 'ArrowUp') p.y -= step
          else if (event.key === 'ArrowDown') p.y += step
          else return
          event.preventDefault()
          place(event.currentTarget)
        }}
        radius={999}
        blur={1}
        refraction={60}
        bezel={36}
        tint="rgba(255,255,255,0.04)"
        className="demo-lens"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onLostPointerCapture={onUp}
      />
    </div>
  )
}

function Wallpaper() {
  return (
    <div className="demo-wallpaper" aria-hidden="true">
      <span className="blob blob--a" />
      <span className="blob blob--b" />
      <span className="blob blob--c" />
      <span className="blob blob--d" />
      <div className="demo-stripes" />
    </div>
  )
}
