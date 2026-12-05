import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig(({ command, mode }) => {
  // A deployed build must never call localhost. Vite reads .env for production builds too,
  // so a .env copied from .env.example would otherwise bake http://localhost:3000 in.
  const apiUrl = loadEnv(mode, process.cwd()).VITE_API_URL ?? '';
  if (command === 'build' && mode === 'production' && /localhost|127\.0\.0\.1|\[::1\]/i.test(apiUrl)) {
    throw new Error(
      'VITE_API_URL points at localhost. A production build must use the deployed backend URL. ' +
        'Set VITE_API_URL to it, or build with --mode development for a local test.',
    );
  }
  return {
    plugins: [react()],
    server: { port: 5173, strictPort: true },
    // One site, three pages: the landing page, the Plainsight dashboard and the Cook or Cope Wrapped story.
    build: {
      rollupOptions: {
        input: {
          home: resolve(import.meta.dirname, 'index.html'),
          app: resolve(import.meta.dirname, 'app/index.html'),
          wrapped: resolve(import.meta.dirname, 'wrapped/index.html'),
        },
      },
    },
  };
});
