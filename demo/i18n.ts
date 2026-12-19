import { enUS, zhCN, type GlassLocale } from '../src'

export type Lang = 'zh' | 'en'

const en = {
  nav: { overview: 'Overview', form: 'Form', feedback: 'Feedback', navigation: 'Navigation', display: 'Display' },
  switchLang: '中文',
  switchLangLabel: 'Switch to Chinese',
  heroTitle: 'Liquid Glass UI',
  heroSub: 'Move your pointer across the stage and watch the text bend at the glass edges.',
  docs: 'All components',
  lensLabel: 'Move your pointer to guide the lens, or use the arrow keys and Home to recenter',
  lensText:
    'LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS',
  theme: { label: 'Theme', light: 'Light', dark: 'Dark' },

  sections: {
    general: 'General',
    form: 'Form',
    feedback: 'Feedback',
    navigation: 'Navigation',
    display: 'Data display',
  },

  buttons: {
    title: 'Button',
    glass: 'Glass',
    tinted: 'Tinted',
    pink: 'Pink',
    small: 'Small',
    large: 'Large',
    disabled: 'Disabled',
    add: 'Add',
  },
  solid: {
    title: 'Card · solid',
    caption: 'Opaque content-layer cards with a glossy gradient and a bright top rim.',
    items: (n: number) => `${n} items`,
    folders: { toonhub: 'toonhub', projects: 'Projects', assets: 'Assets', music: 'Music' },
  },

  inputs: {
    title: 'Input · Textarea · Select',
    search: 'Search components',
    note: 'Write a note…',
    city: 'City',
    cities: { sh: 'Shanghai', bj: 'Beijing', sz: 'Shenzhen', hz: 'Hangzhou', cd: 'Chengdu' },
  },
  choices: {
    title: 'Checkbox · Radio · Switch',
    all: 'Select all',
    fruits: { apple: 'Apple', orange: 'Orange', grape: 'Grape' },
    plan: 'Plan',
    plans: { free: 'Free', pro: 'Pro', team: 'Team' },
    wifi: 'Wi‑Fi',
    bluetooth: 'Bluetooth',
  },
  ranges: {
    title: 'Slider · Stepper · Segmented',
    volume: 'Volume',
    brightness: 'Brightness',
    guests: 'Guests',
    view: 'View',
    views: { day: 'Day', week: 'Week', month: 'Month', year: 'Year' },
  },

  alerts: {
    title: 'Alert',
    info: ['New version', 'Version 0.2 is available.'],
    success: ['Saved', 'Your changes are live.'],
    warning: ['Storage almost full', '92% of 5 GB used.'],
    error: ['Upload failed', 'Check your connection and try again.'],
    retry: 'Retry',
  },
  overlays: {
    title: 'Modal · Drawer · Toast',
    modal: 'Modal',
    drawer: 'Drawer',
    sheet: 'Bottom sheet',
    toast: 'Toast',
    toastSuccess: 'Success toast',
    toastError: 'Error toast',
    toastMsg: 'Copied to clipboard',
    toastOk: 'Payment complete',
    toastOkDesc: 'Receipt sent to your email.',
    toastErr: 'Network error',
  },
  floating: {
    title: 'Tooltip · Popover · Menu',
    tooltip: 'Hover me',
    tooltipText: 'Glass tooltip',
    popover: 'Click me',
    popoverTitle: 'Popover',
    popoverBody: 'A small glass card anchored to its trigger. Click outside or press Esc to close.',
    menu: 'Actions',
    menuItems: { copy: 'Copy', paste: 'Paste', share: 'Share…', rename: 'Rename', delete: 'Delete' },
    picked: (k: string) => `Picked: ${k}`,
  },
  progress: {
    title: 'Progress · Spinner · Skeleton',
    uploading: 'Uploading',
  },

  tabs: {
    title: 'Tabs',
    items: {
      overview: ['Overview', 'A glass tab bar with a highlight that slides between tabs.'],
      specs: ['Specs', 'Arrow keys move between tabs; Home and End jump to the ends.'],
      reviews: ['Reviews', '“The refraction is unreal.” — someone, probably'],
    },
  },
  crumbs: { title: 'Breadcrumb · Pagination', home: 'Home', library: 'Library', glass: 'Liquid Glass' },
  steps: {
    title: 'Steps',
    items: [
      ['Account', 'Sign up'],
      ['Profile', 'Tell us about you'],
      ['Payment', 'Choose a plan'],
      ['Done', ''],
    ],
    prev: 'Back',
    next: 'Next',
  },

  list: {
    title: 'List',
    header: 'Settings',
    footer: 'Tap a row to open it.',
    airplane: 'Airplane mode',
    wifi: 'Wi‑Fi',
    wifiValue: 'Home',
    notifications: 'Notifications',
    battery: 'Battery',
    batteryDesc: 'Optimized charging on',
  },
  tags: {
    title: 'Badge · Tag · Avatar',
    tags: { design: 'Design', react: 'React', glass: 'Glass', new: 'New' },
    unread: (n: number) => `${n} unread`,
  },
  accordion: {
    title: 'Accordion',
    items: [
      [
        'What is Liquid Glass?',
        'A translucent material that blurs and bends what is behind it, with bright specular edges.',
      ],
      [
        'Which browsers refract?',
        'Chromium browsers. Safari and Firefox fall back to blur and the rim highlight.',
      ],
      ['Can I add languages?', 'Yes — pass any GlassLocale object to GlassLocaleProvider.'],
    ],
  },
  table: {
    title: 'Table · Empty · Divider',
    cols: { name: 'Name', role: 'Role', status: 'Status', commits: 'Commits' },
    rows: [
      ['Lin Xiao', 'Design', 'online', 128],
      ['Ava Chen', 'Front-end', 'away', 342],
      ['Zhou Ming', 'Back-end', 'online', 97],
      ['Sam Lee', 'QA', 'offline', 54],
    ] as Array<[string, string, 'online' | 'away' | 'offline', number]>,
    status: { online: 'Online', away: 'Away', offline: 'Offline' },
    or: 'or',
    emptyAction: 'Create one',
  },

  modal: {
    title: 'Allow notifications?',
    body: 'Liquid Glass UI would like to send you notifications. Press Esc or click outside to close.',
    deny: 'Not now',
    allow: 'Allow',
  },
  drawer: {
    title: 'Filters',
    body: 'Drawers slide in from an edge. Focus stays inside until you close it.',
    apply: 'Apply',
    reset: 'Reset',
  },
}

export type Messages = typeof en

const zh: Messages = {
  nav: { overview: '概览', form: '表单', feedback: '反馈', navigation: '导航', display: '展示' },
  switchLang: 'EN',
  switchLangLabel: '切换到英文',
  heroTitle: '液态玻璃 UI',
  heroSub: '移动鼠标，观察文字在玻璃边缘的折射。',
  docs: '组件总览',
  lensLabel: '移动鼠标让透镜跟随，或使用方向键移动，按 Home 复位',
  lensText:
    '液态玻璃 液态玻璃 液态玻璃 液态玻璃 液态玻璃 液态玻璃 液态玻璃 液态玻璃 液态玻璃 液态玻璃 液态玻璃 液态玻璃',
  theme: { label: '主题', light: '浅色', dark: '深色' },

  sections: {
    general: '通用',
    form: '表单',
    feedback: '反馈',
    navigation: '导航',
    display: '数据展示',
  },

  buttons: {
    title: '按钮 Button',
    glass: '玻璃',
    tinted: '有色',
    pink: '粉色',
    small: '小号',
    large: '大号',
    disabled: '已禁用',
    add: '添加',
  },
  solid: {
    title: '实色卡片 Card · solid',
    caption: '内容层用的不透明卡片：光泽渐变加顶部亮边。',
    items: (n: number) => `${n} 项`,
    folders: { toonhub: 'toonhub', projects: '项目', assets: '素材', music: '音乐' },
  },

  inputs: {
    title: '输入框 · 文本域 · 下拉选择',
    search: '搜索组件',
    note: '写点备注…',
    city: '城市',
    cities: { sh: '上海', bj: '北京', sz: '深圳', hz: '杭州', cd: '成都' },
  },
  choices: {
    title: '复选框 · 单选 · 开关',
    all: '全选',
    fruits: { apple: '苹果', orange: '橙子', grape: '葡萄' },
    plan: '套餐',
    plans: { free: '免费版', pro: '专业版', team: '团队版' },
    wifi: '无线局域网',
    bluetooth: '蓝牙',
  },
  ranges: {
    title: '滑块 · 步进器 · 分段控制器',
    volume: '音量',
    brightness: '亮度',
    guests: '人数',
    view: '视图',
    views: { day: '日', week: '周', month: '月', year: '年' },
  },

  alerts: {
    title: '提示条 Alert',
    info: ['有新版本', '0.2 版本已发布。'],
    success: ['已保存', '修改已经生效。'],
    warning: ['存储空间快满了', '5 GB 已用 92%。'],
    error: ['上传失败', '请检查网络后重试。'],
    retry: '重试',
  },
  overlays: {
    title: '弹窗 · 抽屉 · 轻提示',
    modal: '弹窗',
    drawer: '抽屉',
    sheet: '底部面板',
    toast: '轻提示',
    toastSuccess: '成功提示',
    toastError: '错误提示',
    toastMsg: '已复制到剪贴板',
    toastOk: '支付成功',
    toastOkDesc: '收据已发送到你的邮箱。',
    toastErr: '网络错误',
  },
  floating: {
    title: '文字提示 · 气泡卡片 · 下拉菜单',
    tooltip: '悬停看看',
    tooltipText: '玻璃文字提示',
    popover: '点我',
    popoverTitle: '气泡卡片',
    popoverBody: '贴在触发元素旁边的小玻璃卡片。点外面或按 Esc 关闭。',
    menu: '操作',
    menuItems: { copy: '复制', paste: '粘贴', share: '分享…', rename: '重命名', delete: '删除' },
    picked: (k: string) => `选择了：${k}`,
  },
  progress: {
    title: '进度条 · 加载 · 骨架屏',
    uploading: '上传中',
  },

  tabs: {
    title: '标签页 Tabs',
    items: {
      overview: ['概览', '玻璃标签栏，高亮块会在标签之间滑动。'],
      specs: ['规格', '方向键切换标签，Home 和 End 跳到两端。'],
      reviews: ['评价', '“这折射效果绝了。”——某位用户'],
    },
  },
  crumbs: { title: '面包屑 · 分页', home: '首页', library: '组件库', glass: '液态玻璃' },
  steps: {
    title: '步骤条 Steps',
    items: [
      ['账号', '注册'],
      ['资料', '介绍一下自己'],
      ['付款', '选择套餐'],
      ['完成', ''],
    ],
    prev: '上一步',
    next: '下一步',
  },

  list: {
    title: '列表 List',
    header: '设置',
    footer: '点击某一行可以打开。',
    airplane: '飞行模式',
    wifi: '无线局域网',
    wifiValue: '家',
    notifications: '通知',
    battery: '电池',
    batteryDesc: '已开启优化充电',
  },
  tags: {
    title: '徽标 · 标签 · 头像',
    tags: { design: '设计', react: 'React', glass: '玻璃', new: '新' },
    unread: (n: number) => `${n} 条未读`,
  },
  accordion: {
    title: '折叠面板 Accordion',
    items: [
      ['什么是液态玻璃？', '一种半透明材质：会模糊并折射后面的内容，边缘有明亮的高光。'],
      ['哪些浏览器有折射？', 'Chromium 内核浏览器。Safari 和 Firefox 降级为模糊加边缘高光。'],
      ['可以加其他语言吗？', '可以，把任意 GlassLocale 对象传给 GlassLocaleProvider 就行。'],
    ],
  },
  table: {
    title: '表格 · 空状态 · 分割线',
    cols: { name: '姓名', role: '岗位', status: '状态', commits: '提交数' },
    rows: [
      ['林晓', '设计', 'online', 128],
      ['陈雨', '前端', 'away', 342],
      ['周明', '后端', 'online', 97],
      ['李森', '测试', 'offline', 54],
    ],
    status: { online: '在线', away: '离开', offline: '离线' },
    or: '或',
    emptyAction: '新建一个',
  },

  modal: {
    title: '允许发送通知？',
    body: '“液态玻璃 UI”想要给你发送通知。按 Esc 或点击外部即可关闭。',
    deny: '以后再说',
    allow: '允许',
  },
  drawer: {
    title: '筛选',
    body: '抽屉从屏幕边缘滑入。关闭之前，焦点会一直留在抽屉里。',
    apply: '应用',
    reset: '重置',
  },
}

export const messages: Record<Lang, Messages> = { en, zh }
export const glassLocales: Record<Lang, GlassLocale> = { en: enUS, zh: zhCN }
export const htmlLang: Record<Lang, string> = { en: 'en', zh: 'zh-CN' }

export function readPreference(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
export function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* Storage can be unavailable in embedded previews. */
  }
}
const STORAGE_KEY = 'lg-docs-lang'

export function initialLang(): Lang {
  const fromHash = location.hash.match(/\b(zh|en)\b/)?.[1] as Lang | undefined
  if (fromHash) return fromHash
  const saved = readPreference(STORAGE_KEY) ?? readPreference('lg-demo-lang')
  if (saved === 'zh' || saved === 'en') return saved
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

export function saveLang(lang: Lang) {
  savePreference(STORAGE_KEY, lang)
}
