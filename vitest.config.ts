import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { artFiles } from './scripts/art-files.ts'

export default defineConfig({
  plugins: [react()],
  define: {
    __ART_FILES__: JSON.stringify(artFiles(fileURLToPath(new URL('.', import.meta.url)))),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@content': fileURLToPath(new URL('./content', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
    exclude: ['tests/behavior/**', 'node_modules/**'],
    css: false,
  },
})
