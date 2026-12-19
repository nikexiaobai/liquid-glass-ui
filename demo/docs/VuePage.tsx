import { useEffect, useRef } from 'react'
import { CodeBlock } from './Example'
import type { VueDemoHandle, VueDemoLang } from './VueDemo'
import './vue-demo.css'

export function VuePage({ zh }: { zh: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const handle = useRef<VueDemoHandle | null>(null)

  useEffect(() => {
    let alive = true
    let mounted: VueDemoHandle | null = null
    import('./VueDemo').then(({ mountVueDemo }) => {
      if (!alive || !host.current) return
      mounted = mountVueDemo(host.current, zh ? 'zh' : 'en')
      handle.current = mounted
    })
    return () => {
      alive = false
      handle.current = null
      mounted?.unmount()
    }
    // The language is pushed through update() below without remounting the Vue app.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    handle.current?.update((zh ? 'zh' : 'en') as VueDemoLang)
  }, [zh])

  return (
    <article className="doc-article doc-guide doc-vue">
      <h1>Vue 3</h1>
      <p className="doc-intro">
        {zh
          ? '在 Vue 3 应用中使用同一套液态玻璃组件：92 个组件导出、相同的属性与事件，并支持 v-model 与插槽。'
          : 'Use the same liquid glass components in Vue 3: 92 exported components, the same props and events, plus v-model and slots.'}
      </p>

      <h2>{zh ? '安装' : 'Install'}</h2>
      <p>
        {zh
          ? '组件库提供 liquid-glass-ui/vue 入口。它复用同一套 React 实现来渲染界面，因此需要一并安装 vue、react 和 react-dom；样式仍从主包的 style.css 引入。'
          : 'The package ships a liquid-glass-ui/vue entry. It renders through the same React implementation, so install vue together with react and react-dom. Styles still come from the main style.css entry.'}
      </p>
      <CodeBlock zh={zh} code={'npm install liquid-glass-ui vue react react-dom'} />

      <h2>{zh ? '快速上手' : 'Quick start'}</h2>
      <CodeBlock
        zh={zh}
        code={`<script setup lang="ts">
import { ref } from 'vue'
import { GlassButton, GlassConfigProvider, GlassSwitch, ${zh ? 'zhCN' : 'enUS'} } from 'liquid-glass-ui/vue'
import 'liquid-glass-ui/style.css'

const enabled = ref(true)
const saved = ref(0)
</script>

<template>
  <GlassConfigProvider :locale="${zh ? 'zhCN' : 'enUS'}">
    <GlassSwitch v-model="enabled" />
    <GlassButton variant="tinted" @click="saved++">${zh ? '保存' : 'Save'} {{ saved }}</GlassButton>
  </GlassConfigProvider>
</template>`}
      />

      <h2>{zh ? '实时示例' : 'Live example'}</h2>
      <p>
        {zh
          ? '下面的按钮、开关、输入框、选择器、滑块、提示条、卡片和弹窗全部由 Vue 状态驱动，运行在真实的液态玻璃组件上：'
          : 'Every button, switch, input, select, slider, alert, card and dialog below is driven by Vue state and runs on the real liquid glass components:'}
      </p>
      <div ref={host} className="vue-demo-host" data-vue-demo />
      <p>
        {zh
          ? '当前页面的明暗主题与中英文切换同样会同步到这个 Vue 示例。'
          : 'The light / dark theme and Chinese / English switches on this page apply to this Vue example as well.'}
      </p>

      <h2>{zh ? '支持范围' : 'What is covered'}</h2>
      <ul className="vue-doc-list">
        <li>
          {zh
            ? '全部 92 个组件导出（含 Pro 系列与子组件），属性、事件回调与 React 版本保持一致。'
            : 'All 92 exported components, including Pro compositions and child components, with the same props and event callbacks as the React edition.'}
        </li>
        <li>
          {zh
            ? '常用表单组件支持 v-model，例如输入框、选择器、滑块、分段控制器、开关与复选框。'
            : 'Form controls support v-model, including inputs, selects, sliders, segmented controls, switches and checkboxes.'}
        </li>
        <li>
          {zh
            ? '默认插槽与具名插槽（如 footer、action、title）可直接使用；GlassConfigProvider 与 GlassLocaleProvider 是原生 Vue 组件，主题与语言会传递给内部所有组件和浮层。'
            : 'Default and named slots such as footer, action and title work directly. GlassConfigProvider and GlassLocaleProvider are native Vue components, and their theme and locale reach every nested component and overlay.'}
        </li>
        <li>
          {zh
            ? '仅支持浏览器端渲染；服务端渲染时请在客户端挂载。由于每个组件实例使用独立的 React 根节点，超长列表请优先使用虚拟滚动组件。'
            : 'Client-side rendering only; mount on the client. Each component instance owns a small React root, so use the virtualised components for long lists.'}
        </li>
      </ul>
    </article>
  )
}
