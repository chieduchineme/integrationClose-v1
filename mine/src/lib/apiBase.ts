// In production the backend serves this app's built dist/ directly, so a
// same-origin relative path works. In dev (`npm run dev`, Vite on :5173)
// the app talks straight to the backend on :8000 instead of proxying —
// the backend already sets permissive CORS headers for this.
export const API_BASE = import.meta.env.DEV ? 'http://127.0.0.1:8000' : '';
