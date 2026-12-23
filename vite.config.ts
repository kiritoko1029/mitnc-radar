import fs from "fs"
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


function ogMetaPlugin(): Plugin {
  return {
    name: "mitnc-og-meta",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        const isZh = (ctx.filename || ctx.path || "").includes("zh/index.html")
        const metaFile = path.resolve(__dirname, isZh ? "public/og-meta-zh.json" : "public/og-meta.json")
        if (!fs.existsSync(metaFile)) return html
        try {
          const meta = JSON.parse(fs.readFileSync(metaFile, "utf8")) as {
            title: string
            description: string
            imageUrl: string
            url: string
          }
          const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
          const block = [
            `<!-- OG-META:START -->`,
            `<link rel="canonical" href="${esc(meta.url)}" />`,
            `<meta property="og:type" content="website" />`,
            `<meta property="og:site_name" content="MITNC Radar" />`,
            `<meta property="og:title" content="${esc(meta.title)}" />`,
            `<meta property="og:description" content="${esc(meta.description)}" />`,
            `<meta property="og:url" content="${esc(meta.url)}" />`,
            `<meta property="og:image" content="${esc(meta.imageUrl)}" />`,
            `<meta property="og:image:type" content="image/png" />`,
            `<meta property="og:image:width" content="1200" />`,
            `<meta property="og:image:height" content="630" />`,
            `<meta property="og:image:alt" content="${esc(meta.title)}" />`,
            `<meta name="twitter:card" content="summary_large_image" />`,
            `<meta name="twitter:title" content="${esc(meta.title)}" />`,
            `<meta name="twitter:description" content="${esc(meta.description)}" />`,
            `<meta name="twitter:image" content="${esc(meta.imageUrl)}" />`,
            `<!-- OG-META:END -->`,
          ].join("\n    ")
          return html.replace(/<!-- OG-META:START -->[\s\S]*?<!-- OG-META:END -->/, block)
        } catch {
          return html
        }
      },
    },
  }
}

export default defineConfig({
  base: "/",
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        zh: path.resolve(__dirname, "zh/index.html"),
      },
    },
  },
  plugins: [ogMetaPlugin(), monitorApiPlugin(), inspectAttr(), react()],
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
