import { useState } from 'react'
import {
  GlassButton,
  GlassCard,
  GlassConfigProvider,
  GlassInput,
  GlassSlider,
  GlassSwitch,
  GlassSpace,
  GlassSegmented,
  zhCN,
  enUS,
  toast,
} from '../../src'
import { CodeBlock } from './Example'

export function Guide({ zh }: { zh: boolean }) {
  return (
    <article className="doc-article doc-guide">
      <h1>{zh ? '快速上手' : 'Getting started'}</h1>
      <p className="doc-intro">
        {zh
          ? 'Liquid Glass UI 为 React 18 和 19 提供可组合的液态玻璃组件。'
          : 'Compose liquid glass interfaces for React 18 and 19.'}
      </p>
      <h2>{zh ? '安装' : 'Install'}</h2>
      <p>
        {zh
          ? '在仓库根目录构建本地安装包，然后在你的项目中安装生成的 .tgz 文件。'
          : 'Build a local archive from the repository, then install the resulting .tgz in your app.'}
      </p>
      <CodeBlock
        code={
          'npm ci\nnpm pack\n\n# ' +
          (zh ? '在应用目录中执行' : 'From your app') +
          '\nnpm install /path/to/liquid-glass-ui-0.1.0.tgz'
        }
        zh={zh}
      />
      <h2>{zh ? '第一个组件' : 'First component'}</h2>
      <CodeBlock
        code={`import { GlassButton, GlassConfigProvider, ${zh ? 'zhCN' : 'enUS'} } from 'liquid-glass-ui'
import 'liquid-glass-ui/style.css'

export default function App() {
  return (
    <GlassConfigProvider locale={${zh ? 'zhCN' : 'enUS'}} theme="light">
      <GlassButton variant="tinted">${zh ? '保存' : 'Save'}</GlassButton>
    </GlassConfigProvider>
  )
}`}
        zh={zh}
      />
      <h2>{zh ? '材质与性能' : 'Material and performance'}</h2>
      <p>
        {zh
          ? '玻璃需要有层次的背景。Chromium 支持 SVG 折射，Safari 和 Firefox 保留模糊与高光。大面积内容中可给 GlassCard 设置 flatChildren，共用一层背景。开启系统的降低透明度后会停用背景滤镜。'
          : 'Use a detailed background. Chromium supports SVG refraction. Safari and Firefox retain blur and the rim highlight. Group controls under GlassCard with flatChildren to share a backdrop. Reduced transparency disables the filters.'}
      </p>
      <p>
        {zh
          ? '一万行等高数据可以使用虚拟列表或表格的 virtual 属性。展开行会切回整页渲染。请给每行设置稳定的键，并把行内编辑状态保存在列表外。'
          : 'For large fixed-height collections, use a virtual list or the virtual table option. Row expansion disables windowing. Keep stable keys and store edits outside the mounted rows.'}
      </p>
      <a href="#/components/virtual-list">{zh ? '万行虚拟列表' : 'Virtual list with 10,000 rows'} →</a>
      <h2>{zh ? '组合使用组件' : 'Putting components together'}</h2>
      <p>
        {zh
          ? '项目清单示例用 ProTable 处理检索，用抽屉里的 ProForm 校验重名、选择日期和附加本地文件，删除前再进行确认。刷新页面可重置数据。'
          : 'The project example combines ProTable search and a ProForm drawer with name validation, date selection and local files. Deleting a project requires confirmation. Reload the page to reset the data.'}
      </p>
      <a href="#/components/pro-table">{zh ? '试用项目清单' : 'Try the project table'} →</a>
      <h2>{zh ? '提示与弹层' : 'Messages and overlays'}</h2>
      <p>
        {zh
          ? '全局 toast 需要在应用入口挂载一次 GlassToaster。需要多个独立区域时，在各自的 GlassApp 内使用 useGlassApp()。弹层会继承区域的主题和语言。'
          : 'Mount one GlassToaster in the app for global toasts. For independent scopes, use useGlassApp() under each GlassApp. Overlays inherit the local theme and language.'}
      </p>
      <a href="#/components/app">
        {zh ? '查看消息、通知和确认对话框' : 'See messages, notifications and confirmations'} →
      </a>
      <h2>{zh ? '组件类型与引用' : 'Component types and refs'}</h2>
      <p>
        {zh
          ? '从组件或现有属性类型中提取单个属性、回调返回值和引用实例。'
          : 'Extract a prop, callback result or ref from a component or an existing props object.'}
      </p>
      <CodeBlock
        zh={zh}
        code={`import { GlassButton, GlassSelect } from 'liquid-glass-ui'
import type { GetRef, GetProps, GetProp } from 'liquid-glass-ui'

type ButtonProps = GetProps<typeof GlassButton>
type ButtonRef = GetRef<typeof GlassButton>
type Option = GetProp<typeof GlassSelect, 'options'>[number]
type ClickResult = GetProp<ButtonProps, 'onClick', 'Return'>`}
      />
      <h2>{zh ? '响应式布局' : 'Responsive layouts'}</h2>
      <p>
        {zh
          ? '栅格、瀑布流和描述列表共用六档断点。服务端首帧按 xs 渲染，客户端监听宽度变化。'
          : 'Grids, masonry and descriptions share six breakpoints. The server renders the xs snapshot first.'}
      </p>
      <CodeBlock
        zh={zh}
        code={`import { GlassGrid, GlassCard, useGlassBreakpoint } from 'liquid-glass-ui'

export default function Example() {
  const { md } = useGlassBreakpoint()
  return (
    <GlassGrid columns={{ xs: 1, sm: 2, md: 3 }} gap={md ? 20 : 12}>
      {['A', 'B', 'C'].map(label => <GlassCard key={label}>{label}</GlassCard>)}
    </GlassGrid>
  )
}`}
      />
      <h2>{zh ? '表单联动' : 'Watching form fields'}</h2>
      <p>
        {zh
          ? '在表单内部，useGlassFormInstance 可以获取当前实例。useGlassWatch 只订阅所需字段的值。'
          : 'Inside a form, get its instance with useGlassFormInstance and subscribe to individual values with useGlassWatch.'}
      </p>
      <CodeBlock
        zh={zh}
        code={`import { GlassForm, GlassFormItem, GlassInput, useGlassFormInstance, useGlassWatch } from 'liquid-glass-ui'

function Preview() {
  const form = useGlassFormInstance<{ name: string }>()
  const name = useGlassWatch<string>('name', form)
  return <output>{name}</output>
}

export default function Example() {
  return (
    <GlassForm initialValues={{ name: 'Alex' }}>
      <GlassFormItem name="name" label="Name"><GlassInput /></GlassFormItem>
      <Preview />
    </GlassForm>
  )
}`}
      />
      <a href="#/components/button">{zh ? '查看组件示例' : 'Explore examples'} →</a>
    </article>
  )
}

export function Theme({ zh }: { zh: boolean }) {
  const [accent, setAccent] = useState('#1464ff')
  const [dark, setDark] = useState(false)
  const [blur, setBlur] = useState(10)
  const [refract, setRefract] = useState(10)
  const [radius, setRadius] = useState(24)
  const [size, setSize] = useState<'sm' | 'md' | 'lg'>('md')
  const tokens = { accent, blur: blur / 10, refraction: refract / 10, radius }
  const reset = () => {
    setAccent('#1464ff')
    setDark(false)
    setBlur(10)
    setRefract(10)
    setRadius(24)
    setSize('md')
  }
  return (
    <article className="doc-article doc-guide">
      <h1>{zh ? '主题编辑器' : 'Theme editor'}</h1>
      <p className="doc-intro">
        {zh
          ? '调整材质与控件，复制配置到你的项目。'
          : 'Tune the material and controls, then copy the configuration into your app.'}
      </p>
      <div className="doc-theme-grid">
        <GlassConfigProvider locale={zh ? zhCN : enUS} tokens={tokens} theme={dark ? 'dark' : 'light'} size={size}>
          <div className="doc-scene" data-wall="tide">
            <GlassCard flatChildren style={{ width: 'min(320px,100%)', padding: 24 }}>
              <GlassSpace vertical size="middle" style={{ width: '100%' }}>
                <strong>{zh ? '邀请团队成员' : 'Invite a teammate'}</strong>
                <GlassInput
                  aria-label={zh ? '邮箱地址' : 'Email address'}
                  placeholder={zh ? '邮箱地址' : 'Email address'}
                  type="email"
                />
                <GlassButton variant="tinted" onClick={() => toast.success(zh ? '主题预览' : 'Theme preview')}>
                  {zh ? '邀请' : 'Invite'}
                </GlassButton>
              </GlassSpace>
            </GlassCard>
          </div>
        </GlassConfigProvider>
        <div className="doc-options">
          <label>
            {zh ? '主题色' : 'Accent'}{' '}
            <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
          </label>
          <label>
            {zh ? '深色' : 'Dark'}
            <GlassSwitch checked={dark} onChange={setDark} />
          </label>
          <label>
            {zh ? '圆角' : 'Radius'} <b>{radius}px</b>
            <GlassSlider value={radius} max={40} onChange={setRadius} />
          </label>
          <label>
            {zh ? '模糊' : 'Blur'} <b>{blur / 10}×</b>
            <GlassSlider value={blur} max={24} onChange={setBlur} />
          </label>
          <label>
            {zh ? '折射' : 'Refraction'} <b>{refract / 10}×</b>
            <GlassSlider value={refract} max={24} onChange={setRefract} />
          </label>
          <GlassSegmented
            aria-label={zh ? '控件尺寸' : 'Control size'}
            block
            value={size}
            onChange={(s) => setSize(s as typeof size)}
            options={['sm', 'md', 'lg'].map((value) => ({ label: value, value }))}
          />
          <button className="doc-link" onClick={reset}>
            {zh ? '恢复默认值' : 'Restore defaults'}
          </button>
        </div>
      </div>
      <CodeBlock
        zh={zh}
        code={`<GlassConfigProvider
  locale={${zh ? 'zhCN' : 'enUS'}}
  theme="${dark ? 'dark' : 'light'}"
  size="${size}"
  tokens={${JSON.stringify(tokens, null, 2)}}
>
  <App />
</GlassConfigProvider>`}
      />
    </article>
  )
}
