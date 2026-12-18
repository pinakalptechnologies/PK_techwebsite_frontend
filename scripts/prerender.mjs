import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, "..")
const distDir = path.join(root, "dist")
const ssrDir = path.join(root, "dist-ssr")

const templatePath = path.join(distDir, "index.html")
const template = fs.readFileSync(templatePath, "utf8")
const ssrModuleUrl = pathToFileURL(path.join(ssrDir, "entry-server.js")).href
const { render } = await import(ssrModuleUrl)

const routes = ["/", "/tech", "/services", "/work", "/about", "/request", "/software", "/ai", "/data", "/security"]

function splitHeadAndBody(renderedHtml) {
  const headTags = []
  let body = renderedHtml

  const patterns = [
    /<title>[\s\S]*?<\/title>/gi,
    /<meta\b[^>]*>/gi,
    /<link\b[^>]*rel=["']canonical["'][^>]*>/gi,
    /<script\b[^>]*data-seo-jsonld=["']true["'][^>]*>[\s\S]*?<\/script>/gi,
  ]

  for (const pattern of patterns) {
    body = body.replace(pattern, (match) => {
      headTags.push(match)
      return ""
    })
  }

  return { head: headTags.join("\n    "), body }
}

function escapeJsonLd(json) {
  return json.replace(/</g, "\\u003c")
}

for (const route of routes) {
  const rendered = render(route)
  const rawHtml = typeof rendered === "string" ? rendered : rendered.html
  const jsonLd = typeof rendered === "string" ? [] : rendered.jsonLd ?? []
  const { head, body } = splitHeadAndBody(rawHtml)
  const ldTags = jsonLd
    .map(
      (json) =>
        `<script type="application/ld+json" data-seo-jsonld="true">${escapeJsonLd(json)}</script>`,
    )
    .join("\n    ")
  const headWithLd = [head, ldTags].filter(Boolean).join("\n    ")

  const pageHtml = template
    .replace(/<title>[\s\S]*?<\/title>/i, headWithLd)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`)

  const outFile =
    route === "/"
      ? path.join(distDir, "index.html")
      : path.join(distDir, route.slice(1), "index.html")

  fs.mkdirSync(path.dirname(outFile), { recursive: true })
  fs.writeFileSync(outFile, pageHtml, "utf8")
  console.log(`Prerendered ${route} -> ${path.relative(root, outFile)}`)
}

fs.rmSync(ssrDir, { recursive: true, force: true })
