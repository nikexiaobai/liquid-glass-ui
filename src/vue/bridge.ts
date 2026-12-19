/**
 * Vue 3 bindings for Liquid Glass UI.
 *
 * Every component is rendered by the same React implementation inside its own root,
 * so behaviour, accessibility and styling stay identical across both frameworks.
 * Vue provides configuration, slots (through Teleport) and v-model; React handles the UI.
 * The binding is client-side only and needs both `vue` and `react` / `react-dom` installed.
 */
import {
  Teleport,
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  reactive,
  ref,
  watch,
  type Component,
  type ComputedRef,
  type PropType,
  type VNode,
} from 'vue'
import { createRoot, type Root } from 'react-dom/client'
import { createElement, memo, useCallback, type ComponentType } from 'react'
import {
  GlassConfigProvider as ReactConfigProvider,
  type GlassConfig,
  type GlassConfigProviderProps,
  type GlassTokens,
} from '../config/GlassConfigProvider'
import type { GlassLocale } from '../locale/types'

const CONFIG_KEY = Symbol('liquid-glass-config')
const LOCALE_KEY = Symbol('liquid-glass-locale')

type ConfigRef = ComputedRef<GlassConfig>
type LocaleRef = ComputedRef<GlassLocale>

/* ---------- Providers ---------- */

export const GlassConfigProvider = defineComponent({
  name: 'GlassConfigProvider',
  props: {
    theme: { type: String as PropType<GlassConfig['theme']>, default: undefined },
    tokens: { type: Object as PropType<GlassTokens>, default: undefined },
    size: { type: String as PropType<GlassConfig['size']>, default: undefined },
    disabled: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    motion: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    direction: { type: String as PropType<GlassConfig['direction']>, default: undefined },
    getPopupContainer: { type: Function as PropType<GlassConfig['getPopupContainer']>, default: undefined },
    locale: { type: Object as PropType<GlassLocale>, default: undefined },
  },
  setup(props, { slots }) {
    const parent = inject<ConfigRef | null>(CONFIG_KEY, null)
    const config = computed<GlassConfig>(() => {
      const base = parent?.value ?? {}
      const next: GlassConfig = { ...base }
      if (props.theme !== undefined) next.theme = props.theme
      if (props.size !== undefined) next.size = props.size
      if (props.disabled !== undefined) next.disabled = props.disabled
      if (props.motion !== undefined) next.motion = props.motion
      if (props.direction !== undefined) next.direction = props.direction
      if (props.getPopupContainer !== undefined) next.getPopupContainer = props.getPopupContainer
      if (props.tokens) next.tokens = { ...base.tokens, ...props.tokens }
      return next
    })
    provide(CONFIG_KEY, config)
    if (props.locale)
      provide(
        LOCALE_KEY,
        computed(() => props.locale as GlassLocale),
      )
    return () => slots.default?.()
  },
})

export const GlassLocaleProvider = defineComponent({
  name: 'GlassLocaleProvider',
  props: {
    locale: { type: Object as PropType<GlassLocale>, required: true },
  },
  setup(props, { slots }) {
    provide(
      LOCALE_KEY,
      computed(() => props.locale),
    )
    return () => slots.default?.()
  },
})

/* ---------- Slot bridge: React renders a placeholder, Vue teleports into it ---------- */

type Register = (name: string, el: HTMLElement | null) => void

const ReactSlot = memo(function ReactSlot({ name, register }: { name: string; register: Register }) {
  const ref = useCallback(
    (node: HTMLElement | null) => {
      register(name, node)
    },
    [name, register],
  )
  return createElement('span', { 'data-lg-slot': name, style: { display: 'contents' }, ref })
})

/* ---------- Attribute translation ---------- */

const BOOLEAN_PROPS = new Set([
  'disabled',
  'loading',
  'block',
  'danger',
  'closable',
  'clearable',
  'multiple',
  'showTotal',
  'showValue',
  'flatChildren',
  'iconOnly',
  'autoSize',
  'indeterminate',
  'defaultOpen',
  'defaultChecked',
  'virtual',
  'revealable',
  'searchable',
  'selectable',
  'selected',
  'open',
  'checked',
  'required',
  'inline',
  'vertical',
  'center',
  'closable',
  'sticky',
  'bordered',
  'expandable',
])

function camel(key: string) {
  if (key.startsWith('data-') || key.startsWith('aria-') || key.startsWith('onUpdate:')) return key
  if (key === 'class') return 'className'
  if (key === 'for') return 'htmlFor'
  return key.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
}

function normalizeStyle(style: unknown) {
  if (typeof style !== 'string') return style
  const out: Record<string, string> = {}
  const el = document.createElement('div')
  el.style.cssText = style
  for (let i = 0; i < el.style.length; i++) {
    const prop = el.style.item(i)
    const key = prop.startsWith('--') ? prop : prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
    out[key] = el.style.getPropertyValue(prop)
  }
  return out
}

interface ModelSpec {
  prop: string
  parse?: (value: unknown) => unknown
}

const fromEvent = (value: unknown) => {
  if (value && typeof value === 'object' && 'target' in value) {
    return (value as { target: { value?: unknown } }).target.value
  }
  return value
}

const CHECKED_MODELS: Record<string, ModelSpec> = {
  GlassCheckbox: { prop: 'checked' },
  GlassSwitch: { prop: 'checked' },
}

const VALUE_MODELS: Record<string, ModelSpec> = {}
for (const name of [
  'GlassInput',
  'GlassTextarea',
  'GlassInputNumber',
  'GlassSelect',
  'GlassAutoComplete',
  'GlassCascader',
  'GlassColorPicker',
  'GlassSlider',
  'GlassSegmented',
  'GlassStepper',
  'GlassTabs',
  'GlassPagination',
  'GlassRadioGroup',
  'GlassRate',
  'GlassTransfer',
  'GlassTreeSelect',
  'GlassDatePicker',
  'GlassRangePicker',
  'GlassTimePicker',
  'GlassMentions',
  'GlassUpload',
  'GlassAnchor',
]) {
  VALUE_MODELS[name] = { prop: 'value', parse: fromEvent }
}
const CLOSE_EVENTS = new Set(['GlassModal', 'GlassDrawer'])

/* ---------- Component factory ---------- */

export function defineGlassComponent<P = Record<string, unknown>>(ReactComponent: ComponentType<P>, name: string) {
  const model = CHECKED_MODELS[name] ?? VALUE_MODELS[name]
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      modelValue: { type: null as unknown as PropType<unknown>, default: undefined },
    },
    setup(props, { attrs, slots, emit, expose }) {
      const host = ref<HTMLElement | null>(null)
      const targets = reactive<Record<string, HTMLElement>>({})
      const config = inject<ConfigRef | null>(CONFIG_KEY, null)
      const locale = inject<LocaleRef | null>(LOCALE_KEY, null)
      let root: Root | null = null
      let alive = true
      let frame = 0

      const register: Register = (slotName, el) => {
        if (!alive) return
        if (el) targets[slotName] = el
        else delete targets[slotName]
      }

      const buildProps = () => {
        const out: Record<string, unknown> = {}
        for (const [rawKey, rawValue] of Object.entries(attrs)) {
          if (rawKey === 'modelValue' || rawKey.startsWith('onUpdate:')) continue
          const key = camel(rawKey)
          let value = rawValue
          if (key === 'style') value = normalizeStyle(value)
          else if (BOOLEAN_PROPS.has(key) && value === '') value = true
          out[key] = value
        }
        if (model && props.modelValue !== undefined) {
          out[model.prop] = props.modelValue
          const previous = out.onChange as ((...args: unknown[]) => void) | undefined
          out.onChange = (...args: unknown[]) => {
            previous?.(...args)
            emit('update:modelValue', model.parse ? model.parse(args[0]) : args[0])
          }
        }
        if (CLOSE_EVENTS.has(name)) {
          const update = (attrs as Record<string, unknown>)['onUpdate:open'] as ((v: boolean) => void) | undefined
          if (update || out.open !== undefined) {
            const previous = out.onClose as ((...args: unknown[]) => void) | undefined
            out.onClose = (...args: unknown[]) => {
              previous?.(...args)
              update?.(false)
              if (attrs.open !== undefined) emit('update:open', false)
            }
          }
        }
        if (slots.default) {
          out.children = createElement(ReactSlot, { key: 'default', name: 'default', register })
        }
        for (const slotName of Object.keys(slots)) {
          if (slotName === 'default') continue
          if (!(slotName in out)) {
            out[slotName] = createElement(ReactSlot, { key: slotName, name: slotName, register })
          }
        }
        return out
      }

      const renderReact = () => {
        if (!root) return
        const cfg = { ...(config?.value ?? {}) }
        const providerProps: GlassConfigProviderProps = {}
        if (cfg.theme !== undefined) providerProps.theme = cfg.theme
        if (cfg.tokens !== undefined) providerProps.tokens = cfg.tokens
        if (cfg.size !== undefined) providerProps.size = cfg.size
        if (cfg.disabled !== undefined) providerProps.disabled = cfg.disabled
        if (cfg.motion !== undefined) providerProps.motion = cfg.motion
        if (cfg.direction !== undefined) providerProps.direction = cfg.direction
        if (cfg.getPopupContainer !== undefined) providerProps.getPopupContainer = cfg.getPopupContainer
        if (locale?.value) providerProps.locale = locale.value
        const element = createElement(ReactComponent as ComponentType<Record<string, unknown>>, buildProps())
        root.render(
          Object.keys(providerProps).length ? createElement(ReactConfigProvider, providerProps, element) : element,
        )
      }

      const schedule = () => {
        if (!alive || frame) return
        frame = requestAnimationFrame(() => {
          frame = 0
          renderReact()
        })
      }

      onMounted(() => {
        if (!host.value) return
        root = createRoot(host.value)
        renderReact()
      })

      onBeforeUnmount(() => {
        alive = false
        if (frame) cancelAnimationFrame(frame)
        root?.unmount()
        root = null
      })

      watch(
        () => ({ ...attrs }),
        () => schedule(),
        { deep: true, flush: 'post' },
      )
      watch(
        () => props.modelValue,
        () => schedule(),
        { flush: 'post' },
      )
      if (config) watch(config, () => schedule(), { deep: true, flush: 'post' })
      if (locale) watch(locale, () => schedule(), { deep: true, flush: 'post' })

      expose({
        get element() {
          return (host.value?.firstElementChild as HTMLElement | null) ?? null
        },
      })

      return () => {
        const view: VNode[] = [
          h('span', {
            key: 'host',
            ref: host,
            style: { display: 'contents' },
            'data-lg-vue': name,
          }),
        ]
        for (const slotName of Object.keys(slots)) {
          const target = targets[slotName]
          if (target) {
            view.push(h(Teleport, { key: 'slot-' + slotName, to: target }, { default: () => slots[slotName]?.() }))
          }
        }
        return view
      }
    },
  }) as unknown as Component
}
