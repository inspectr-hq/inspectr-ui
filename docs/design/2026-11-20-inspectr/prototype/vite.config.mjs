import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    outDir: 'dist/client'
  },
  optimizeDeps: {
    include: ['react', 'react-dom/client']
  },
  server: {
    // Writing visual evidence must not reload the screen being captured.
    watch: { ignored: ['**/qa/**'] },
    host: '0.0.0.0',
    allowedHosts: ['terminal.local'],
    warmup: {
      clientFiles: ['./src/main.jsx']
    }
  },
  plugins: [react(), tailwindcss()]
});
