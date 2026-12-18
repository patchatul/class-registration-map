import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from "path"
import { handleApi } from "./server/banner"

// Serves /api/* (USF Banner class search proxy) from the dev and preview servers.
const bannerApi = (): Plugin => ({
  name: "usf-banner-api",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url?.startsWith("/api/")) void handleApi(req, res, next)
      else next()
    })
  },
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url?.startsWith("/api/")) void handleApi(req, res, next)
      else next()
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), bannerApi()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
