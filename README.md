# Liquid Glass UI

**English** | [简体中文](./README.zh-CN.md) | [Component mapping and migration](./COMPATIBILITY.md)

React and TypeScript components with translucent surfaces, edge highlights and optical refraction. The library has **92 named component exports and 103 live examples**. Counts include child components, providers and advanced compositions. React and React DOM are the only peers. The icon and QR implementations ship with the library.

![Liquid Glass UI button examples in the English documentation, dark theme](./docs/preview-en.png)

## Run the documentation

Use a supported Node.js release in the 20.19+ or 22.12+ range and npm. The library targets React 18 and 19, with ES modules and TypeScript declarations.

```sh
git clone https://github.com/nikexiaobai/liquid-glass-ui.git
cd liquid-glass-ui
npm ci
npm run dev -- --port 5199
```

Open [the docs](http://localhost:5199/) and press ⌘ K or Ctrl K to find a component by its Chinese or English name. Each page has live examples, copyable TSX and a typed API reference. You can switch language, theme and preview background.

- [Overview](http://localhost:5199/#/components) · [Guide](http://localhost:5199/#/guide) · [Theme editor](http://localhost:5199/#/theme)
- [Form validation](http://localhost:5199/#/components/form) · [Fixed columns and virtual tables](http://localhost:5199/#/components/table) · [10,000-row list](http://localhost:5199/#/components/virtual-list)
- The second [ProTable example](http://localhost:5199/#/components/pro-table) combines creation, editing, duplicate detection, date ranges, local attachments and confirmed deletion. Reloading the page resets the sample data.
- The [playground](http://localhost:5199/#en) keeps the draggable lens and grouped controls. Use arrow keys to move the lens, Shift for larger steps, and Home to reset it.

## Use the package

Build a local archive or install the supplied `.tgz` directly. Replace the example path with its location on your machine.

```sh
# In the library repository. npm pack builds the package automatically.
npm pack

# In your application
npm install /path/to/liquid-glass-ui-0.1.0.tgz
```

Import the stylesheet once at your app entry. In a React Server Components framework, use interactive controls inside a client component.

```tsx
import { GlassButton, GlassCard, GlassConfigProvider, GlassToaster, toast, enUS } from 'liquid-glass-ui'
import 'liquid-glass-ui/style.css'

export default function Example() {
  return (
    <GlassConfigProvider locale={enUS} theme="light" tokens={{ accent: '#1464ff' }}>
      <GlassCard flatChildren>
        <GlassButton variant="tinted" onClick={() => toast.success('Saved')}>Save</GlassButton>
      </GlassCard>
      <GlassToaster />
    </GlassConfigProvider>
  )
}
```

Mount one `GlassToaster` for global `toast` calls. For independent regions, use `useGlassApp()` inside each `GlassApp` to access its own messages, notifications and confirmation queue.

## Components

All names in this table have the `Glass` prefix in code. For example, import `GlassTable` and `GlassTableProps<T>` for Table.

| Group | Components |
| --- | --- |
| General (5) | `Button` · `FloatButton` · `Icon` · `Typography` · `Surface` |
| Layout (8) | `Divider` · `Flex` · `Grid` · `Col` · `Layout` · `Masonry` · `Space` · `Splitter` |
| Navigation (9) | `Navbar` · `Sider` · `Menu` · `Breadcrumb` · `Tabs` · `Anchor` · `DropdownMenu` · `Pagination` · `Steps` |
| Data entry (24) | `Form` · `FormItem` · `FormList` · `Input` · `Textarea` · `InputNumber` · `Select` · `AutoComplete` · `Cascader` · `Checkbox` · `Radio` · `RadioGroup` · `Switch` · `Slider` · `Stepper` · `ColorPicker` · `DatePicker` · `RangePicker` · `TimePicker` · `Mentions` · `Rate` · `Transfer` · `TreeSelect` · `Upload` |
| Data display (23) | `Table` · `VirtualList` · `Tree` · `Card` · `Accordion` · `Avatar` · `AvatarGroup` · `Badge` · `Calendar` · `Carousel` · `Descriptions` · `Empty` · `Image` · `List` · `ListItem` · `Popover` · `QRCode` · `Segmented` · `Statistic` · `Tag` · `Timeline` · `Tooltip` · `Tour` |
| Feedback (11) | `Alert` · `Drawer` · `Modal` · `Toaster` · `Notification` · `Popconfirm` · `Progress` · `Result` · `Skeleton` · `Spinner` · `Watermark` |
| Utilities (5) | `Affix` · `App` · `BorderBeam` · `ConfigProvider` · `LocaleProvider` |
| Advanced (7) | `ProLayout` · `PageContainer` · `ProForm` · `ProTable` · `EditableTable` · `ProDescriptions` · `ProList` |

## Forms and data

```tsx
import { GlassForm, GlassFormItem, GlassInput, GlassButton, useGlassForm } from 'liquid-glass-ui'

export function Account() {
  const form = useGlassForm<{ email: string }>()
  return (
    <GlassForm form={form} initialValues={{ email: '' }} validateTrigger="blur"
      onFinish={values => console.log(values.email)}>
      <GlassFormItem name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
        <GlassInput type="email" clearable />
      </GlassFormItem>
      <GlassButton type="submit" variant="tinted">Save</GlassButton>
    </GlassForm>
  )
}
```

- `GlassFormItem` accepts paths like `['members', 0, 'email']`. Pass `valuePropName="checked"` for checkboxes and switches. Use `GlassFormList` for repeated fields and `useGlassWatch` for field subscriptions.
- Validators receive `(value, values, signal)`. A new check or an edit cancels obsolete work. When calling `validateFields()` yourself, check `GlassValidationError.outOfDate` for a superseded result.
- `GlassDatePicker` uses local `YYYY-MM-DD` strings. `GlassRangePicker` takes a pair of dates. `GlassTimePicker` uses `HH:mm` or `HH:mm:ss`. All three return `null` on clear.
- `GlassUpload` keeps files local by default. Set `action` for a multipart POST or `customRequest` to handle progress and cancellation yourself. File limits use bytes.
- `GlassTable` accepts `data`, `rowKey` and `columns` with sorting, filters, selection, sticky columns, expansion and pagination. For server-side queries, return `{ data, total }` from `GlassProTable`’s `request(query, signal)`. Change `requestKey` to refetch when external parameters change.

## Performance and material

```tsx
import { GlassVirtualList } from 'liquid-glass-ui'

const records = Array.from({ length: 10000 }, (_, id) => ({ id, title: 'Record ' + (id + 1) }))

export function Records() {
  return (
    <GlassVirtualList height={320} itemHeight={40} itemKey="id" data={records}
      renderItem={item => <div>{item.title}</div>} />
  )
}
```

Use stable keys and fixed row heights. With `GlassTable virtual`, set `rowHeight` and `maxHeight`. Providing `expandedRowRender` disables table windowing. Keep editable state outside virtual rows, since only visible and nearby rows stay mounted. Select and tree lists automatically window more than 100 matching items.

A detailed backdrop makes refraction visible. Chromium uses SVG displacement maps. Safari and Firefox use blur and rim lighting. Set `tokens={{ refraction: 0 }}` to skip displacement. Ancestors with `opacity`, `filter` or `mask` may limit the backdrop that the glass can sample. `GlassCard flatChildren` shares a backdrop across nested controls while portaled overlays keep their own material. The renderer shares textures for matching shapes and stretches an existing texture until a resize settles.

For custom surfaces use `useLiquidGlass`. System reduced-motion and reduced-transparency preferences are respected. Test contrast and frame pacing on your actual background and device.

```tsx
import { useLiquidGlass } from 'liquid-glass-ui'

export function Panel() {
  const glass = useLiquidGlass<HTMLDivElement>({ radius: 20, refraction: 40 })
  return <div className="lg-glass" ref={glass.ref} style={glass.style}>{glass.filter}Content</div>
}
```

## Language, themes and types

- Built-in labels default to English. Pass `enUS` or `zhCN` to `GlassLocaleProvider` or `GlassConfigProvider`. Translate your own labels in the app. You can customize a `GlassLocale` and override its `messages`.
- Nest `GlassConfigProvider` to configure `theme`, `tokens`, `size`, `disabled`, `motion`, `direction` and `getPopupContainer`. Portals inherit their scope. Token values for `blur` and `refraction` are multipliers. `radius` is in CSS pixels. You can also use `data-lg-theme` or follow the OS.
- `GetProps`, `GetProp` and `GetRef` extract prop and ref types. `useGlassBreakpoint` exposes `xs / sm / md / lg / xl / xxl` and hydrates from the xs snapshot.

## Verification

```sh
npm run typecheck
npm run format:check
npm run build           # ESM, declarations and CSS in dist/
npm run build:demo      # serve demo-dist/ over HTTP
npm run check:package   # unpack, type-check examples, SSR and tree-shaking checks
npm run check:examples  # hydrate every copied example in both languages from the packed library
npm run check:docs      # bilingual pages, narrow layouts, preview accessibility and API tables
npm test                # production builds and behavior tests
npm run perf            # 3 rounds of about 6 seconds per interaction by default
npm run perf:matrix     # 48 short and sustained desktop/touch runs, with a filterable HTML report
```

Browser tests use local Chrome or `CHROME_PATH`. The performance suite tests scrolling the playground, dragging the lens and the slider, scrolling documentation, and scrolling a virtual table and list. Use `PERF_CASES` to select from `scroll,lens,slider,docs,table,list`.

For optional cross-browser checks, run `npx playwright-core install webkit firefox`, then `npm run check:browsers`. Include a locally installed Edge with `BROWSERS=chrome,msedge,webkit,firefox`. Playwright WebKit results do not establish Safari or iOS device performance.

```sh
PERF_CASES=table,list PERF_MS=12000 PERF_ROUNDS=3 npm run perf
PERF_MOBILE=1 PERF_HASH='#en-dark' PERF_REPORT=output/playwright/touch.json npm run perf
npm run perf:report -- output/playwright/perf.json output/playwright/touch.json
```

The report at `output/playwright/perf.json` separates full-frame intervals, raw draw intervals and sliding one-second frame counts. Each run checks a P80 full-frame interval of at most one 60 Hz refresh, at least 80% complete refreshes, a P80 of 60 complete frames in overlapping 60-tick windows and fewer than six consecutive missed refreshes. Chrome-reported drops count against the result. Virtual scrolling also checks actual travel, DOM bounds and visible coverage. Mobile mode simulates a touch viewport in headless Chrome. Physical devices need separate measurements.

`npm run perf:matrix` writes JSON files and `performance.html` to `output/playwright/matrix/`. Choose another directory via `PERF_DIR`. A failed check still produces a report and returns a nonzero exit code. Interrupted groups leave a file ending in `.partial`. Run performance tests separately from builds to reduce contention.

Use `onChange` for live slider previews. For expensive data filters or settings changes, `onChangeComplete` runs on a native commit after dragging or using the keyboard.

## License

[MIT](./LICENSE) · [Third-party licenses](./THIRD_PARTY_LICENSES.md)
