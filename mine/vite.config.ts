import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Backend (FastAPI/uvicorn) runs on :8000 and serves /api/* + the built
// dist/ in production. In dev, Vite runs standalone on :5173 and the app
// talks directly to http://127.0.0.1:8000 (see src/lib/apiBase.ts) rather
// than proxying, since the backend already allows cross-origin requests.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
  },
});
