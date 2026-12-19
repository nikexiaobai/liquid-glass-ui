import { useEffect, useState } from 'react'
import { Aperture, ArrowRight, Blocks, BookOpen, Gauge, Languages, Moon, Play, Sun } from 'lucide-react'
import { GlassButton, GlassCard, GlassConfigProvider, GlassSwitch, GlassToaster, toast } from '../../src'
import { glassLocales, htmlLang, readPreference, saveLang, savePreference, type Lang } from '../i18n'
import { Lens } from '../Lens'
import './home.css'

const COPY = {
  zh: {
    nav: { home: '首页', guide: '指南', components: '组件', theme: '主题', demo: '演示场' },
    themeLabel: '切换主题',
    langLabel: '切换到英文',
    eyebrow: 'v0.1.0 · 开源 · MIT 许可',
    title: 'Liquid Glass UI',
    lead: '为 React 与 Vue 3 打造的液态玻璃组件体系。折射、模糊与镜面高光，开箱即用。',
    meta: ['React 18 / 19 · Vue 3', 'TypeScript', '92 个组件', '103 个交互示例'],
    live: '实时体验',
    api: 'API 参考',
    note: '无需安装，直接在浏览器中移动鼠标、操作真实组件。',
    stageTop: '实时预览',
    stageHint: '在预览区移动鼠标，观察文字在玻璃边缘的折射',
    stageText: '液态玻璃 液态玻璃 液态玻璃 液态玻璃',
    lensLabel: '移动鼠标让透镜跟随，或使用方向键移动，按 Home 复位',
    save: '保存',
    saved: '已保存',
    notify: '通知',
    whyEyebrow: '为什么选择 Liquid Glass UI',
    whyTitle: '为玻璃而生的完整组件体系',
    whyLead: '从底层光学材质到业务模板，一套 API 与设计语言，覆盖桌面与移动端。',
    features: [
      ['真实折射材质', 'Chromium 内核使用 SVG 位移贴图渲染边缘折射，Safari 与 Firefox 保留模糊和镜面高光。'],
      ['完整的组件体系', '92 个组件导出覆盖表单、表格、日期、树、上传、弹层与高级业务模板，全部带交互示例。'],
      ['主题与双语', '作用域主题令牌、明暗模式与内置中英文，浮层自动继承所在区域的配置。'],
      ['为 60 FPS 调校', '虚拟列表与万行表格只渲染可见行，位移贴图按几何参数复用，滚动保持顺滑。'],
    ] as [string, string][],
    bandTitle: '把液态玻璃带进你的下一个界面',
    bandLead: '先看真实效果，再查完整 API。两分钟完成第一次接入。',
    footer: '© 2026 Liquid Glass UI · MIT License',
    footerLinks: { guide: '快速上手', components: '组件总览', demo: '演示场', vue: 'Vue 3', source: 'GitHub' },
  },
  en: {
    nav: { home: 'Home', guide: 'Guide', components: 'Components', theme: 'Theme', demo: 'Playground' },
    themeLabel: 'Toggle theme',
    langLabel: '切换到中文',
    eyebrow: 'v0.1.0 · Open source · MIT license',
    title: 'Liquid Glass UI',
    lead: 'A liquid glass component system for React and Vue 3. Refraction, blur and specular edge light, out of the box.',
    meta: ['React 18 / 19 · Vue 3', 'TypeScript', '92 components', '103 interactive examples'],
    live: 'Live Demo',
    api: 'API Reference',
    note: 'No install needed — move your pointer and try real components right in your browser.',
    stageTop: 'Live preview',
    stageHint: 'Move your pointer over the preview and watch the text bend at its edges',
    stageText: 'LIQUID GLASS LIQUID GLASS LIQUID GLASS',
    lensLabel: 'Move your pointer to guide the lens, or use the arrow keys and Home to recenter',
    save: 'Save',
    saved: 'Saved',
    notify: 'Notify',
    whyEyebrow: 'Why Liquid Glass UI',
    whyTitle: 'A complete system built for glass',
    whyLead:
      'From the optical material up to advanced templates — one API, one design language, desktop and mobile.',
    features: [
      [
        'True refractive material',
        'Chromium renders edge refraction with an SVG displacement map while Safari and Firefox keep blur and the specular rim.',
      ],
      [
        'A complete component system',
        '92 exported components span forms, tables, dates, trees, uploads, overlays and business templates, each with live examples.',
      ],
      [
        'Themes and two languages',
        'Scoped design tokens, light and dark modes and built-in Chinese and English. Overlays inherit the surrounding config.',
      ],
      [
        'Tuned for 60 FPS',
        'Virtual lists and 10,000-row tables mount only visible rows, and displacement maps are reused per geometry.',
      ],
    ] as [string, string][],
    bandTitle: 'Bring liquid glass to your next interface',
    bandLead: 'See it in motion first, then look up the API. Up and running in two minutes.',
    footer: '© 2026 Liquid Glass UI · MIT License',
    footerLinks: {
      guide: 'Getting started',
      components: 'Components',
      demo: 'Playground',
      vue: 'Vue 3',
      source: 'GitHub',
    },
  },
} as const

const FEATURE_ICONS = [Aperture, Blocks, Languages, Gauge]

export function Home() {
  const [lang, setLang] = useState<Lang>(() => (readPreference('lg-docs-lang') === 'en' ? 'en' : 'zh'))
  const [dark, setDark] = useState(() => readPreference('lg-docs-theme') === 'dark')
  const t = COPY[lang]
  const demoHref = '#zh' + (dark ? '-dark' : '')

  useEffect(() => {
    document.documentElement.lang = htmlLang[lang]
    document.documentElement.dataset.lgTheme = dark ? 'dark' : 'light'
    document.title = (lang === 'zh' ? '液态玻璃 UI' : 'Liquid Glass UI') + ' · React 组件库'
    saveLang(lang)
    savePreference('lg-docs-theme', dark ? 'dark' : 'light')
  }, [lang, dark])

  const ctas = (footer = false) => (
    <div className={'home-ctas' + (footer ? ' home-ctas--center' : '')}>
      <a className="home-cta home-cta--primary" href={demoHref}>
        <Play size={17} strokeWidth={2} aria-hidden="true" />
        <span>{t.live}</span>
        <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
      </a>
      <a className="home-cta home-cta--glass" href="#/components">
        <BookOpen size={17} strokeWidth={1.8} aria-hidden="true" />
        <span>{t.api}</span>
      </a>
    </div>
  )

  return (
    <GlassConfigProvider theme={dark ? 'dark' : 'light'} locale={glassLocales[lang]}>
      <div className="home">
        <div className="home-backdrop" aria-hidden="true" />
        <a className="home-skip" href="#home-main">
          {lang === 'zh' ? '跳到主要内容' : 'Skip to content'}
        </a>

        <header className="home-header">
          <div className="home-header__inner">
            <a className="home-brand" href="#/" aria-label="Liquid Glass UI">
              <img src="./art/drop.webp" alt="" />
              <span>Liquid Glass UI</span>
            </a>
            <nav className="home-nav" aria-label={lang === 'zh' ? '主导航' : 'Main navigation'}>
              <a href="#/" aria-current="page">
                {t.nav.home}
              </a>
              <a href="#/guide">{t.nav.guide}</a>
              <a href="#/components">{t.nav.components}</a>
              <a href="#/theme">{t.nav.theme}</a>
              <a href={demoHref}>{t.nav.demo}</a>
            </nav>
            <div className="home-tools">
              <button
                type="button"
                className="home-iconbtn home-lang"
                aria-label={t.langLabel}
                onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
              >
                {lang === 'zh' ? 'EN' : '中'}
              </button>
              <button
                type="button"
                className="home-iconbtn home-mode"
                aria-label={t.themeLabel}
                onClick={() => setDark(!dark)}
              >
                {dark ? <Sun size={18} strokeWidth={1.8} /> : <Moon size={18} strokeWidth={1.8} />}
              </button>
            </div>
          </div>
        </header>

        <main id="home-main" className="home-main">
          <section className="home-hero" aria-labelledby="home-title">
            <div className="home-hero__copy">
              <span className="home-eyebrow">
                <i aria-hidden="true" />
                {t.eyebrow}
              </span>
              <h1 id="home-title">{t.title}</h1>
              <p className="home-lead">{t.lead}</p>
              <ul className="home-meta" aria-label={lang === 'zh' ? '项目概览' : 'Project facts'}>
                {t.meta.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              {ctas()}
              <p className="home-note">{t.note}</p>
            </div>

            <div className="home-hero__visual">
              <div className="home-stage">
                <div className="home-stage__head">
                  <span className="home-stage__tag">
                    <i aria-hidden="true" />
                    {t.stageTop}
                  </span>
                  <span className="home-stage__hint">{t.stageHint}</span>
                </div>
                <Lens className="home-lens" text={t.stageText} label={t.lensLabel} />
                <HomeControls save={t.save} saved={t.saved} notify={t.notify} />
              </div>
            </div>
          </section>

          <section className="home-why" aria-labelledby="home-why-title">
            <div className="home-why__head">
              <span className="home-eyebrow home-eyebrow--plain">{t.whyEyebrow}</span>
              <h2 id="home-why-title">{t.whyTitle}</h2>
              <p>{t.whyLead}</p>
            </div>
            <div className="home-features">
              {t.features.map(([title, body], i) => {
                const Icon = FEATURE_ICONS[i]
                return (
                  <GlassCard key={title} className="home-feature">
                    <span className="home-feature__icon" aria-hidden="true">
                      <Icon size={21} strokeWidth={1.7} />
                    </span>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </GlassCard>
                )
              })}
            </div>
          </section>

          <section className="home-band-wrap" aria-labelledby="home-band-title">
            <div className="home-band">
              <h2 id="home-band-title">{t.bandTitle}</h2>
              <p>{t.bandLead}</p>
              {ctas(true)}
            </div>
          </section>
        </main>

        <footer className="home-footer">
          <div className="home-footer__inner">
            <span className="home-footer__brand">
              <img src="./art/drop.webp" alt="" />
              Liquid Glass UI
            </span>
            <nav aria-label={lang === 'zh' ? '页脚导航' : 'Footer navigation'}>
              <a href="#/guide">{t.footerLinks.guide}</a>
              <a href="#/components">{t.footerLinks.components}</a>
              <a href={demoHref}>{t.footerLinks.demo}</a>
              <a href="#/vue">{t.footerLinks.vue}</a>
              <a href="https://github.com/nikexiaobai/liquid-glass-ui" target="_blank" rel="noreferrer">
                {t.footerLinks.source}
              </a>
            </nav>
            <small>{t.footer}</small>
          </div>
        </footer>

        <GlassToaster />
      </div>
    </GlassConfigProvider>
  )
}

function HomeControls({ save, saved, notify }: { save: string; saved: string; notify: string }) {
  const [enabled, setEnabled] = useState(true)
  return (
    <div className="home-controls">
      <label className="home-controls__switch">
        <span>{notify}</span>
        <GlassSwitch checked={enabled} onChange={setEnabled} aria-label={notify} />
      </label>
      <GlassButton size="sm" variant="tinted" onClick={() => toast.success(saved)}>
        {save}
      </GlassButton>
    </div>
  )
}
