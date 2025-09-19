import { FileBasedRouterVite } from '@feoe/fs-router/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // 演示模式配置
  if (mode === 'demo') {
    return {
      plugins: [react(), tailwindcss()],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, 'src'),
          '@feoe/react-keepalive': path.resolve(__dirname, '../../src'),
        },
      },
      build: {
        rollupOptions: {
          input: {
            demo: path.resolve(__dirname, 'demo.html'),
          },
        },
      },
    };
  }

  // 默认配置
  return {
    plugins: [react(), tailwindcss(), FileBasedRouterVite()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@feoe/react-keepalive': path.resolve(__dirname, '../../src'),
      },
    },
  };
});
