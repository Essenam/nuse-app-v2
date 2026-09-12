import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      // Service worker stays OFF in dev so the Lovable preview iframe is never affected.
      devOptions: { enabled: false },
      // src/main.tsx is the only registrar (it guards preview/iframe hosts).
      injectRegister: null,
      includeAssets: ["favicon.png", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "Nuse — Financial tracker",
        short_name: "Nuse",
        description: "Track income, expenses and build credit history.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#fef9f3",
        theme_color: "#d4a017",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/~oauth/, /\/admin/],
        runtimeCaching: [
          {
            // Cache Supabase REST GETs so data shows up offline (NetworkFirst with fallback)
            urlPattern: ({ url, request }) =>
              url.hostname.endsWith("supabase.co") && request.method === "GET",
            handler: "NetworkFirst",
            options: {
              cacheName: "nuse-supabase-get",
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ request }) => ["image", "font", "style", "script"].includes(request.destination),
            handler: "CacheFirst",
            options: {
              cacheName: "nuse-static",
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 60 },
            },
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
      "@tanstack/react-query-persist-client",
      "@tanstack/query-sync-storage-persister",
      "@tanstack/query-persist-client-core",
    ],
  },
  optimizeDeps: {
    include: [
      "@tanstack/react-query",
      "@tanstack/react-query-persist-client",
      "@tanstack/query-sync-storage-persister",
      "@tanstack/query-persist-client-core",
    ],
  },
}));
