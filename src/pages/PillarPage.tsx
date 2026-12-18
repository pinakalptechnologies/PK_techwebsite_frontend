import { useEffect, useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { Link, useLocation } from "react-router-dom"

import { SeoHead } from "@/components/site/SeoHead"
import { PILLAR_ASSEMBLED_EVENT, peekPillarAssembly, pillarThemeByPath, takePillarAssembly } from "@/content/pillarThemes"
import { domains, executivePillars } from "@/content/site"

export function PillarPage() {
  const location = useLocation()
  const page = pillarThemeByPath(location.pathname)
  const [assembling, setAssembling] = useState(() => {
    if (typeof window === "undefined") return false
    return peekPillarAssembly()
  })

  useEffect(() => {
    if (peekPillarAssembly()) takePillarAssembly()
    const done = () => setAssembling(false)
    window.addEventListener(PILLAR_ASSEMBLED_EVENT, done)
    return () => window.removeEventListener(PILLAR_ASSEMBLED_EVENT, done)
  }, [])

  if (!page) return null
  const pillar = executivePillars.find((item) => item.slug === page.slug)
  const pillarDomains = domains.filter((domain) => domain.pillarSlug === page.slug)
  if (!pillar) return null

  const word = page.label.endsWith(".") ? page.label.slice(0, -1) : page.label
  let order = 4

  return (
    <>
      <SeoHead title={`${pillar.title} — Pinakalp`} description={pillar.executiveSummary} path={page.path} />
      <main
        className={`pillar-page${assembling ? " is-assembling" : ""}`}
        data-pillar={page.id}
        data-assembling={assembling ? "true" : undefined}
        style={{ ["--pillar-accent" as string]: page.accent, ["--pillar-glow" as string]: page.glow }}
        aria-labelledby="pillar-page-title"
      >
        <h1 id="pillar-page-title" className="pillar-page-title" data-trace="title" data-trace-order="0">
          <span>{word}</span>
          <span className="pillar-page-dot">.</span>
        </h1>
        <p className="pillar-page-kicker" data-trace="divider" data-trace-order="1">
          {page.number}
        </p>
        <div className="pillar-page-rule" data-trace="divider" data-trace-order="2" />
        <p className="pillar-page-summary" data-trace="divider" data-trace-order="3">
          {pillar.executiveSummary}
        </p>
        <ul className="pillar-page-tags">
          {pillar.tags.map((tag) => {
            const traceOrder = order++
            return (
              <li key={tag} className="pillar-glass-pill" data-trace="pill" data-trace-order={traceOrder}>
                {tag}
              </li>
            )
          })}
        </ul>
        <ul className="pillar-domain-grid">
          {pillarDomains.map((domain) => {
            const traceOrder = order++
            return (
              <li key={domain.id}>
                <Link className="pillar-domain-card" to={`/services#${domain.id}`} data-trace="card" data-trace-order={traceOrder}>
                  <span>{domain.shortTitle}</span>
                  <p>{domain.plainSummary}</p>
                </Link>
              </li>
            )
          })}
        </ul>
        <div className="pillar-page-links">
          <Link className="twin-pill" to="/request">
            <span className="twin-pill-label" data-trace="cta" data-trace-order={order++}>
              Start a project brief
            </span>
            <span className="twin-pill-circle" data-trace="cta" data-trace-order={order++} aria-hidden="true">
              <ArrowUpRight size={15} />
            </span>
          </Link>
          <Link className="pillar-secondary-pill" to={`/services#${page.slug}`} data-trace="cta" data-trace-order={order++}>
            All {pillar.title} services
          </Link>
        </div>
      </main>
    </>
  )
}
