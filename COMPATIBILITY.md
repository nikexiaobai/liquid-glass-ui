# 从 Ant Design 迁移到 Liquid Glass UI

[中文使用说明](./README.zh-CN.md) · [English guide](./README.md) · [本地交互文档](http://localhost:5199/#/components)

这份对照以 [Ant Design 6.7.4 组件总览](https://ant.design/components/overview-cn/) 的使用场景为参照。Liquid Glass UI 采用独立实现、独立样式和 `Glass` 前缀。迁移时需要调整属性、事件和数据模型。功能覆盖按场景对照，不能据此推断每个 API 都兼容。

Liquid Glass UI has its own React API and CSS. Use the table to find related controls, then check their props and event signatures. The component count includes separate exports for providers and child components. Existing Ant Design applications require migration.

## 按需求查找

同名控件在这里加 `Glass` 前缀即可找到文档，例如 `GlassButton` 和 `GlassDrawer`。下面列出名称、组合方式或行为差异较大的入口。

| 场景 | 常见入口 | 本库入口 | 迁移要点 |
| --- | --- | --- | --- |
| 按钮与图标 | Button、Icon | `GlassButton`、`GlassIcon` | 实色强调使用 `variant="tinted"`。带图标的操作可以传 `icon`，纯图标按钮加 `aria-label`。`glassIcons` 提供常用图标，还可传自定义内容。 |
| 响应式布局 | Row、Col、Layout.Sider | `GlassGrid`、`GlassCol`、`GlassLayout`、`GlassSider` | CSS Grid 默认 24 列。`columns` 和 `span` 支持断点对象。`offset` 用于指定起始列。 |
| 导航操作 | Dropdown、Menu | `GlassDropdownMenu`、`GlassMenu`、`GlassNavbar` | 弹出操作、分层菜单和浮动胶囊导航分别使用不同控件。 |
| 复合字段 | Form.Item、Form.List | `GlassFormItem`、`GlassFormList` | 用 `name` 设置路径，`useGlassForm()` 直接返回实例。复选框与开关传 `valuePropName="checked"`。 |
| 多种文本 | Input.Password、Input.TextArea | `GlassInput`、`GlassTextarea` | 密码用 `type="password" revealable`。输入框接收原生 change 事件，选择器和数字框接收值。 |
| 日期范围 | DatePicker.RangePicker | `GlassRangePicker` | 使用两个本地日期字符串。日期控件没有时区转换逻辑。时间选择为独立的 `GlassTimePicker`。 |
| 选择类 | Select、Radio.Group、TreeSelect | `GlassSelect`、`GlassRadioGroup`、`GlassTreeSelect` | 选择值是字符串。`multiple` 启用多选，返回字符串数组。远程搜索可用 `filterOption={false}`。 |
| 附件 | Upload | `GlassUpload` | 受控列表为 `value`，`onChange` 接收文件列表。无上传端点时文件留在本地。自定义请求接收 `signal` 和 `onProgress`。 |
| 表格 | Table | `GlassTable` | 数据属性为 `data`。列使用 `render(row, index)`。`rowKey` 必填，`pagination` 默认关闭。展开行时停用虚拟化。 |
| 虚拟内容 | Listy、List | `GlassVirtualList`、`GlassList`、`GlassListItem` | 长列表使用固定行高、稳定键和视口高度。分组设置项用普通列表。动态行高不在当前虚拟滚动的支持范围内。 |
| 展开面板 | Collapse | `GlassAccordion` | 以键数组维护已打开项，可配置 `multiple`。 |
| 状态反馈 | Spin、Message | `GlassSpinner`、`GlassToaster`、`toast` | 只挂载一个全局提示容器。局部消息与弹窗使用 `GlassApp` 内的 `useGlassApp()`。 |
| 业务反馈 | Modal、Notification、Popconfirm | `GlassModal`、`GlassNotification`、`GlassPopconfirm` | 弹窗使用 `open` 与 `onClose`。确认逻辑可异步执行，取消、重试和等待状态由控件管理。 |
| 全局配置 | ConfigProvider、App | `GlassConfigProvider`、`GlassLocaleProvider`、`GlassApp` | `tokens` 可调色彩和材质，`locale` 选择内置语言。渲染到外部容器的浮层也继承配置。 |
| 类型工具 | Util | `GetProps`、`GetProp`、`GetRef` | 用 `import type` 导入。支持从组件或已有 Props 类型提取属性和引用。 |

## 常见迁移细节

### 表单

参考 [Ant Design Form](https://ant.design/components/form-cn/)，在[本地表单页](http://localhost:5199/#/components/form)试用字段依赖、异步校验和动态列表。表单变化回调为 `onValuesChange(name, value, all)`。自定义校验器返回错误字符串或 `false` 表示失败，也可返回 Promise。第三个参数是 `AbortSignal`，可传入请求。`initialValues` 只负责初始化，后续更新请调用实例方法。`setFieldsValue` 批量替换顶层字段，局部更新用 `setFieldValue(['user', 'name'], value)`。隐藏字段会保留值，提交时由业务代码决定是否发送。

### 表格

参考 [Ant Design Table](https://ant.design/components/table-cn/)，在[本地表格页](http://localhost:5199/#/components/table)试用固定列、勾选、排序和过滤。传 `manual` 时由使用者完成排序、过滤和分页。`onChange` 返回包含 `sort`、`filters`、`page`、`pageSize` 的对象。选择项回调中的键可以跨页保留，对应记录只取当前 `data` 中可用的行。虚拟行的内容要能容纳在 `rowHeight` 内。多列固定建议为列指定宽度，左右固定区总宽度应小于最窄视口。

### 主题和材质

参考 [Ant Design 主题配置](https://ant.design/docs/react/customize-theme-cn/)。本库使用直接的标记变量和 CSS 自定义属性。[主题编辑器](http://localhost:5199/#/theme)可以生成 `tokens` 配置。玻璃的 `blur` 和 `refraction` 在配置层是倍数，在 `GlassSurface` 和 `useLiquidGlass` 上是像素值。胶囊外观保留完整圆角。系统降低透明度时关闭背景滤镜。颜色要结合实际背景测试，尤其是透明界面上的小字号文本。

### 业务组合

参考 [Pro Components](https://pro-components.antdigital.dev/)。`GlassProLayout` 与 `GlassPageContainer` 提供工作区骨架，`GlassProForm` 按字段配置生成表单，`GlassProTable`、`GlassProList` 和 `GlassProDescriptions` 支持异步数据源。可编辑表格使用 `GlassEditableTable` 和逐行保存。可以从[可运行的项目示例](http://localhost:5199/#/components/pro-table)复制代码，再接入实际数据接口。示例中的操作仅修改内存数据。

## 发布前核对

- 在项目内显式引入 `liquid-glass-ui/style.css`。如果同时使用其他 UI 库，检查全局重置样式和浮层容器。
- 浏览器支持、国际化、焦点返回、网络失败、权限和具体业务校验应在实际应用中复测。
- `npm run check:package` 从归档内容校验导出、文档、类型、服务端渲染和按需打包。`npm test` 覆盖交互，`npm run perf` 提供本机性能基线。
