import { StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { StaticRouter } from "react-router-dom"

import { takeSsrJsonLd } from "@/components/site/SeoHead"
import { AboutPage } from "@/pages/AboutPage"
import { InboxPage } from "@/pages/InboxPage"
import { PillarPage } from "@/pages/PillarPage"
import { RequestPage } from "@/pages/RequestPage"
import { ServicesPage } from "@/pages/ServicesPage"
import { TechHomePage } from "@/pages/TechHomePage"
import { WorkPage } from "@/pages/WorkPage"
import App from "@/App"

const ssrPages = {
  PillarPage,
  ServicesPage,
  WorkPage,
  AboutPage,
  RequestPage,
  InboxPage,
  TechHomePage,
}

export function render(url: string): { html: string; jsonLd: string[] } {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App pages={ssrPages} />
      </StaticRouter>
    </StrictMode>,
  )
  return { html, jsonLd: takeSsrJsonLd() }
}
