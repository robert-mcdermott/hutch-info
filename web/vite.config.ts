import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves project sites from /<repo>/, so built asset URLs
  // must be prefixed with the repository name.
  base: '/hutch-info/',
  plugins: [react()],
})
