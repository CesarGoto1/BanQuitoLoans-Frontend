import { existsSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const asistenteRag = fileURLToPath(new URL('../RAG/BanQuitoLoans-AsistenteRag/frontend/src/index.js', import.meta.url));
const asistenteRagPendiente = fileURLToPath(new URL('./src/compartido/asistenteRagPendiente.js', import.meta.url));

export default defineConfig(({ mode }) => {
  const entorno = loadEnv(mode, process.cwd(), '');
  const gateway = entorno.VITE_GATEWAY ?? 'http://localhost:8000';
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@banquito/asistente-rag': existsSync(asistenteRag) ? asistenteRag : asistenteRagPendiente,
      },
      dedupe: ['react', 'react-dom'],
    },
    server: {
      port: 5200,
      proxy: { '/api': { target: gateway, changeOrigin: true } },
    },
  };
});
