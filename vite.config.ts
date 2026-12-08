/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Web 100 % estática: todo se empaqueta en el build, sin CDN en tiempo de ejecución.
export default defineConfig({
  // Rutas relativas: la web funciona igual en la raíz de un dominio o en una subcarpeta (p. ej. GitHub Pages).
  base: './',
  plugins: [react(), tailwindcss()],
  test: {
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
    environment: 'node',
  },
})
