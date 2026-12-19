/**
 * Every piece of text a component renders on its own.
 * To add a language, create an object of this shape and pass it to
 * `<GlassLocaleProvider locale={...}>`.
 */
export interface GlassLocale {
  /** BCP 47 tag, e.g. `en-US`, `zh-CN`. */
  code: string
  /** Optional overrides for built-in actions, form errors and calendar labels. */
  messages?: Partial<import('./messages').GlassMessages>
  common: {
    /** Close buttons on modals, drawers, alerts and toasts. */
    close: string
    dialog?: string
    /** Accessible label for spinners and skeletons. */
    loading: string
    /** Empty states, empty tables, selects with no options. */
    noData: string
  }
  navbar: {
    /** Accessible name of the `<nav>` landmark. */
    label: string
  }
  input: {
    clear: string
  }
  select: {
    placeholder: string
  }
  stepper: {
    increase: string
    decrease: string
  }
  tag: {
    remove: string
  }
  toast: {
    /** Accessible name of the toast region. */
    region: string
  }
  breadcrumb: {
    label: string
  }
  pagination: {
    label: string
    prev: string
    next: string
    /** Accessible name of a page button. */
    page: (page: number) => string
    /** Shown after the pages, e.g. "Total 120". */
    total: (total: number) => string
  }
}
