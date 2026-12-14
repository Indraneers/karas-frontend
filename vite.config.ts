import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import tailwindcss from "@tailwindcss/vite";
import svgr from "vite-plugin-svgr";
import path from "path";

// `npm run dev:remote` runs this UI against the dev server's backend.
// /api is proxied (same origin, so no CORS); login goes to dev's Keycloak,
// whose karas-frontend client allows http://localhost:5173.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxyTarget = env.DEV_PROXY_TARGET;
  return {
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    tailwindcss(),
    react(),
    svgr(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    host: true,
    strictPort: true,
    // lets a Cloudflare quick tunnel show this dev server to someone else
    allowedHosts: [".trycloudflare.com", ".ngrok-free.app", ".ngrok.app"],
    port: 5173,
    watch: {
      usePolling: true,
    },
    proxy: proxyTarget
      ? {
          "/api": {
            target: proxyTarget,
            changeOrigin: true,
            secure: true,
            // The backend's CORS only allows its own origin; writes carry an Origin header.
            headers: { Origin: proxyTarget },
          },
        }
      : undefined,
  },
  };
});