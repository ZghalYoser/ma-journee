import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  base: './', plugins: [react()],
  resolve: { alias: { '@shared': fileURLToPath(new URL('./supabase/functions/_shared', import.meta.url)) } },
  build: { target: 'es2022', assetsInlineLimit: 0 }, preview: { port: 4173, strictPort: true },
});
