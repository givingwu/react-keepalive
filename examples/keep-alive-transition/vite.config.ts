import { defineConfig } from 'vite'
import { FileBasedRouterVite } from "@feoe/fs-router/vite"
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), FileBasedRouterVite()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@feoe/react-keepalive": path.resolve(__dirname, "../../src")
    },
  },
})
