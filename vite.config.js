import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react' // solo si usas React
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
