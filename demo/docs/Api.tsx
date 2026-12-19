import { descriptions } from './props'
import { api, linked, aliases, type Prop } from 'virtual:glass-docs'
import { CodeBlock } from './Example'
import type { Entry } from './catalog'

const notes: Record<string, [string, string]> = {
  ...descriptions,
  children: ['显示内容', 'Child content'],
  className: ['自定义类名', 'Additional class'],
  style: ['内联样式', 'Inline styles'],
  variant: ['视觉样式', 'Appearance'],
  size: ['尺寸', 'Size'],
  loading: ['加载中，阻止重复操作', 'Show pending state'],
  block: ['占满可用宽度', 'Fill available width'],
  icon: ['自定义图标', 'Custom icon'],
  color: ['强调色', 'Accent color'],
  shape: ['轮廓形状', 'Shape'],
  iconPosition: ['图标位置', 'Icon position'],
  danger: ['标记高风险操作', 'Destructive action'],
  iconOnly: ['只显示图标，需提供 aria-label', 'Icon only, provide aria-label'],
  name: ['名称或字段路径', 'Name or field path'],
  disabled: ['是否禁用', 'Disable interaction'],
  label: ['显示名称', 'Visible label'],
  data: ['数据源', 'Data records'],
  items: ['子项配置', 'Item definitions'],
  value: ['当前受控值', 'Controlled value'],
  defaultValue: ['非受控初始值', 'Uncontrolled initial value'],
  min: ['最小值', 'Minimum'],
  max: ['最大值', 'Maximum'],
  step: ['步长', 'Step'],
  placeholder: ['未填写时显示的提示', 'Placeholder text'],
  onChange: ['值改变时的回调', 'Called when the value changes'],
  onClose: ['关闭时的回调', 'Called on close'],
  options: ['候选项', 'Available options'],
  onSelect: ['选择时的回调', 'Called on selection'],
  onClick: ['点击回调', 'Click handler'],
  title: ['标题', 'Title'],
  description: ['说明文字', 'Description'],
  open: ['控制显示与隐藏', 'Controlled visibility'],
  placement: ['弹出位置', 'Popup placement'],
  columns: ['列配置', 'Columns'],
  rowKey: ['稳定且唯一的行标识', 'Stable row identifier'],
  width: ['宽度', 'Width'],
  height: ['高度', 'Height'],
  radius: ['圆角半径（像素）', 'Corner radius in px'],
  blur: ['模糊半径', 'Blur radius'],
  refraction: ['折射强度，设为 0 关闭', 'Refraction intensity, 0 to disable'],
  bezel: ['边缘折射区域的宽度', 'Rim width'],
  saturation: ['背景饱和度', 'Backdrop saturation'],
  tint: ['玻璃底色', 'Glass tint'],
  checked: ['选中状态', 'Checked state'],
  defaultChecked: ['初始选中状态', 'Initial checked state'],
  multiple: ['允许多选', 'Allow multiple choices'],
  direction: ['排列方向', 'Direction'],
  gap: ['子项间距', 'Gap'],
  vertical: ['纵向排列', 'Stack vertically'],
  align: ['交叉轴对齐方式', 'Cross-axis alignment'],
  justify: ['主轴对齐方式', 'Main-axis alignment'],
  wrap: ['允许换行', 'Allow wrapping'],
  flatChildren: ['共用外层背景，减少重复滤镜', 'Reuse the parent backdrop'],
  rules: ['校验规则', 'Validation rules'],
  initialValues: ['表单初始值', 'Initial field values'],
  locale: ['语言包', 'Locale pack'],
  theme: ['颜色主题', 'Color scheme'],
  tokens: ['设计变量', 'Design tokens'],
  motion: ['启用动画', 'Enable motion'],
  clearable: ['显示清除按钮', 'Show a clear control'],
  showSearch: ['启用搜索', 'Enable search'],
  searchable: ['启用搜索', 'Enable search'],
  showCount: ['显示字符数', 'Display character count'],
  revealable: ['切换密码可见性', 'Toggle password visibility'],
  status: ['状态', 'Status'],
  total: ['总数', 'Total'],
  pagination: ['分页配置', 'Pagination options'],
  pageSize: ['每页条数', 'Page size'],
  current: ['当前项', 'Current item'],
  'aria-label': ['辅助技术使用的名称', 'Accessible name'],
  'aria-labelledby': ['提供名称的元素 ID', 'ID of the labeling element'],
}
const details: Record<string, Record<string, [string, string]>> = {
  GlassAppInstance: {
    message: ['显示当前应用的提示，使用返回的 ID 关闭', 'Show a message in this app and use its ID for dismissal'],
    notification: ['在当前应用中显示或关闭通知', 'Show or dismiss notifications in this app'],
    modal: ['按调用顺序显示确认对话框，返回操作结果', 'Queue confirmations and await a decision'],
  },
  ToastOptions: {
    duration: ['显示毫秒数，0 表示手动关闭', 'Duration in milliseconds, zero for manual dismissal'],
  },
  Select: {
    value: ['单选使用字符串，多选使用字符串数组', 'String in single mode, array of strings when multiple'],
    virtual: ['默认在匹配选项超过 100 条时启用', 'Enabled automatically above 100 matches'],
  },
  GlassTableSelection: {
    onChange: ['返回所选键和当前数据中可用的所选行', 'Receive selected keys and selected records present in data'],
  },
  GlassProField: {
    visible: [
      '联动字段值改变时决定是否展示。隐藏的值会保留',
      'Evaluate visibility when the dependency changes. Hidden values are retained.',
    ],
  },
  Upload: {
    action: ['接收文件的 POST 地址。不设置时仅本地选择', 'POST endpoint. Omit for local selection'],
    name: ['表单文件字段名', 'Multipart file field name'],
    data: ['随文件提交的额外字段', 'Extra fields for the upload'],
  },
  GlassLocale: { code: ['BCP 47 语言标识，例如 zh-CN', 'BCP 47 language code such as en-US'] },
  GlassTableColumn: {
    filters: ['列菜单的筛选选项', 'Choices shown in the column filter'],
    align: ['单元格文字对齐方式', 'Text alignment in the cell'],
  },
  GlassRule: {
    message: ['校验失败时的提示', 'Message on validation failure'],
    validator: [
      '自定义校验，可返回错误信息或 Promise。第三个参数用于取消过时的校验',
      'Return an error or a promise. The third parameter is an AbortSignal for stale checks.',
    ],
  },
  Calendar: { value: ['本地日期，格式 YYYY-MM-DD', 'Local date in YYYY-MM-DD format'] },
  DatePicker: { value: ['本地日期，格式 YYYY-MM-DD', 'Local date in YYYY-MM-DD format'] },
  TimePicker: { value: ['24 小时制时间，HH:mm 或 HH:mm:ss', '24-hour time in HH:mm or HH:mm:ss'] },
  RangePicker: { value: ['起止日期，清空时为 null', 'Start and end dates, or null when cleared'] },
  Carousel: { current: ['当前幻灯片索引，从 0 开始', 'Zero-based slide index'] },
  Notification: {
    duration: ['自动关闭毫秒数，0 表示不自动关闭', 'Milliseconds until dismissal. Zero keeps it open'],
  },
  BorderBeam: {
    duration: ['旋转一圈所需的秒数', 'Seconds per revolution'],
    delay: ['动画开始前等待的秒数', 'Animation delay in seconds'],
  },
  Splitter: { value: ['第一个面板的宽度或高度百分比', 'First pane size as a percentage'] },
  Table: {
    virtual: [
      '开启固定行高的虚拟滚动。展开行会关闭虚拟化',
      'Window fixed-height rows. Row expansion turns off windowing',
    ],
  },
  Surface: { radius: ['圆角半径，999 为胶囊形', 'Corner radius in pixels. Use 999 for a pill'] },
  GlassTokens: {
    blur: ['各组件模糊半径的倍数', 'Multiplier applied to each blur radius'],
    refraction: ['折射强度倍数，0 关闭折射', 'Refraction multiplier. Zero disables refraction'],
  },
}
function Table({ rows, zh, owner }: { rows: Prop[]; zh: boolean; owner: string }) {
  return (
    <div className="doc-table-wrap">
      <table className="doc-table">
        <thead>
          <tr>
            {(zh ? ['属性', '说明', '类型', '默认值'] : ['Property', 'Description', 'Type', 'Default']).map(
              (t) => (
                <th key={t}>{t}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td>
                <code>{r.key}</code>
                {r.required && (
                  <span className="doc-required" title={zh ? '必填' : 'Required'}>
                    {' '}
                    *
                  </span>
                )}
              </td>
              <td>{(details[owner]?.[r.key] ?? notes[r.key])?.[zh ? 0 : 1] ?? r.doc}</td>
              <td>
                <code>{r.type}</code>
              </td>
              <td>{r.initial === 'NONE' ? '[]' : (r.initial ?? '—')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Api({ item, zh }: { item: Entry; zh: boolean }) {
  const rows = api[item.name] ?? []
  const types = new Set<string>()
  const references = (text: string) => {
    for (const name of text.match(/[A-Za-z]+/g) ?? []) {
      if (
        !types.has(name) &&
        (Object.prototype.hasOwnProperty.call(linked, name) || Object.prototype.hasOwnProperty.call(aliases, name))
      )
        types.add(name)
    }
  }
  if (item.name === 'App') types.add('GlassAppInstance')
  if (item.name === 'Toaster') types.add('ToastOptions')
  for (const p of rows) references(p.type)
  // Set iterators also visit newly added entries, resolving nested definitions
  // in order while avoiding cycles such as recursive tree nodes.
  for (const name of types) {
    if (aliases[name]) references(aliases[name])
    else for (const p of linked[name]) references(p.type)
  }
  const other = [...types].filter((name) => linked[name])
  const definitions = [...types].filter((name) => aliases[name]).map((name) => aliases[name])
  return (
    <div className="doc-api">
      <h2>Glass{item.name}</h2>
      <CodeBlock
        code={`import { Glass${item.name}, type Glass${item.name}Props } from 'liquid-glass-ui'`}
        zh={zh}
      />
      <p>
        {zh
          ? '星号表示必填属性。标准 HTML 属性以导出的 TypeScript 类型为准。'
          : 'An asterisk marks a required prop. See the exported TypeScript type for inherited HTML attributes.'}
      </p>
      <Table owner={item.name} rows={rows} zh={zh} />
      {other.map((name) => (
        <section key={name}>
          <h2>{name}</h2>
          <Table owner={name} rows={linked[name]} zh={zh} />
        </section>
      ))}
      {definitions.length > 0 && (
        <section>
          <h2>{zh ? '关联类型' : 'Related types'}</h2>
          <CodeBlock zh={zh} code={definitions.join('\n\n')} />
        </section>
      )}
    </div>
  )
}
