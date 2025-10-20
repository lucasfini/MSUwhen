import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  build: {
    sourcemap: true,
    outDir: path.resolve(__dirname, '../backend/public'),
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://meet.msuit.ca/'
      }
    }
  },
  define: {
    // Explicitly define these values for production
    'import.meta.env.VITE_AZURE_CLIENT_ID': '"954e8da4-e813-4ac1-8b16-29638f71291a"',
    'import.meta.env.VITE_AZURE_TENANT_ID': '"52e54255-72b0-4649-951a-2de4c170009d"',
    'import.meta.env.VITE_REDIRECT_URI': 'https://3.229.96.122/'
  }
});