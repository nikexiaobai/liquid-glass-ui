import { useState } from 'react'
import {
  GlassAvatar,
  GlassAvatarGroup,
  GlassBadge,
  GlassCard,
  GlassAccordion,
  GlassButton,
  GlassDescriptions,
  GlassEmpty,
  GlassImage,
  GlassList,
  GlassListItem,
  GlassQRCode,
  GlassSegmented,
  GlassStatistic,
  GlassSwitch,
  GlassTimeline,
  GlassTag,
  GlassSpace,
  GlassCarousel,
  GlassIcon,
  toast,
} from '../../../src'

type ExampleProps = { zh: boolean }

export function Avatar() {
  return (
    <GlassSpace size="middle">
      <GlassAvatar size={58} name="Lin Chen" />
      <GlassAvatar size={50} shape="square" name="Mia Yang" />
      <GlassAvatar size={44} name="张华" color="#7857d1" />
    </GlassSpace>
  )
}

export function AvatarGroup() {
  return (
    <GlassAvatarGroup max={4} size={48}>
      {['Alex Lin', '李慧', 'Sam Lee', '林晓', 'Yoko Ito', 'Leo Zhi'].map((name) => (
        <GlassAvatar key={name} name={name} size={48} />
      ))}
    </GlassAvatarGroup>
  )
}

export function Badge({ zh }: ExampleProps) {
  const [count, setCount] = useState(3)
  return (
    <GlassSpace size="large">
      <GlassBadge count={count} aria-label={String(count)}>
        <GlassAvatar name="Sam Lee" shape="square" size={54} />
      </GlassBadge>
      <GlassButton onClick={() => setCount(count + 1)}>{zh ? '新增' : 'Add'}</GlassButton>
      <GlassButton onClick={() => setCount(0)}>{zh ? '清空' : 'Clear'}</GlassButton>
    </GlassSpace>
  )
}

export function Card({ zh }: ExampleProps) {
  return (
    <GlassSpace size="large" wrap>
      <GlassCard style={{ width: 220 }}>
        <GlassIcon name="Cloud" size={30} />
        <h3>{zh ? '云端存储' : 'Cloud storage'}</h3>
        <span>16 GB / 50 GB</span>
      </GlassCard>
      <GlassCard style={{ width: 220 }} variant="solid" color="#ff9309">
        <GlassIcon name="Folder" size={30} />
        <h3>{zh ? '项目文件' : 'Project files'}</h3>
        <span>{zh ? '12 个文件' : '12 files'}</span>
      </GlassCard>
    </GlassSpace>
  )
}

export function Carousel({ zh }: ExampleProps) {
  const slides = zh ? ['海潮', '花信', '晨雾'] : ['Tide', 'Bloom', 'Morning mist']
  return (
    <GlassCarousel style={{ maxWidth: 540, height: 212 }} aria-label={zh ? '颜色主题' : 'Color themes'}>
      {['#034994', '#a03063', '#3a498f'].map((color, i) => (
        <div
          key={color}
          style={{
            height: '100%',
            display: 'grid',
            placeItems: 'center',
            color: 'white',
            background: 'linear-gradient(130deg, ' + color + ', ' + color + '80)',
            fontWeight: 600,
            fontSize: 28,
          }}
        >
          {slides[i]}
        </div>
      ))}
    </GlassCarousel>
  )
}

export function Accordion({ zh }: ExampleProps) {
  return (
    <GlassAccordion
      style={{ width: 460 }}
      defaultValue={['a']}
      items={[
        { key: 'a', title: zh ? '支持哪些版本？' : 'Which versions are supported?', content: 'React 18 / 19' },
        {
          key: 'b',
          title: zh ? '怎么切换语言？' : 'How do I change language?',
          content: zh ? '用 GlassLocaleProvider 设置语言包。' : 'Pass your locale to GlassLocaleProvider.',
        },
        {
          key: 'c',
          title: zh ? '怎么自定义主题？' : 'How do I customize the theme?',
          content: zh ? '用 GlassConfigProvider 设置 tokens。' : 'Set tokens on GlassConfigProvider.',
        },
      ]}
    />
  )
}

export function Descriptions({ zh }: ExampleProps) {
  return (
    <GlassCard flatChildren style={{ width: '100%' }}>
      <GlassDescriptions
        title={zh ? '项目详情' : 'Project details'}
        bordered
        columns={{ xs: 1, md: 2 }}
        items={[
          { key: 'name', label: zh ? '名称' : 'Name', children: 'Liquid Glass UI' },
          { key: 'owner', label: zh ? '负责人' : 'Owner', children: 'Alex Lin' },
          { key: 'stack', label: zh ? '技术栈' : 'Stack', children: 'React / TypeScript', span: 2 },
        ]}
      />
    </GlassCard>
  )
}

export function Empty({ zh }: ExampleProps) {
  const [created, setCreated] = useState(false)
  return (
    <GlassCard style={{ minWidth: 'min(100%,320px)' }} flatChildren>
      {created ? (
        <GlassButton onClick={() => setCreated(false)}>{zh ? '移除项目' : 'Remove project'}</GlassButton>
      ) : (
        <GlassEmpty description={zh ? '还没有项目' : 'No projects yet'}>
          <GlassButton variant="tinted" onClick={() => setCreated(true)}>
            {zh ? '新建项目' : 'Create project'}
          </GlassButton>
        </GlassEmpty>
      )}
    </GlassCard>
  )
}

export function Image({ zh }: ExampleProps) {
  return (
    <GlassImage
      src="./art/bloom.webp"
      alt={zh ? '粉紫色玻璃波纹' : 'Peach glass waves'}
      width={406}
      height={178}
    />
  )
}

export function List({ zh }: ExampleProps) {
  const [wifi, setWifi] = useState(true)
  return (
    <GlassList header={zh ? '网络设置' : 'Network settings'} style={{ width: 400 }}>
      <GlassListItem
        title="Wi-Fi"
        trailing={<GlassSwitch aria-label="Wi-Fi" checked={wifi} onChange={setWifi} />}
      />
      <GlassListItem title={zh ? '当前网络' : 'Network'} trailing={wifi ? 'Studio' : '—'} />
      <GlassListItem
        title={zh ? '查看详情' : 'Details'}
        onClick={() => toast(wifi ? 'Studio' : zh ? '已断开' : 'Offline')}
      />
    </GlassList>
  )
}

export function ListItem({ zh }: ExampleProps) {
  return (
    <GlassList style={{ width: 380 }}>
      <GlassListItem
        leading={<GlassAvatar name="Ana Wu" />}
        title="Ana Wu"
        description="ana@example.com"
        trailing={<GlassBadge count={3} aria-label={zh ? '3 条消息' : '3 messages'} />}
        onClick={() => toast('Ana Wu')}
      />
    </GlassList>
  )
}

export function QRCode({ zh }: ExampleProps) {
  const [text, setText] = useState('Liquid Glass UI')
  return (
    <GlassSpace vertical align="center" size="middle">
      <GlassQRCode value={text} size={224} level="Q" />
      <input
        aria-label={zh ? '二维码内容' : 'QR content'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={300}
        style={{ border: 0, borderRadius: 12, padding: 12, background: 'white', color: '#141622' }}
      />
    </GlassSpace>
  )
}

export function Segmented({ zh }: ExampleProps) {
  const labels = zh ? ['日', '周', '月', '年'] : ['Day', 'Week', 'Month', 'Year']
  return (
    <GlassSegmented
      defaultValue="1"
      aria-label={zh ? '周期' : 'Period'}
      options={labels.map((label, i) => ({ value: String(i), label }))}
    />
  )
}

export function Statistic({ zh }: ExampleProps) {
  return (
    <GlassCard flatChildren>
      <GlassSpace size="large" wrap>
        <GlassStatistic
          title={zh ? '项目预算' : 'Budget'}
          value={12800}
          format={{ style: 'currency', currency: 'CNY' }}
        />
        <GlassStatistic title={zh ? '完成进度' : 'Completion'} value={72.4} precision={1} suffix="%" />
      </GlassSpace>
    </GlassCard>
  )
}

export function Tag({ zh }: ExampleProps) {
  const [tags, setTags] = useState(['React', 'Vite', 'TypeScript'])
  return (
    <GlassSpace wrap>
      {tags.map((tag) => (
        <GlassTag key={tag} closable onClose={() => setTags(tags.filter((t) => t !== tag))}>
          {tag}
        </GlassTag>
      ))}
      <GlassButton size="sm" disabled={tags.length === 3} onClick={() => setTags(['React', 'Vite', 'TypeScript'])}>
        {zh ? '重置' : 'Reset'}
      </GlassButton>
    </GlassSpace>
  )
}

export function Timeline({ zh }: ExampleProps) {
  return (
    <GlassCard style={{ width: 370 }}>
      <GlassTimeline
        items={[
          { key: 'a', color: '#128853', label: '09:15', children: zh ? '创建项目' : 'Created project' },
          { key: 'b', color: '#128853', label: '11:20', children: zh ? '测试通过' : 'Tests passed' },
          { key: 'c', label: '13:10', children: zh ? '等待审核' : 'Awaiting review' },
        ]}
      />
    </GlassCard>
  )
}
