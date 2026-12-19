import { useState } from 'react'
import {
  GlassButton,
  GlassIcon,
  GlassSpace,
  GlassFloatButton,
  GlassTypography,
  GlassSurface,
  GlassFlex,
  GlassGrid,
  GlassCol,
  GlassLayout,
  GlassSider,
  GlassMasonry,
  GlassSplitter,
  GlassDivider,
  GlassCard,
  toast,
} from '../../../src'

type ExampleProps = { zh: boolean }

export function Button({ zh }: ExampleProps) {
  return (
    <GlassSpace size={26} wrap>
      <GlassButton variant="tinted" onClick={() => toast.success(zh ? '操作成功' : 'Done')}>
        {zh ? '主要按钮' : 'Primary'}
      </GlassButton>
      <GlassButton onClick={() => toast(zh ? '玻璃按钮' : 'Glass button')}>
        {zh ? '玻璃按钮' : 'Glass'}
      </GlassButton>
      <GlassButton variant="tinted" danger onClick={() => toast.warning(zh ? '谨慎操作' : 'Please confirm first')}>
        {zh ? '危险按钮' : 'Danger'}
      </GlassButton>
      <GlassButton
        iconOnly
        aria-label={zh ? '添加' : 'Add'}
        onClick={() => toast.success(zh ? '已添加' : 'Added')}
      >
        <GlassIcon name="Plus" size="1.55em" />
      </GlassButton>
    </GlassSpace>
  )
}

export function ButtonSizes({ zh }: ExampleProps) {
  return (
    <GlassSpace size={30} wrap>
      {(['sm', 'md', 'lg'] as const).map((size, i) => (
        <GlassButton key={size} size={size} onClick={() => toast(size)}>
          {(zh ? ['小号', '中号', '大号'] : ['Small', 'Medium', 'Large'])[i]}
        </GlassButton>
      ))}
    </GlassSpace>
  )
}

export function ButtonIcons({ zh }: ExampleProps) {
  const [liked, setLiked] = useState(false)
  return (
    <GlassSpace size="middle" wrap>
      <GlassButton icon={<GlassIcon name="Search" />} onClick={() => toast(zh ? '搜索' : 'Search')}>
        {zh ? '搜索' : 'Search'}
      </GlassButton>
      <GlassButton
        variant="tinted"
        iconPosition="end"
        icon={<GlassIcon name="ArrowRight" />}
        onClick={() => toast(zh ? '下一步' : 'Next')}
      >
        {zh ? '继续' : 'Continue'}
      </GlassButton>
      <GlassButton
        iconOnly
        aria-label={zh ? '喜欢' : 'Like'}
        aria-pressed={liked}
        variant={liked ? 'tinted' : 'glass'}
        color="#ef3e71"
        onClick={() => setLiked(!liked)}
      >
        <GlassIcon name="Heart" />
      </GlassButton>
    </GlassSpace>
  )
}

export function ButtonLoading({ zh }: ExampleProps) {
  const [loading, setLoading] = useState(false)
  return (
    <GlassButton
      variant="tinted"
      loading={loading}
      onClick={() => {
        setLoading(true)
        setTimeout(() => setLoading(false), 1500)
      }}
    >
      {loading ? (zh ? '加载中' : 'Loading') : zh ? '点击加载' : 'Click to load'}
    </GlassButton>
  )
}

export function ButtonDisabled({ zh }: ExampleProps) {
  return (
    <GlassSpace size="middle" wrap>
      <GlassButton disabled>{zh ? '禁用' : 'Disabled'}</GlassButton>
      <GlassButton disabled variant="tinted">
        {zh ? '暂不可用' : 'Unavailable'}
      </GlassButton>
    </GlassSpace>
  )
}

export function FloatButton({ zh }: ExampleProps) {
  const [count, setCount] = useState(0)
  return (
    <GlassFloatButton
      position="static"
      description={(zh ? '添加 ' : 'Add ') + count}
      onClick={() => setCount(count + 1)}
    />
  )
}

export function Icon() {
  return (
    <GlassSpace size="large" wrap>
      {(['Heart', 'Bell', 'Cloud', 'Layers', 'Star', 'Sun', 'Upload'] as const).map((name) => (
        <GlassIcon name={name} key={name} size={28} label={name} />
      ))}
    </GlassSpace>
  )
}

export function Typography({ zh }: ExampleProps) {
  return (
    <GlassCard flatChildren>
      <GlassTypography as="h3" style={{ margin: '0 0 8px' }}>
        {zh ? '设计规范' : 'Design guide'}
      </GlassTypography>
      <GlassTypography copyable editable>
        {zh ? '点右侧图标编辑或复制这行文字。' : 'Edit or copy this sentence.'}
      </GlassTypography>
    </GlassCard>
  )
}

export function Surface({ zh }: ExampleProps) {
  return (
    <GlassSurface
      blur={3}
      radius={36}
      refraction={58}
      style={{ padding: '36px 54px', fontSize: 24, fontWeight: 600 }}
    >
      {zh ? '液态玻璃' : 'Liquid Glass'}
    </GlassSurface>
  )
}

export function Flex() {
  return (
    <GlassFlex gap={14} justify="space-between" wrap style={{ width: '100%' }}>
      {['A', 'B', 'C'].map((label) => (
        <GlassCard key={label} style={{ flex: 1, textAlign: 'center' }}>
          {label}
        </GlassCard>
      ))}
    </GlassFlex>
  )
}

export function Grid() {
  return (
    <GlassGrid columns={{ xs: 1, sm: 3 }} style={{ width: '100%' }}>
      {[1, 2, 3].map((i) => (
        <GlassCard key={i} style={{ textAlign: 'center' }}>
          {i}
        </GlassCard>
      ))}
    </GlassGrid>
  )
}

export function Col() {
  return (
    <GlassGrid style={{ width: '100%' }} gap={4}>
      {[8, 16].map((span) => (
        <GlassCol span={span} key={span}>
          <GlassCard>{span} / 24</GlassCard>
        </GlassCol>
      ))}
    </GlassGrid>
  )
}

export function Layout({ zh }: ExampleProps) {
  return (
    <GlassLayout
      style={{ width: '100%' }}
      gap={12}
      header={<GlassCard>{zh ? '页头' : 'Header'}</GlassCard>}
      sidebar={<GlassSider width="28%">{zh ? '侧栏' : 'Sidebar'}</GlassSider>}
    >
      <GlassCard>{zh ? '内容' : 'Content'}</GlassCard>
    </GlassLayout>
  )
}

export function Sider({ zh }: ExampleProps) {
  return (
    <GlassFlex gap={12} style={{ width: '100%' }}>
      <GlassSider collapsible width="48%">
        {zh ? '项目导航' : 'Projects'}
      </GlassSider>
      <GlassCard style={{ flex: 1 }}>{zh ? '工作区' : 'Workspace'}</GlassCard>
    </GlassFlex>
  )
}

export function Masonry() {
  return (
    <GlassMasonry columns={{ xs: 2, md: 3 }} style={{ width: '100%' }}>
      {[80, 104, 65, 121, 110, 75].map((height, i) => (
        <GlassCard key={i} style={{ height, textAlign: 'center' }}>
          {i + 1}
        </GlassCard>
      ))}
    </GlassMasonry>
  )
}

export function Space() {
  return (
    <GlassSpace compact>
      {['A', 'B', 'C'].map((x) => (
        <GlassButton key={x} onClick={() => toast(x)}>
          {x}
        </GlassButton>
      ))}
    </GlassSpace>
  )
}

export function Splitter({ zh }: ExampleProps) {
  return (
    <GlassSplitter
      defaultValue={36}
      first={<GlassCard style={{ height: 120 }}>{zh ? '列表' : 'List'}</GlassCard>}
      second={<GlassCard style={{ height: 120 }}>{zh ? '详情' : 'Details'}</GlassCard>}
    />
  )
}

export function Divider({ zh }: ExampleProps) {
  return <GlassDivider>{zh ? '分割线' : 'Divider'}</GlassDivider>
}
