import { docPlugin } from './scripts/docs.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode }) => {
  // `npm run dev` / `npm run build:demo` → the playground in ./demo
  if (command === 'serve' || mode === 'demo') {
    return {
      plugins: [react(), docPlugin()],
      root: 'demo',
      base: './',
      define: {
        __VUE_OPTIONS_API__: 'true',
        __VUE_PROD_DEVTOOLS__: 'false',
        __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
      },
      build: { outDir: '../demo-dist', emptyOutDir: true },
    }
  }

  // `npm run build` → the library
  return {
    plugins: [react()],
    build: {
      lib: {
        entry: 'src/index.ts',
        formats: ['es'],
        fileName: 'liquid-glass-ui',
        cssFileName: 'liquid-glass-ui',
      },
      rollupOptions: {
        external: ['react', 'react-dom', 'react/jsx-runtime'],
        output: {
          // Keep module boundaries for downstream tree shaking. In particular,
          // a single Button must not pull in the QR encoder or the icon set.
          preserveModules: true,
          preserveModulesRoot: 'src',
          entryFileNames: (chunk) =>
            chunk.facadeModuleId?.endsWith('/src/index.ts')
              ? 'liquid-glass-ui.js'
              : chunk.name.replace('node_modules', '_vendor') + '.js',
        },
      },
    },
  }
})
