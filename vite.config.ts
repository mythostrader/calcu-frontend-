import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

const execFileAsync = promisify(execFile)

const findChromiumBinary = (): string | null => {
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ]
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin
  }
  return null
}

const localPdfExportPlugin = (): Plugin => ({
  name: 'local-vector-pdf-export',
  configureServer(server) {
    server.middlewares.use('/api/export-pdf', (req, res, next) => {
      if (req.method !== 'POST') {
        next()
        return
      }

      const chunks: Buffer[] = []
      req.on('data', (chunk: Buffer) => chunks.push(chunk))
      req.on('end', async () => {
        const chromeBin = findChromiumBinary()
        if (!chromeBin) {
          res.statusCode = 501
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, error: 'Chromium not found' }))
          return
        }

        const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        const htmlPath = path.join(os.tmpdir(), `nsdw-quote-${stamp}.html`)
        const pdfPath = path.join(os.tmpdir(), `nsdw-quote-${stamp}.pdf`)

        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
            html?: string
            fileName?: string
          }
          if (!body.html) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: 'Missing HTML payload' }))
            return
          }

          fs.writeFileSync(htmlPath, body.html, 'utf8')

          await execFileAsync(
            chromeBin,
            [
              '--headless=new',
              '--disable-gpu',
              '--no-sandbox',
              '--no-pdf-header-footer',
              '--print-to-pdf-no-header',
              `--print-to-pdf=${pdfPath}`,
              `file://${htmlPath}`,
            ],
            { timeout: 25000 }
          )

          if (!fs.existsSync(pdfPath)) {
            throw new Error('PDF file was not created by Chromium')
          }

          const pdfBuffer = fs.readFileSync(pdfPath)
          const safeName = (body.fileName || 'Estimation.pdf').replace(/[^a-zA-Z0-9._-]+/g, '_')
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/pdf')
          res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`)
          res.setHeader('Content-Length', String(pdfBuffer.length))
          res.end(pdfBuffer)
        } catch (err) {
          console.error('[local-vector-pdf-export] Error:', err)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'PDF export failed',
            })
          )
        } finally {
          try {
            if (fs.existsSync(htmlPath)) fs.unlinkSync(htmlPath)
          } catch {
            // ignore
          }
          try {
            if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath)
          } catch {
            // ignore
          }
        }
      })
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), localPdfExportPlugin()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 750,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react'
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'vendor-icons'
          }
          if (id.includes('node_modules/@google/genai/')) {
            return 'vendor-ai'
          }
          if (id.includes('node_modules/tesseract.js/')) {
            return 'vendor-ocr'
          }
          if (id.includes('node_modules/@capacitor/')) {
            return 'vendor-capacitor'
          }
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
})
