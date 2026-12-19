import { messages } from './messages'
import type { GlassLocale } from './types'

export const enUS: GlassLocale = {
  code: 'en-US',
  messages: messages.en,
  common: { dialog: 'Dialog', close: 'Close', loading: 'Loading', noData: 'No data' },
  navbar: { label: 'Main navigation' },
  input: { clear: 'Clear' },
  select: { placeholder: 'Select…' },
  stepper: { increase: 'Increase', decrease: 'Decrease' },
  tag: { remove: 'Remove' },
  toast: { region: 'Notifications' },
  breadcrumb: { label: 'Breadcrumb' },
  pagination: {
    label: 'Pagination',
    prev: 'Previous page',
    next: 'Next page',
    page: (n) => `Page ${n}`,
    total: (n) => `${n} total`,
  },
}
