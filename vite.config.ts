import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"
import { inspectAttr } from "kimi-plugin-inspect-react"
import { MonitorService, handleApiRequest } from "./server/monitor.mjs"

type GlobalWithMonitor = typeof globalThis & {
  __mitncMonitorService?: MonitorService
}

function monitorApiPlugin(): Plugin {
  return {
    name: "mitnc-monitor-api",
    configureServer(server) {
      const g = globalThis as GlobalWithMonitor
      if (!g.__mitncMonitorService) {
        g.__mitncMonitorService = new MonitorService()
        void g.__mitncMonitorService.start()
      }
      const service = g.__mitncMonitorService
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/")) {
          next()
          return
        }
        handleApiRequest(service, req, res)
          .then((handled) => {
            if (!handled) next()
          })
          .catch((error) => next(error))
      })
    },
  }
}

export default defineConfig({
  base: "./",
  plugins: [monitorApiPlugin(), inspectAttr(), react()],
  server: {
    port: 3000,
    strictPort: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
