import { useRef, useState } from 'react'
import {
  GlassNavbar,
  GlassMenu,
  GlassBreadcrumb,
  GlassTabs,
  GlassDropdownMenu,
  GlassButton,
  GlassPagination,
  GlassSteps,
  GlassIcon,
  GlassCard,
  GlassSpace,
  GlassAnchor,
  GlassFlex,
  toast,
} from '../../../src'
type ExampleProps = { zh: boolean }

export function Navbar({ zh }: ExampleProps) {
  const [active, setActive] = useState('0')
  const labels = zh ? ['主页', '收藏', '设置'] : ['Home', 'Saved', 'Settings']
  return (
    <GlassNavbar
      active={active}
      onChange={setActive}
      items={labels.map((label, i) => ({ key: String(i), label }))}
    />
  )
}

export function Menu({ zh }: ExampleProps) {
  return (
    <GlassMenu
      style={{ width: 270 }}
      defaultSelectedKey="docs"
      defaultOpenKeys={['project']}
      items={[
        { key: 'home', label: zh ? '概览' : 'Overview', icon: <GlassIcon name="Home" /> },
        {
          key: 'project',
          label: zh ? '项目' : 'Projects',
          icon: <GlassIcon name="Folder" />,
          children: [
            { key: 'docs', label: zh ? '组件文档' : 'Documentation' },
            { key: 'web', label: zh ? '网站' : 'Website' },
          ],
        },
        { key: 'settings', label: zh ? '设置' : 'Settings', icon: <GlassIcon name="Settings" /> },
      ]}
    />
  )
}

export function Breadcrumb({ zh }: ExampleProps) {
  return (
    <GlassBreadcrumb
      items={[
        { label: zh ? '主页' : 'Home', onClick: () => toast(zh ? '主页' : 'Home') },
        { label: zh ? '项目' : 'Projects', onClick: () => toast(zh ? '项目' : 'Projects') },
        { label: zh ? '详情' : 'Details' },
      ]}
    />
  )
}

export function Tabs({ zh }: ExampleProps) {
  return (
    <GlassCard flatChildren>
      <GlassTabs
        aria-label={zh ? '产品信息' : 'Product'}
        items={[
          {
            key: 'overview',
            label: zh ? '概览' : 'Overview',
            content: zh ? '一套液态玻璃组件。' : 'Liquid Glass UI for React.',
          },
          { key: 'specs', label: zh ? '规格' : 'Specs', content: 'React 18 / 19 · TypeScript' },
          { key: 'disabled', label: zh ? '归档' : 'Archive', disabled: true },
        ]}
      />
    </GlassCard>
  )
}

export function Anchor({ zh }: ExampleProps) {
  const area = useRef<HTMLDivElement>(null)
  const labels = zh ? ['介绍', '安装', '主题'] : ['Intro', 'Install', 'Theme']
  return (
    <GlassCard style={{ width: '100%' }} flatChildren>
      <GlassFlex gap={10}>
        <GlassAnchor
          getContainer={() => area.current}
          items={labels.map((title, i) => ({ title, id: 'section-' + i }))}
        />
        <div
          ref={area}
          tabIndex={0}
          role="region"
          aria-label={zh ? '内容' : 'Sections'}
          style={{ height: 156, overflowY: 'auto', flex: 1 }}
        >
          {labels.map((label, i) => (
            <div id={'section-' + i} style={{ height: 156, padding: 12 }} key={label}>
              {label} · {i + 1}
            </div>
          ))}
        </div>
      </GlassFlex>
    </GlassCard>
  )
}

export function DropdownMenu({ zh }: ExampleProps) {
  return (
    <GlassDropdownMenu
      onSelect={toast}
      items={[
        { key: 'copy', label: zh ? '复制' : 'Copy', icon: <GlassIcon name="Copy" /> },
        { key: 'edit', label: zh ? '编辑' : 'Edit', icon: <GlassIcon name="Edit" /> },
        { type: 'divider' },
        { key: 'delete', label: zh ? '删除' : 'Delete', danger: true },
      ]}
    >
      <GlassButton icon={<GlassIcon name="ChevronDown" />} iconPosition="end">
        {zh ? '操作' : 'Actions'}
      </GlassButton>
    </GlassDropdownMenu>
  )
}

export function Pagination() {
  return <GlassPagination total={120} pageSize={10} defaultCurrent={3} showTotal />
}

export function Steps({ zh }: ExampleProps) {
  const [current, setCurrent] = useState(1)
  const titles = zh ? ['创建', '审核', '发布'] : ['Create', 'Review', 'Publish']
  return (
    <GlassCard flatChildren style={{ width: '100%' }}>
      <GlassSpace vertical size="large">
        <GlassSteps items={titles.map((title) => ({ title }))} current={current} />
        <GlassButton onClick={() => setCurrent((current + 1) % titles.length)}>
          {zh ? '下一步' : 'Next'}
        </GlassButton>
      </GlassSpace>
    </GlassCard>
  )
}
