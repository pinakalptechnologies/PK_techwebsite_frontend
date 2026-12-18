import { StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { StaticRouter } from "react-router-dom"

import { takeSsrJsonLd } from "@/components/site/SeoHead"
import App from "@/App"

export function render(url: string): { html: string; jsonLd: string[] } {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  )
  return { html, jsonLd: takeSsrJsonLd() }
}
