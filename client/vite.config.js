import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The dev server forwards /api and /socket.io to Express, so the browser sees one origin
// (this keeps the httpOnly login cookie simple).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/socket.io': { target: 'http://localhost:5000', ws: true },
    },
  },
});
