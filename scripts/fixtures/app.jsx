import React, { useState } from 'react'
import {
  GlassButton,
  GlassCard,
  GlassConfigProvider,
  GlassDrawer,
  GlassForm,
  GlassFormItem,
  GlassInput,
  GlassModal,
  GlassPopover,
  GlassSelect,
  GlassSlider,
  GlassTable,
  GlassUpload,
  GlassProTable,
  GlassVirtualList,
  GlassSegmented,
  GlassQRCode,
  GlassTree,
  zhCN,
  useGlassWatch,
  useGlassFormInstance,
  useGlassBreakpoint,
} from 'liquid-glass-ui'

function FieldPreview() {
  const store = useGlassFormInstance()
  const name = useGlassWatch('user.name', store)
  return <output data-testid="name">{name}</output>
}

const choices = Array.from({ length: 10000 }, (_, i) => ({ label: 'Item ' + (i + 1), value: String(i + 1) }))
const rows = Array.from({ length: 20 }, (_, id) => ({ id, name: 'Project ' + id }))

function ObservedList() {
  const [range, setRange] = useState([0, 0])
  return (
    <section data-testid="observed">
      <output>{range.join('–')}</output>
      <GlassVirtualList
        data={rows}
        itemKey="id"
        height={90}
        itemHeight={35}
        renderItem={(row) => row.name}
        onRangeChange={(start, end) => {
          setRange([start, end])
          return (window.ranges ??= []).push([start, end])
        }}
      />
    </section>
  )
}

export function Fixture() {
  const [open, setOpen] = useState(true)
  const [files, setFiles] = useState([])
  const [disabled, setDisabled] = useState(false)
  const [current, setCurrent] = useState('1')
  const [query, setQuery] = useState(0)
  const [total, setTotal] = useState(12)
  const [size, setSize] = useState(5)
  const screen = useGlassBreakpoint()
  return (
    <GlassConfigProvider theme="dark" locale={zhCN} tokens={{ accent: '#d52b6c', radius: 16 }}>
      <main>
        <GlassModal open={open} title="Hydrated" closable onClose={() => setOpen(false)}>
          <GlassSelect aria-label="Modal selection" options={choices.slice(0, 3)} />
        </GlassModal>
        <output data-testid="breakpoint">{screen.md ? 'wide' : 'narrow'}</output>
        <GlassButton onClick={() => setOpen(true)}>Open modal</GlassButton>
        <GlassButton onClick={() => setDisabled(!disabled)}>Toggle disabled</GlassButton>
        <GlassConfigProvider disabled={disabled} theme="light" size="sm">
          <GlassButton variant="tinted">Local action</GlassButton>
          <GlassSegmented options={choices.slice(0, 3)} />
        </GlassConfigProvider>
        <GlassForm
          initialValues={{ user: { name: 'Lily' } }}
          onFinish={(v) => {
            window.submitResult = v
          }}
        >
          <GlassFormItem label="Name" name="user.name" required>
            <GlassInput />
          </GlassFormItem>
          <GlassFormItem
            label="Confirm name"
            name="check"
            dependencies={['user.name']}
            rules={[{ validator: (value, values) => value === values.user.name || 'Mismatch' }]}
          >
            <GlassInput />
          </GlassFormItem>
          <FieldPreview />
          <GlassButton type="submit">Submit</GlassButton>
        </GlassForm>
        <GlassSelect aria-label="Long list" virtual options={choices} value={current} onChange={setCurrent} />
        <GlassUpload
          id="upload"
          drag
          multiple
          value={files}
          onChange={setFiles}
          accept=".txt"
          action="/upload"
          headers={{ 'X-Test': 'fixture' }}
          name="attachment"
          data={{ category: 'reports' }}
          maxCount={3}
          maxSize={1024}
        />
        <GlassUpload
          id="custom"
          customRequest={async ({ file, onProgress, signal }) => {
            onProgress(35)
            return new Promise((resolve, reject) => {
              const timer = setTimeout(() => resolve(file.name), 5000)
              signal.addEventListener('abort', () => {
                window.uploadCancelled = true
                clearTimeout(timer)
                reject(new Error('cancelled'))
              })
            })
          }}
        />
        <GlassButton onClick={() => setQuery((n) => n + 1)}>Next query</GlassButton>
        <GlassProTable
          rowKey="id"
          requestKey={query}
          columns={[{ key: 'name', title: 'Name' }]}
          request={async (params, signal) => {
            if (query === 1) {
              signal.addEventListener('abort', () => {
                window.cancelled = true
              })
              await new Promise((r) => setTimeout(r, 450))
            }
            return { data: [{ id: query, name: 'Query ' + query }], total: 1 }
          }}
        />
        <GlassTable
          rowKey="id"
          data={rows}
          columns={[{ key: 'name', title: 'Name' }]}
          pagination={{ pageSize: 5 }}
        />
        <section data-testid="server-pages">
          <GlassButton onClick={() => setTotal(6)}>Shrink</GlassButton>
          <GlassButton onClick={() => setSize(3)}>Resize page</GlassButton>
          <GlassProTable
            search={false}
            rowKey="id"
            pageSize={size}
            requestKey={total}
            columns={[{ key: 'name', title: 'Name' }]}
            request={async ({ page, pageSize }) => ({
              total,
              data: rows.slice(0, total).slice((page - 1) * pageSize, page * pageSize),
            })}
          />
        </section>
        <GlassTree treeData={[{ key: '1', title: 'Root' }]} />
        <ObservedList />
        <GlassSlider
          aria-label="Range commit"
          defaultValue={25}
          style={{ width: 320 }}
          onChange={(value) => {
            ;(window.sliderValues ??= []).push(value)
          }}
          onChangeComplete={(value) => {
            ;(window.sliderCommits ??= []).push(value)
          }}
        />
        <GlassPopover content="Test">
          <GlassButton>Trigger</GlassButton>
        </GlassPopover>
        <GlassDrawer open={false} onClose={() => {}} />
        <GlassCard>
          <GlassQRCode value="液态玻璃 · Liquid Glass UI" size={280} />
        </GlassCard>
      </main>
    </GlassConfigProvider>
  )
}
