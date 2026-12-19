import { useRef, useState } from 'react'
import {
  GlassAffix,
  GlassAlert,
  GlassApp,
  GlassAvatar,
  GlassBorderBeam,
  GlassButton,
  GlassCard,
  GlassConfigProvider,
  GlassDrawer,
  GlassEmpty,
  GlassFlex,
  GlassIcon,
  GlassInput,
  GlassLocaleProvider,
  GlassModal,
  GlassNotification,
  GlassPopconfirm,
  GlassPopover,
  GlassProgress,
  GlassResult,
  GlassSegmented,
  GlassSkeleton,
  GlassSlider,
  GlassSpace,
  GlassSpinner,
  GlassSwitch,
  GlassTooltip,
  GlassTour,
  GlassWatermark,
  enUS,
  toast,
  useGlassApp,
  zhCN,
} from '../../../src'

type ExampleProps = { zh: boolean }

export function Alert({ zh }: ExampleProps) {
  const [hidden, setHidden] = useState(false)
  const [saved, setSaved] = useState(false)
  if (hidden)
    return (
      <GlassButton
        onClick={() => {
          setHidden(false)
          setSaved(false)
        }}
      >
        {zh ? '重新显示' : 'Show again'}
      </GlassButton>
    )
  return (
    <GlassAlert
      type={saved ? 'success' : 'warning'}
      closable
      onClose={() => setHidden(true)}
      title={saved ? (zh ? '更改已保存' : 'Changes saved') : zh ? '有未保存的更改' : 'Unsaved changes'}
      action={
        !saved && (
          <GlassButton size="sm" onClick={() => setSaved(true)}>
            {zh ? '保存' : 'Save'}
          </GlassButton>
        )
      }
    >
      {saved
        ? zh
          ? '草稿已同步。'
          : 'Your draft is in sync.'
        : zh
          ? '离开前请先保存。'
          : 'Save your draft before leaving.'}
    </GlassAlert>
  )
}

export function Drawer({ zh }: ExampleProps) {
  const [open, setOpen] = useState(false)
  const [enabled, setEnabled] = useState(true)
  const label = zh ? '邮件通知' : 'Email notifications'
  return (
    <>
      <GlassButton icon={<GlassIcon name="Settings" />} onClick={() => setOpen(true)}>
        {zh ? '通知设置' : 'Notification settings'}
      </GlassButton>
      <GlassDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={zh ? '通知设置' : 'Notification settings'}
        footer={
          <GlassButton variant="tinted" onClick={() => setOpen(false)}>
            {zh ? '完成' : 'Done'}
          </GlassButton>
        }
      >
        <GlassFlex align="center" justify="space-between" gap={12}>
          {label}
          <GlassSwitch aria-label={label} checked={enabled} onChange={setEnabled} />
        </GlassFlex>
        <p>
          {enabled
            ? zh
              ? '每周一发送项目摘要。'
              : 'Get a project digest every Monday.'
            : zh
              ? '已暂停邮件推送。'
              : 'Email updates are paused.'}
        </p>
      </GlassDrawer>
    </>
  )
}

export function Modal({ zh }: ExampleProps) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('Aurora')
  const [draft, setDraft] = useState(name)
  const close = () => setOpen(false)
  const save = () => {
    if (draft.trim()) {
      setName(draft.trim())
      close()
    }
  }
  return (
    <>
      <GlassButton
        icon={<GlassIcon name="Edit" />}
        onClick={() => {
          setDraft(name)
          setOpen(true)
        }}
      >
        {zh ? '重命名 ' : 'Rename '}
        {name}
      </GlassButton>
      <GlassModal
        open={open}
        onClose={close}
        closable
        title={zh ? '重命名项目' : 'Rename project'}
        footer={
          <>
            <GlassPopconfirm title={zh ? '放弃更改？' : 'Discard changes?'} onConfirm={close} danger>
              <GlassButton>{zh ? '放弃' : 'Discard'}</GlassButton>
            </GlassPopconfirm>
            <GlassButton variant="tinted" disabled={!draft.trim()} onClick={save}>
              {zh ? '保存' : 'Save'}
            </GlassButton>
          </>
        }
      >
        <GlassInput
          aria-label={zh ? '项目名称' : 'Project name'}
          maxLength={24}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) save()
          }}
        />
      </GlassModal>
    </>
  )
}

export function Toaster({ zh }: ExampleProps) {
  // 在应用入口挂载一次 <GlassToaster />。Mount <GlassToaster /> once at the app root.
  return (
    <GlassSpace wrap justify="center">
      <GlassButton onClick={() => toast.success(zh ? '已保存' : 'Saved')}>{zh ? '成功' : 'Success'}</GlassButton>
      <GlassButton onClick={() => toast.info(zh ? '正在同步' : 'Syncing', { duration: 1600 })}>
        {zh ? '提示' : 'Info'}
      </GlassButton>
      <GlassButton
        danger
        onClick={() =>
          toast.error(zh ? '同步失败' : 'Sync failed', {
            description: zh ? '请检查网络后重试。' : 'Check your connection and try again.',
          })
        }
      >
        {zh ? '错误' : 'Error'}
      </GlassButton>
    </GlassSpace>
  )
}

export function Notification({ zh }: ExampleProps) {
  const [open, setOpen] = useState(false)
  const [read, setRead] = useState(false)
  return (
    <>
      <GlassButton
        icon={<GlassIcon name={read ? 'Check' : 'Bell'} />}
        onClick={() => {
          setRead(false)
          setOpen(true)
        }}
      >
        {read ? (zh ? '已读，重新打开' : 'Read · Reopen') : zh ? '查看通知' : 'Show notification'}
      </GlassButton>
      <GlassNotification
        open={open}
        onOpenChange={setOpen}
        type="success"
        placement="topRight"
        title={zh ? '导出完成' : 'Export complete'}
        description={zh ? '项目中的 12 张照片已打包。' : 'All 12 photos are ready in one archive.'}
        action={
          <GlassButton
            size="sm"
            onClick={() => {
              setRead(true)
              setOpen(false)
            }}
          >
            {zh ? '标为已读' : 'Mark as read'}
          </GlassButton>
        }
      />
    </>
  )
}

export function Popconfirm({ zh }: ExampleProps) {
  const [deleted, setDeleted] = useState(false)
  if (deleted)
    return <GlassButton onClick={() => setDeleted(false)}>{zh ? '撤销删除' : 'Undo delete'}</GlassButton>
  return (
    <GlassPopconfirm
      title={zh ? '删除这张照片？' : 'Delete this photo?'}
      danger
      description={zh ? '照片将移至回收站。' : 'The photo will move to the trash.'}
      onConfirm={async () => {
        await new Promise((resolve) => setTimeout(resolve, 600))
        setDeleted(true)
      }}
    >
      <GlassButton danger icon={<GlassIcon name="Trash2" />}>
        {zh ? '删除照片' : 'Delete photo'}
      </GlassButton>
    </GlassPopconfirm>
  )
}

export function Progress({ zh }: ExampleProps) {
  const [value, setValue] = useState(65)
  return (
    <GlassCard flatChildren style={{ width: 390 }}>
      <GlassFlex gap={20} align="center">
        <GlassProgress type="circle" value={value} showValue aria-label={zh ? '导出进度' : 'Export progress'} />
        <GlassFlex vertical gap={10} flex={1}>
          <GlassProgress value={value} aria-label={zh ? '上传进度' : 'Upload progress'} />
          <GlassSlider value={value} onChange={setValue} aria-label={zh ? '调整进度' : 'Adjust progress'} />
        </GlassFlex>
      </GlassFlex>
    </GlassCard>
  )
}

export function Result({ zh }: ExampleProps) {
  const [found, setFound] = useState(true)
  return (
    <GlassResult
      status={found ? 'success' : '404'}
      style={{ width: 400 }}
      title={found ? (zh ? '项目已发布' : 'Project published') : zh ? '找不到页面' : 'Page not found'}
      subTitle={
        found
          ? zh
            ? '所有成员都能查看最新版本。'
            : 'Everyone on the team can see this version.'
          : zh
            ? '你访问的页面已被移动。'
            : 'This page has moved.'
      }
      extra={
        <GlassButton variant="tinted" onClick={() => setFound(!found)}>
          {found ? (zh ? '预览 404' : 'Preview 404') : zh ? '返回项目' : 'Back to project'}
        </GlassButton>
      }
    />
  )
}

export function Skeleton({ zh }: ExampleProps) {
  const [loading, setLoading] = useState(true)
  return (
    <GlassCard flatChildren style={{ width: 350 }}>
      <GlassFlex vertical gap={18}>
        <GlassFlex align="center" gap={14}>
          {loading ? (
            <>
              <GlassSkeleton variant="circle" width={48} style={{ flexShrink: 0 }} />
              <GlassSkeleton lines={2} width="100%" />
            </>
          ) : (
            <>
              <GlassAvatar name="Lin Chen" size={48} />
              <GlassFlex vertical gap={4}>
                <strong>Lin Chen</strong>
                <span>{zh ? '产品设计师' : 'Product designer'}</span>
              </GlassFlex>
            </>
          )}
        </GlassFlex>
        <GlassButton size="sm" onClick={() => setLoading(!loading)}>
          {loading ? (zh ? '显示内容' : 'Reveal content') : zh ? '显示骨架屏' : 'Show skeleton'}
        </GlassButton>
      </GlassFlex>
    </GlassCard>
  )
}

export function Spinner({ zh }: ExampleProps) {
  const [loading, setLoading] = useState(true)
  return (
    <GlassCard flatChildren>
      <GlassSpace wrap size="middle" justify="center">
        {loading ? (
          <GlassSpinner size={30} />
        ) : (
          <GlassIcon name="CircleCheck" size={30} color="var(--lg-success)" />
        )}
        <span aria-live="polite">{loading ? (zh ? '正在同步…' : 'Syncing…') : zh ? '已同步' : 'In sync'}</span>
        <GlassButton size="sm" onClick={() => setLoading(!loading)}>
          {loading ? (zh ? '完成' : 'Finish') : zh ? '重新同步' : 'Sync again'}
        </GlassButton>
      </GlassSpace>
    </GlassCard>
  )
}

export function Tooltip({ zh }: ExampleProps) {
  const [starred, setStarred] = useState(false)
  const label = starred ? (zh ? '取消收藏' : 'Remove from favorites') : zh ? '添加收藏' : 'Add to favorites'
  return (
    <GlassTooltip content={label} delay={180}>
      <GlassButton
        aria-pressed={starred}
        onClick={() => setStarred(!starred)}
        icon={<GlassIcon name="Star" color={starred ? '#ad6000' : undefined} />}
      >
        {zh ? '收藏' : 'Favorite'}
      </GlassButton>
    </GlassTooltip>
  )
}

export function Popover({ zh }: ExampleProps) {
  const [open, setOpen] = useState(false)
  const [following, setFollowing] = useState(false)
  return (
    <GlassPopover
      open={open}
      onOpenChange={setOpen}
      title="Lin Chen"
      placement="top"
      content={
        <GlassFlex vertical gap={12}>
          {zh ? '产品设计师 · 上海' : 'Product designer · Shanghai'}
          <GlassButton
            size="sm"
            variant="tinted"
            onClick={() => {
              setFollowing(!following)
              setOpen(false)
            }}
          >
            {following ? (zh ? '取消关注' : 'Unfollow') : zh ? '关注' : 'Follow'}
          </GlassButton>
        </GlassFlex>
      }
    >
      <GlassButton icon={<GlassAvatar name="Lin Chen" size={26} />}>
        {following ? (zh ? '已关注' : 'Following') : zh ? '查看名片' : 'View profile'}
      </GlassButton>
    </GlassPopover>
  )
}

export function Tour({ zh }: ExampleProps) {
  const [open, setOpen] = useState(false)
  const save = useRef<HTMLButtonElement>(null)
  const publish = useRef<HTMLButtonElement>(null)
  return (
    <GlassSpace wrap justify="center">
      <GlassButton ref={save} onClick={() => toast.success(zh ? '已保存' : 'Saved')}>
        {zh ? '保存草稿' : 'Save draft'}
      </GlassButton>
      <GlassButton ref={publish} onClick={() => toast.success(zh ? '已发布' : 'Published')}>
        {zh ? '发布' : 'Publish'}
      </GlassButton>
      <GlassButton variant="tinted" onClick={() => setOpen(true)}>
        {zh ? '开始引导' : 'Start tour'}
      </GlassButton>
      <GlassTour
        open={open}
        onOpenChange={setOpen}
        steps={[
          {
            target: save,
            title: zh ? '保存草稿' : 'Save a draft',
            description: zh ? '先保存，稍后可以继续编辑。' : 'Save your work and finish editing later.',
          },
          {
            target: publish,
            title: zh ? '发布项目' : 'Publish your project',
            description: zh
              ? '准备好后，向团队分享新版本。'
              : 'Share a new version with your team when it’s ready.',
          },
          {
            title: zh ? '准备就绪' : 'You’re ready',
            description: zh ? '可随时重新打开本引导。' : 'You can reopen this tour at any time.',
          },
        ]}
      />
    </GlassSpace>
  )
}

export function Watermark({ zh }: ExampleProps) {
  const [angle, setAngle] = useState(-23)
  return (
    <GlassCard flatChildren style={{ width: 450, padding: 0, overflow: 'hidden' }}>
      <GlassWatermark
        content={zh ? ['内部预览', 'STUDIO'] : ['PREVIEW', 'STUDIO']}
        rotate={angle}
        gap={[12, 26]}
        width={124}
        fontSize={12}
        opacity={0.23}
      >
        <GlassFlex align="center" justify="center" style={{ minHeight: 162 }}>
          <GlassButton onClick={() => setAngle(-23)}>{zh ? '重置角度' : 'Reset angle'}</GlassButton>
        </GlassFlex>
      </GlassWatermark>
      <GlassFlex gap={14} align="center" style={{ padding: '12px 22px', borderTop: '1px solid var(--lg-line)' }}>
        <GlassSlider
          aria-label={zh ? '水印角度' : 'Watermark angle'}
          value={angle}
          onChange={setAngle}
          min={-60}
          max={60}
        />
        <output style={{ minWidth: 40, textAlign: 'end' }}>{angle}°</output>
      </GlassFlex>
    </GlassCard>
  )
}

export function Affix({ zh }: ExampleProps) {
  const [pinned, setPinned] = useState(false)
  const view = useRef<HTMLDivElement>(null)
  return (
    <GlassCard style={{ width: 400, padding: 10 }}>
      <div
        ref={view}
        role="region"
        tabIndex={0}
        aria-label={zh ? '可滚动列表' : 'Scrollable list'}
        style={{ height: 230, overflowY: 'auto', padding: '0 14px' }}
      >
        <p>{zh ? '向下滚动，观察下方按钮。' : 'Scroll down to pin the button.'}</p>
        <GlassAffix offsetTop={8} onChange={setPinned}>
          <GlassButton size="sm" variant="tinted" onClick={() => view.current?.scrollTo({ top: 0 })}>
            {pinned ? (zh ? '已固定 · 回到顶部' : 'Pinned · Back to top') : zh ? '回到顶部' : 'Back to top'}
          </GlassButton>
        </GlassAffix>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} style={{ padding: '14px 0', borderBottom: '1px solid var(--lg-line)' }}>
            {zh ? '项目记录 ' : 'Project log '}
            {String(i + 1).padStart(2, '0')}
          </div>
        ))}
      </div>
    </GlassCard>
  )
}

export function App({ zh }: ExampleProps) {
  function Controls() {
    const { message, notification, modal } = useGlassApp()
    async function archive() {
      const ok = await modal.confirm({
        title: zh ? '归档项目？' : 'Archive project?',
        content: zh ? '稍后可从归档列表中恢复。' : 'You can restore it from the archive later.',
        onConfirm: async () => {
          await new Promise((resolve) => setTimeout(resolve, 600))
        },
      })
      if (ok) message.success(zh ? '项目已归档' : 'Project archived')
    }
    return (
      <GlassSpace wrap justify="center">
        <GlassButton onClick={() => message.success(zh ? '已保存' : 'Saved')}>
          {zh ? '消息' : 'Message'}
        </GlassButton>
        <GlassButton
          onClick={() =>
            notification.open({
              title: zh ? '收到新评论' : 'New comment',
              description: zh ? '小林在项目中提到了你。' : 'Lin mentioned you in the project.',
            })
          }
        >
          {zh ? '通知' : 'Notification'}
        </GlassButton>
        <GlassButton variant="tinted" onClick={archive}>
          {zh ? '归档项目' : 'Archive project'}
        </GlassButton>
      </GlassSpace>
    )
  }
  return (
    <GlassApp locale={zh ? zhCN : enUS} messagePlacement="bottom" maxCount={3} tokens={{ accent: '#7354d4' }}>
      <Controls />
    </GlassApp>
  )
}

export function BorderBeam({ zh }: ExampleProps) {
  const [paused, setPaused] = useState(false)
  const [reverse, setReverse] = useState(false)
  return (
    <GlassCard style={{ position: 'relative', padding: '30px 26px' }}>
      <GlassBorderBeam
        paused={paused}
        reverse={reverse}
        duration={4}
        borderWidth={3}
        colorFrom="#00ceff"
        colorTo="#6b38fa"
        length={125}
      />
      <GlassSpace wrap justify="center">
        <GlassButton
          size="sm"
          icon={<GlassIcon name={paused ? 'RefreshCw' : 'Clock'} />}
          onClick={() => setPaused(!paused)}
        >
          {paused ? (zh ? '继续' : 'Resume') : zh ? '暂停' : 'Pause'}
        </GlassButton>
        <GlassButton size="sm" aria-pressed={reverse} onClick={() => setReverse(!reverse)}>
          {reverse ? (zh ? '正向' : 'Forward') : zh ? '反向' : 'Reverse'}
        </GlassButton>
      </GlassSpace>
    </GlassCard>
  )
}

export function ConfigProvider({ zh }: ExampleProps) {
  const [compact, setCompact] = useState(false)
  const [purple, setPurple] = useState(true)
  return (
    <GlassConfigProvider
      size={compact ? 'sm' : 'lg'}
      tokens={{ radius: compact ? 14 : 28, accent: purple ? '#7646d7' : '#00776b', tint: 'var(--lg-sheet)' }}
    >
      <GlassCard flatChildren>
        <GlassSpace wrap justify="center" size="middle">
          <GlassProgress type="circle" value={72} size={56} showValue aria-label={zh ? '完成率' : 'Completion'} />
          <GlassButton onClick={() => setPurple(!purple)}>{zh ? '切换颜色' : 'Change color'}</GlassButton>
          <GlassButton onClick={() => setCompact(!compact)}>
            {compact ? (zh ? '放大' : 'Larger') : zh ? '缩小' : 'Smaller'}
          </GlassButton>
        </GlassSpace>
      </GlassCard>
    </GlassConfigProvider>
  )
}

export function LocaleProvider({ zh }: ExampleProps) {
  const [language, setLanguage] = useState<string>()
  const active = language ?? (zh ? 'zh' : 'en')
  return (
    <GlassCard flatChildren>
      <GlassFlex vertical gap={12} align="center">
        <GlassSegmented
          aria-label={zh ? '语言' : 'Language'}
          value={active}
          onChange={setLanguage}
          options={[
            { label: '中文', value: 'zh' },
            { label: 'English', value: 'en' },
          ]}
        />
        <GlassLocaleProvider locale={active === 'zh' ? zhCN : enUS}>
          <GlassEmpty compact />
        </GlassLocaleProvider>
      </GlassFlex>
    </GlassCard>
  )
}
