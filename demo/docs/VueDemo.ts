import { createApp, defineComponent, h, reactive, ref } from 'vue'
import {
  GlassAlert,
  GlassButton,
  GlassCard,
  GlassConfigProvider,
  GlassInput,
  GlassModal,
  GlassSegmented,
  GlassSelect,
  GlassSlider,
  GlassSwitch,
  GlassTag,
  GlassToaster,
  enUS,
  toast,
  zhCN,
} from '../../src/vue'
import './vue-demo.css'

export type VueDemoLang = 'zh' | 'en'

export interface VueDemoHandle {
  update(lang: VueDemoLang): void
  unmount(): void
}

const COPY = {
  zh: {
    save: '保存',
    reset: '重置',
    notify: '通知',
    search: '搜索组件…',
    cities: [
      { value: 'sh', label: '上海' },
      { value: 'bj', label: '北京' },
      { value: 'sz', label: '深圳' },
    ],
    views: [
      { value: 'day', label: '日' },
      { value: 'week', label: '周' },
      { value: 'month', label: '月' },
    ],
    volume: '音量',
    saved: '已保存',
    alertTitle: 'Vue 3 绑定已生效',
    alertBody: '这段提示内容来自 Vue 插槽，渲染在真实的液态玻璃组件里。',
    cardTitle: '同一套材质，两种框架',
    cardBody: '按钮、输入框、选择器和弹窗都由 Vue 状态驱动。',
    openModal: '打开弹窗',
    toast: '轻提示',
    toastMsg: '来自 Vue 的轻提示',
    modalTitle: '确认保存？',
    modalBody: '弹窗正文与底部按钮来自 Vue 具名插槽。',
    cancel: '取消',
    confirm: '确认',
    state: '当前状态',
    on: '开',
    off: '关',
  },
  en: {
    save: 'Save',
    reset: 'Reset',
    notify: 'Notify',
    search: 'Search components…',
    cities: [
      { value: 'sh', label: 'Shanghai' },
      { value: 'bj', label: 'Beijing' },
      { value: 'sz', label: 'Shenzhen' },
    ],
    views: [
      { value: 'day', label: 'Day' },
      { value: 'week', label: 'Week' },
      { value: 'month', label: 'Month' },
    ],
    volume: 'Volume',
    saved: 'Saved',
    alertTitle: 'Vue 3 binding is live',
    alertBody: 'This message comes from a Vue slot rendered inside a real liquid glass component.',
    cardTitle: 'One material, two frameworks',
    cardBody: 'Buttons, inputs, selects and the dialog are all driven by Vue state.',
    openModal: 'Open dialog',
    toast: 'Toast',
    toastMsg: 'Toast from Vue',
    modalTitle: 'Save changes?',
    modalBody: 'The dialog body and footer come from Vue named slots.',
    cancel: 'Cancel',
    confirm: 'Confirm',
    state: 'State',
    on: 'on',
    off: 'off',
  },
} as const

const V = {
  Alert: GlassAlert as any,
  Button: GlassButton as any,
  Card: GlassCard as any,
  Input: GlassInput as any,
  Modal: GlassModal as any,
  Segmented: GlassSegmented as any,
  Select: GlassSelect as any,
  Slider: GlassSlider as any,
  Switch: GlassSwitch as any,
  Tag: GlassTag as any,
}

const Demo = defineComponent({
  props: { lang: { type: String as () => VueDemoLang, required: true } },
  setup(props) {
    const enabled = ref(true)
    const name = ref('')
    const city = ref('sh')
    const volume = ref(40)
    const view = ref('week')
    const modal = ref(false)
    const count = ref(0)

    return () => {
      const t = COPY[props.lang]
      return h('div', { class: 'vue-demo' }, [
        h('div', { class: 'vue-demo__row' }, [
          h(
            V.Button,
            {
              variant: 'tinted',
              onClick: () => {
                count.value++
                toast.success(t.saved)
              },
            },
            { default: () => `${t.save} (${count.value})` },
          ),
          h(V.Button, { onClick: () => (count.value = 0) }, { default: () => t.reset }),
          h('span', { class: 'vue-demo__switch' }, [
            t.notify,
            h(V.Switch, {
              modelValue: enabled.value,
              'onUpdate:modelValue': (value: boolean) => (enabled.value = value),
              'aria-label': t.notify,
            }),
          ]),
        ]),
        h('div', { class: 'vue-demo__row' }, [
          h(V.Input, {
            modelValue: name.value,
            'onUpdate:modelValue': (value: string) => (name.value = value),
            placeholder: t.search,
            clearable: true,
            style: { width: '230px' },
          }),
          h(V.Select, {
            modelValue: city.value,
            'onUpdate:modelValue': (value: string) => (city.value = value),
            options: t.cities.map((o) => ({ ...o })),
            style: { width: '150px' },
          }),
        ]),
        h('div', { class: 'vue-demo__row' }, [
          h(V.Segmented, {
            modelValue: view.value,
            'onUpdate:modelValue': (value: string) => (view.value = value),
            options: t.views.map((o) => ({ ...o })),
          }),
          h(V.Slider, {
            modelValue: volume.value,
            'onUpdate:modelValue': (value: number) => (volume.value = value),
            style: { width: '180px' },
            'aria-label': t.volume,
          }),
          h(V.Tag, { color: '#0a84ff' }, { default: () => `${t.volume} ${volume.value}` }),
        ]),
        h(V.Alert, { type: 'info', title: t.alertTitle }, { default: () => t.alertBody }),
        h(
          V.Card,
          { style: { padding: '18px 20px', borderRadius: '22px' } },
          {
            default: () => [
              h('strong', null, t.cardTitle),
              h('p', { class: 'vue-demo__hint' }, t.cardBody),
              h('div', { class: 'vue-demo__row' }, [
                h(
                  V.Button,
                  { variant: 'tinted', onClick: () => (modal.value = true) },
                  { default: () => t.openModal },
                ),
                h(V.Button, { onClick: () => toast(t.toastMsg) }, { default: () => t.toast }),
              ]),
            ],
          },
        ),
        h(
          V.Modal,
          {
            open: modal.value,
            onClose: () => (modal.value = false),
            title: t.modalTitle,
            closable: true,
          },
          {
            default: () => t.modalBody,
            footer: () => [
              h(V.Button, { onClick: () => (modal.value = false) }, { default: () => t.cancel }),
              h(
                V.Button,
                {
                  variant: 'tinted',
                  onClick: () => {
                    modal.value = false
                    toast.success(t.saved)
                  },
                },
                { default: () => t.confirm },
              ),
            ],
          },
        ),
        h(GlassToaster),
        h(
          'p',
          { class: 'vue-demo__state', 'aria-live': 'polite' },
          `${t.state}: ${enabled.value ? t.on : t.off} · ${name.value || '—'} · ${city.value} · ${volume.value} · ${view.value}`,
        ),
      ])
    }
  },
})

export function mountVueDemo(el: HTMLElement, lang: VueDemoLang): VueDemoHandle {
  const state = reactive<{ lang: VueDemoLang }>({ lang })
  const host = defineComponent({
    setup: () => () =>
      h(
        GlassConfigProvider,
        { locale: state.lang === 'en' ? enUS : zhCN },
        {
          default: () => h(Demo, { lang: state.lang }),
        },
      ),
  })
  const app = createApp(host)
  app.mount(el)
  return {
    update(next) {
      state.lang = next
    },
    unmount() {
      app.unmount()
    },
  }
}
