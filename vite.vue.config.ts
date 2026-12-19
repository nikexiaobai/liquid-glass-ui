import { defineConfig } from 'vite'

// Builds the Vue 3 entry (`dist/vue.js`). The React implementation is bundled in,
// while React, React DOM and Vue stay external peers. Styles come from the main build.
export default defineConfig({
  plugins: [
    {
      name: 'liquid-glass-drop-vue-css',
      generateBundle(_options, bundle) {
        for (const file of Object.keys(bundle)) {
          if (file.endsWith('.css')) delete bundle[file]
        }
      },
    },
  ],
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'src/vue/index.ts',
      formats: ['es'],
      fileName: () => 'vue.js',
    },
    rollupOptions: {
      external: ['vue', 'react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    },
  },
})
