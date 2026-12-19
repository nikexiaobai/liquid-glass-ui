import { messages } from './messages'
import type { GlassLocale } from './types'

export const zhCN: GlassLocale = {
  code: 'zh-CN',
  messages: messages.zh,
  common: { dialog: '对话框', close: '关闭', loading: '加载中', noData: '暂无数据' },
  navbar: { label: '主导航' },
  input: { clear: '清除' },
  select: { placeholder: '请选择' },
  stepper: { increase: '增加', decrease: '减少' },
  tag: { remove: '移除' },
  toast: { region: '通知' },
  breadcrumb: { label: '面包屑' },
  pagination: {
    label: '分页',
    prev: '上一页',
    next: '下一页',
    page: (n) => `第 ${n} 页`,
    total: (n) => `共 ${n} 条`,
  },
}
