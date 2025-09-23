import { FileBasedRouterVite } from '@feoe/fs-router/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig(() => {
  // 默认配置
  return {
    plugins: [react(), tailwindcss(), FileBasedRouterVite()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
  };
});
