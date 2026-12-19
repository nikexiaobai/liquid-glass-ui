# Liquid Glass UI · 液态玻璃组件库

[English](./README.md) | **简体中文** | [组件对照与迁移](./COMPATIBILITY.md)

用 React 或 Vue 3 和 TypeScript 构建带折射、模糊和边缘高光的界面。提供 **92 个组件导出和 103 个交互示例**，包含表单、表格、日期、树、上传、弹层和组合组件。计数包含子组件、配置容器和语言容器。React 应用只需提供 React 与 React DOM，图标和二维码生成代码已随包分发；另提供 `liquid-glass-ui/vue` 入口在 Vue 3 中使用全部组件。

![Liquid Glass UI 中文文档中的按钮和尺寸示例，浅色主题](./docs/preview-zh.png)

## 在本地运行

开发需要 Node.js 20.19+ 或 22.12+ 的受支持版本、npm。组件库支持 React 18 和 19，以及 Vue 3.5+，输出 ESM 和 TypeScript 声明。

```sh
git clone https://github.com/nikexiaobai/liquid-glass-ui.git
cd liquid-glass-ui
npm ci
npm run dev -- --port 5199
```

打开 [文档站](http://localhost:5199/)，用 ⌘ K 或 Ctrl K 搜索中英文组件名。每个组件都有运行中的示例、源码、复制按钮和 API。可切换中英文、明暗主题和预览背景。

- [组件总览](http://localhost:5199/#/components) · [快速上手](http://localhost:5199/#/guide) · [主题编辑器](http://localhost:5199/#/theme) · [Vue 3](http://localhost:5199/#/vue)
- [表单校验](http://localhost:5199/#/components/form) · [固定列和万行表格](http://localhost:5199/#/components/table) · [虚拟列表](http://localhost:5199/#/components/virtual-list)
- [项目清单](http://localhost:5199/#/components/pro-table) 的第二个示例可以新建、编辑和删除项目，支持重名校验、日期范围和本地附件。刷新后恢复示例数据。
- [演示场](http://localhost:5199/#zh) 保留可跟随指针移动的液态玻璃透镜和成组的基础控件。把鼠标移入展示区，透镜会跟随；也可用方向键移动、Shift 加速、Home 复位。

## 安装到业务项目

在本仓库执行 `npm pack` 会自动构建出本地压缩包。也可直接使用已生成的 `.tgz`，无须从公共仓库下载同名包。

```sh
# 在组件库目录
npm pack

# 切换到使用组件库的应用目录，将下面的路径换成实际文件路径
npm install /path/to/liquid-glass-ui-0.1.0.tgz
```

在应用入口引入一次样式。使用 React Server Components 的框架时，将交互组件放在客户端组件内。

```tsx
import { GlassButton, GlassCard, GlassConfigProvider, GlassToaster, toast, zhCN } from 'liquid-glass-ui'
import 'liquid-glass-ui/style.css'

export default function Example() {
  return (
    <GlassConfigProvider locale={zhCN} theme="light" tokens={{ accent: '#1464ff' }}>
      <GlassCard flatChildren>
        <GlassButton variant="tinted" onClick={() => toast.success('已保存')}>保存</GlassButton>
      </GlassCard>
      <GlassToaster />
    </GlassConfigProvider>
  )
}
```

静态 `toast` 需要挂载一次 `GlassToaster`。多个应用区域需要互相独立的消息、通知和确认框时，在每个 `GlassApp` 内调用 `useGlassApp()`。

## 在 Vue 3 中使用

组件库提供 `liquid-glass-ui/vue` 入口，覆盖全部 92 个组件导出。它复用同一套 React 实现来渲染界面，因此需要同时安装 `vue`、`react` 和 `react-dom`；样式仍从主包引入。Vue 入口仅支持浏览器端渲染。

```sh
npm install liquid-glass-ui vue react react-dom
```

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { GlassButton, GlassConfigProvider, GlassSwitch, zhCN } from 'liquid-glass-ui/vue'
import 'liquid-glass-ui/style.css'

const enabled = ref(true)
</script>

<template>
  <GlassConfigProvider :locale="zhCN">
    <GlassSwitch v-model="enabled" />
    <GlassButton variant="tinted">保存</GlassButton>
  </GlassConfigProvider>
</template>
```

- 属性与事件回调与 React 版本一致；输入框、选择器、滑块、分段控制器、开关和复选框支持 `v-model`。
- 默认插槽与具名插槽（如 `footer`、`action`、`title`）可直接使用；`GlassConfigProvider` 与 `GlassLocaleProvider` 是原生 Vue 组件，主题和语言会传递给内部所有组件与浮层。
- [文档中的 Vue 3 实时示例](http://localhost:5199/#/vue) 展示了由 Vue 状态驱动的按钮、表单控件、卡片和弹窗。

## 组件目录

下表省略统一前缀 `Glass`，例如 `Table` 的导入名是 `GlassTable`。类型名与组件名对应，例如 `GlassTableProps<T>`。

| 分类 | 组件 |
| --- | --- |
| 通用 (5) | `Button` · `FloatButton` · `Icon` · `Typography` · `Surface` |
| 布局 (8) | `Divider` · `Flex` · `Grid` · `Col` · `Layout` · `Masonry` · `Space` · `Splitter` |
| 导航 (9) | `Navbar` · `Sider` · `Menu` · `Breadcrumb` · `Tabs` · `Anchor` · `DropdownMenu` · `Pagination` · `Steps` |
| 数据录入 (24) | `Form` · `FormItem` · `FormList` · `Input` · `Textarea` · `InputNumber` · `Select` · `AutoComplete` · `Cascader` · `Checkbox` · `Radio` · `RadioGroup` · `Switch` · `Slider` · `Stepper` · `ColorPicker` · `DatePicker` · `RangePicker` · `TimePicker` · `Mentions` · `Rate` · `Transfer` · `TreeSelect` · `Upload` |
| 数据展示 (23) | `Table` · `VirtualList` · `Tree` · `Card` · `Accordion` · `Avatar` · `AvatarGroup` · `Badge` · `Calendar` · `Carousel` · `Descriptions` · `Empty` · `Image` · `List` · `ListItem` · `Popover` · `QRCode` · `Segmented` · `Statistic` · `Tag` · `Timeline` · `Tooltip` · `Tour` |
| 反馈 (11) | `Alert` · `Drawer` · `Modal` · `Toaster` · `Notification` · `Popconfirm` · `Progress` · `Result` · `Skeleton` · `Spinner` · `Watermark` |
| 其他 (5) | `Affix` · `App` · `BorderBeam` · `ConfigProvider` · `LocaleProvider` |
| 高级组件 (7) | `ProLayout` · `PageContainer` · `ProForm` · `ProTable` · `EditableTable` · `ProDescriptions` · `ProList` |

## 表单与数据

```tsx
import { GlassForm, GlassFormItem, GlassInput, GlassButton, useGlassForm } from 'liquid-glass-ui'

export function Account() {
  const form = useGlassForm<{ email: string }>()
  return (
    <GlassForm form={form} initialValues={{ email: '' }} validateTrigger="blur"
      onFinish={values => console.log(values.email)}>
      <GlassFormItem name="email" label="邮箱" rules={[{ required: true }, { type: 'email' }]}>
        <GlassInput type="email" clearable />
      </GlassFormItem>
      <GlassButton type="submit" variant="tinted">保存</GlassButton>
    </GlassForm>
  )
}
```

- `GlassFormItem` 接收字段路径，例如 `['members', 0, 'email']`，复选框和开关使用 `valuePropName="checked"`。`GlassFormList` 管理重复字段。`useGlassWatch` 单独订阅字段值。
- 自定义校验接收 `(value, values, signal)`。值改变或新校验覆盖旧校验时，旧信号被取消。手动调用 `validateFields()` 时可用 `GlassValidationError.outOfDate` 识别过期结果。
- `GlassDatePicker` 使用本地日历日期字符串 `YYYY-MM-DD`，`GlassRangePicker` 使用两个日期的元组，`GlassTimePicker` 返回 `HH:mm` 或 `HH:mm:ss`。清空时返回 `null`。
- `GlassUpload` 默认只选择本地文件。配置 `action` 后通过 POST 发送 multipart 数据，也可用 `customRequest` 接管请求、进度和取消。文件大小限制单位是字节。
- `GlassTable` 以 `data`、`rowKey` 和 `columns` 驱动，支持排序、筛选、选择、固定列、展开和分页。`GlassProTable` 的 `request(query, signal)` 返回 `{ data, total }`，服务端负责查询与分页。`requestKey` 可在外部筛选条件变化时触发重新加载。

## 性能与材质

```tsx
import { GlassVirtualList } from 'liquid-glass-ui'

const records = Array.from({ length: 10000 }, (_, id) => ({ id, title: '记录 ' + (id + 1) }))

export function Records() {
  return (
    <GlassVirtualList height={320} itemHeight={40} itemKey="id" data={records}
      renderItem={item => <div>{item.title}</div>} />
  )
}
```

长列表需固定行高和稳定键。`GlassTable` 开启 `virtual` 时可配 `rowHeight` 和 `maxHeight`。设置 `expandedRowRender` 会关闭表格虚拟化。列表只保留可见行和缓冲区，行内编辑状态应放在列表外。选择器和树形列表默认在匹配行数超过 100 时启用虚拟滚动。

玻璃放在有细节的背景上时，折射最容易看清。Chromium 使用 SVG 位移贴图，Safari 和 Firefox 走模糊和高光路径。设置 `tokens={{ refraction: 0 }}` 可关掉位移。父元素上的 `opacity`、`filter` 和 `mask` 可能限制玻璃能采样的背景。`GlassCard flatChildren` 可让卡片内控件共用一层背景，外部弹层仍有独立的玻璃效果。相同几何参数的折射贴图可以复用，连续改变尺寸时先拉伸已有贴图，稳定后再生成新贴图。

自定义元素可以用 `useLiquidGlass`。组件支持系统的减弱动态效果及降低透明度偏好。请在目标设备和实际背景下检查文字对比度与帧率。

```tsx
import { useLiquidGlass } from 'liquid-glass-ui'

export function Panel() {
  const glass = useLiquidGlass<HTMLDivElement>({ radius: 20, refraction: 40 })
  return <div className="lg-glass" ref={glass.ref} style={glass.style}>{glass.filter}内容</div>
}
```

## 语言、主题和类型

- 默认内置文案为英文。把 `zhCN` 或 `enUS` 传给 `GlassLocaleProvider` 或 `GlassConfigProvider`。业务标题、按钮和自定义内容由应用翻译。自定义语言包可基于 `GlassLocale` 覆盖 `messages`。
- `GlassConfigProvider` 可嵌套配置 `theme`、`tokens`、`size`、`disabled`、`motion`、`direction` 和 `getPopupContainer`。弹层自动继承当前作用域。`blur`、`refraction` 是材质倍数，`radius` 的单位是 CSS 像素。未传主题时可用 `data-lg-theme` 或跟随系统。
- `GetProps`、`GetProp` 和 `GetRef` 提取属性及引用类型。`useGlassBreakpoint` 提供 `xs / sm / md / lg / xl / xxl` 六档断点。服务端先按 xs 渲染，浏览器接管后更新。

## 构建与验证

```sh
npm run typecheck
npm run format:check
npm run build           # dist/，ESM、声明文件及样式
npm run build:demo      # demo-dist/，用 HTTP 静态服务预览
npm run check:package   # 解包，编译全部独立示例，检查服务端渲染和按需打包
npm run check:examples  # 逐条验证安装包的中英文示例在浏览器中接管服务端 HTML
npm run check:docs      # 检查中英文页面、窄屏布局、示例可访问性和属性表
npm test                # 生产构建、组件交互、表单和帧率统计回归
npm run perf            # Chrome 跟踪，默认每个场景 3 轮，每轮约 6 秒
npm run perf:matrix     # 桌面与模拟触控，短时和持续操作，共 48 次，含 HTML 报告
```

浏览器测试使用本地 Chrome，可通过 `CHROME_PATH` 指定可执行文件。性能测试默认覆盖演示场滚动、拖透镜、拖滑块、文档滚动、万行表格及虚拟列表。`PERF_CASES` 用逗号分隔场景，可选 `scroll,lens,slider,docs,table,list`。

可选跨浏览器检查使用 `npx playwright-core install webkit firefox` 安装测试内核，再执行 `npm run check:browsers`。如果本机也有 Edge，可指定 `BROWSERS=chrome,msedge,webkit,firefox`。WebKit 测试无法替代 Safari 或 iOS 真机验证。

```sh
PERF_CASES=table,list PERF_MS=12000 PERF_ROUNDS=3 npm run perf
PERF_MOBILE=1 PERF_HASH='#en-dark' PERF_REPORT=output/playwright/touch.json npm run perf
npm run perf:report -- output/playwright/perf.json output/playwright/touch.json
```

`output/playwright/perf.json` 区分完整帧间隔、原始绘制间隔和一秒窗口帧数。每轮要求完整帧间隔 P80 不超过约 16.67 ms、完整刷新占比至少 80%、连续 60 次刷新的滑动窗口帧数 P80 达到 60，且连续漏帧少于 6 次。部分帧按未完成计算。虚拟滚动还检查真实位移、DOM 行数和视口覆盖。测试使用 60 Hz 无头 Chrome，触控模式模拟手机视口，不代表真机表现。

`npm run perf:matrix` 把各组数据和可筛选的 `performance.html` 写到 `output/playwright/matrix/`，可用 `PERF_DIR` 更改目录。一项未通过也会保留全部结果并返回非零退出码。运行中断时，尚未完成的轮次保留为带 `.partial` 后缀的文件。建议单独运行帧率测试，避免并行构建影响结果。

需要在滑块拖动时更新预览，用 `onChange`。筛选数据、保存设置等耗时操作可以放在 `onChangeComplete`，指针松开或键盘提交后触发。

## 许可

[MIT](./LICENSE) · [第三方许可](./THIRD_PARTY_LICENSES.md)
