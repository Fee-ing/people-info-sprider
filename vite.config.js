import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VITE_PROXY_CONFIG } from './src/utils/config.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '', 
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0, 
  },
  server: {
    proxy: {
      '/api': {
        ...VITE_PROXY_CONFIG,
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            // 在代理层添加服务器需要的特殊请求头
            Object.entries(VITE_PROXY_CONFIG.headers).forEach(([key, value]) => {
              proxyReq.setHeader(key, value);
            });
            proxyReq.removeHeader('origin');
          });
          proxy.on('proxyRes', (proxyRes, req, res) => {
            const allowOrigin = proxyRes.headers['access-control-allow-origin'];
            if (allowOrigin) {
              proxyRes.headers['access-control-allow-origin'] = '*';
            }
          });
        }
      }
    }
  }
})