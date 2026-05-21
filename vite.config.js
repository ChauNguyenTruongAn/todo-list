import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import apiApp from './api/index.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // The third parameter '' loads all env variables regardless of prefix.
  const env = loadEnv(mode, process.cwd(), '');
  
  // Expose env variables to process.env for the backend Express app to use locally
  process.env.POSTGRES_URL = env.POSTGRES_URL || env.VITE_PUBLIC_POSTGRES_URL_POSTGRES_URL || process.env.POSTGRES_URL;

  return {
    plugins: [
      react(),
      {
        name: 'api-server',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url.startsWith('/api')) {
              apiApp(req, res, next);
            } else {
              next();
            }
          });
        }
      }
    ]
  };
});
