import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './', // la démo est publiée dans un sous-dossier
  plugins: [react()],
})
