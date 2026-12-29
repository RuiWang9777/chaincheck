import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    modulePreload: false,
    // The deployable build and the portable HTML share this single local bundle.
    rollupOptions: { output: { inlineDynamicImports: true } },
    chunkSizeWarningLimit: 700,
  },
})
