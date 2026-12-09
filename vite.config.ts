import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Satu config untuk Vite (dev/build) dan Vitest (tes), supaya plugin React sama.
// defineConfig diambil dari 'vitest/config' agar bagian `test` dikenali TypeScript.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom', // tes komponen butuh DOM tiruan
    setupFiles: ['./src/test/setup.ts'],
  },
})
