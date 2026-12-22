import { useEffect, useRef, useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { Link, useLocation } from "react-router-dom"

import { SeoHead } from "@/components/site/SeoHead"
import { PILLAR_ASSEMBLED_EVENT, peekPillarAssembly, pillarThemeByPath, takePillarAssembly } from "@/content/pillarThemes"
import { SITE_URL, domains, executivePillars, serviceSlug } from "@/content/site"

const MAX_FIRST_ROW_TRACED = 4

export function PillarPage() {
  const location = useLocation()
  const page = pillarThemeByPath(location.pathname)
  const rootRef = useRef<HTMLElement>(null)
  const [assembling, setAssembling] = useState(() => {
    if (typeof window === "undefined") return false
    return peekPillarAssembly()
  })
  const [pulsedId, setPulsedId] = useState<string | null>(null)

  useEffect(() => {
    if (peekPillarAssembly()) takePillarAssembly()
    const done = () => setAssembling(false)
    window.addEventListener(PILLAR_ASSEMBLED_EVENT, done)
    return () => window.removeEventListener(PILLAR_ASSEMBLED_EVENT, done)
  }, [])

  // Handle #domain-id or #service-slug deep links with smooth scroll + gentle ~1.2s contour pulse
  useEffect(() => {
    if (typeof window === "undefined" || !page) return
    const rawHash = location.hash.replace(/^#/, "")
    if (!rawHash) return

    let decoded = rawHash
    try {
      decoded = decodeURIComponent(rawHash)
    } catch {
      decoded = rawHash
    }

    let clearTimer: number | null = null
    const raf = window.requestAnimationFrame(() => {
      const target = document.getElementById(decoded)
      if (!target) return
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })
      setPulsedId(decoded)
      clearTimer = window.setTimeout(() => {
        setPulsedId((current) => (current === decoded ? null : current))
      }, 1250)
    })

    return () => {
      window.cancelAnimationFrame(raf)
      if (clearTimer !== null) window.clearTimeout(clearTimer)
    }
  }, [location.hash, location.pathname, page])

  // Tight cursor-origin border spotlight glow across service cards
  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof window === "undefined") return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    if (!fine) return

    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-pillar-spot]"))
    if (cards.length === 0) return

    let raf = 0
    let lastX = -9999
    let lastY = -9999
    let rects: DOMRect[] | null = null

    const invalidateRects = () => {
      rects = null
    }

    const update = () => {
      raf = 0
      if (!rects) rects = cards.map((card) => card.getBoundingClientRect())
      const radius = 150
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i]
        const rect = rects[i]
        const dx = Math.max(rect.left - lastX, 0, lastX - rect.right)
        const dy = Math.max(rect.top - lastY, 0, lastY - rect.bottom)
        const dist = Math.hypot(dx, dy)
        if (dist <= radius) {
          const proximity = 1 - dist / radius
          card.style.setProperty("--spot-x", `${(lastX - rect.left).toFixed(1)}px`)
          card.style.setProperty("--spot-y", `${(lastY - rect.top).toFixed(1)}px`)
          card.style.setProperty("--spot-o", proximity.toFixed(3))
        } else {
          card.style.setProperty("--spot-o", "0")
        }
      }
    }

    const onMove = (event: PointerEvent) => {
      lastX = event.clientX
      lastY = event.clientY
      if (!raf) raf = window.requestAnimationFrame(update)
    }

    const clear = () => {
      if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
      lastX = -9999
      lastY = -9999
      rects = null
      for (const card of cards) {
        card.style.setProperty("--spot-o", "0")
      }
    }

    root.addEventListener("pointermove", onMove, { passive: true })
    root.addEventListener("pointerleave", clear)
    window.addEventListener("scroll", invalidateRects, { passive: true })
    window.addEventListener("resize", invalidateRects, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", clear)
      window.removeEventListener("scroll", invalidateRects)
      window.removeEventListener("resize", invalidateRects)
    }
  }, [page?.id])

  if (!page) return null
  const pillar = executivePillars.find((item) => item.slug === page.slug)
  const pillarDomains = domains.filter((domain) => domain.pillarSlug === page.slug)
  if (!pillar) return null

  const totalServices = pillarDomains.reduce((sum, dom) => sum + dom.services.length, 0)
  const word = page.label.endsWith(".") ? page.label.slice(0, -1) : page.label
  let order = 4

  const jumpToDomain = (domainId: string) => {
    const el = document.getElementById(domainId)
    if (!el) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })
    window.history.replaceState(null, "", `#${domainId}`)
    setPulsedId(domainId)
    window.setTimeout(() => {
      setPulsedId((current) => (current === domainId ? null : current))
    }, 1250)
  }

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: pillar.title, item: `${SITE_URL}${page.path}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "OfferCatalog",
      name: `${pillar.title} — Pinakalp`,
      description: pillar.executiveSummary,
      url: `${SITE_URL}${page.path}`,
      itemListElement: pillarDomains.map((domain) => ({
        "@type": "OfferCatalog",
        name: domain.name,
        description: domain.plainSummary,
        itemListElement: domain.services.map((svc) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: svc.name,
            description: svc.detail,
          },
        })),
      })),
    },
  ]

  return (
    <>
      <SeoHead
        title={`${pillar.title} — Pinakalp`}
        description={pillar.executiveSummary}
        path={page.path}
        schemas={schemas}
      />
      <main
        ref={rootRef}
        className={`pillar-page${assembling ? " is-assembling" : ""}`}
        data-pillar={page.id}
        data-assembling={assembling ? "true" : undefined}
        style={{ ["--pillar-accent" as string]: page.accent, ["--pillar-glow" as string]: page.glow }}
        aria-labelledby="pillar-page-title"
      >
        <div className="pillar-hero-block">
          <h1 id="pillar-page-title" className="pillar-page-title" data-trace="title" data-trace-order="0">
            <span>{word}</span>
            <span className="pillar-page-dot" data-pillar-dot={page.id}>.</span>
          </h1>
          <p className="pillar-page-kicker" data-trace="divider" data-trace-order="1">
            {page.number} · {pillarDomains.length} DOMAINS · {totalServices} SERVICES
          </p>
          <div className="pillar-page-rule" data-trace="divider" data-trace-order="2" />
          <p className="pillar-page-summary" data-trace="divider" data-trace-order="3">
            {pillar.executiveSummary}
          </p>

          <nav className="pillar-jump-nav" aria-label={`${pillar.title} domains`}>
            <ul className="pillar-page-tags">
              {pillarDomains.map((domain) => {
                const traceOrder = order++
                return (
                  <li key={domain.id}>
                    <a
                      href={`#${domain.id}`}
                      className="pillar-glass-pill pillar-jump-pill"
                      data-trace="pill"
                      data-trace-order={traceOrder}
                      onClick={(event) => {
                        event.preventDefault()
                        jumpToDomain(domain.id)
                      }}
                    >
                      <span>{domain.shortTitle}</span>
                      <span className="pillar-jump-count mono-tag">{domain.services.length}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </nav>
        </div>

        <div className="pillar-sections-stack">
          {pillarDomains.map((domain, domainIndex) => {
            const isFirstDomain = domainIndex === 0
            const domainTraceOrder = isFirstDomain ? order++ : undefined
            const domainPulsed = pulsedId === domain.id

            return (
              <section
                key={domain.id}
                id={domain.id}
                className={`pillar-domain-section${domainPulsed ? " is-anchor-pulse" : ""}`}
                aria-labelledby={`heading-${domain.id}`}
              >
                <div
                  className="pillar-domain-head"
                  data-trace={isFirstDomain ? "divider" : undefined}
                  data-trace-order={domainTraceOrder}
                >
                  <div className="pillar-domain-head-main">
                    <span className="pillar-domain-index mono-tag">
                      {String(domainIndex + 1).padStart(2, "0")} / {String(pillarDomains.length).padStart(2, "0")}
                    </span>
                    <h2 id={`heading-${domain.id}`} className="pillar-domain-title">
                      {domain.name}
                    </h2>
                    <p className="pillar-domain-summary">{domain.plainSummary}</p>
                  </div>
                  <span className="pillar-domain-count mono-tag">
                    {domain.services.length} services
                  </span>
                </div>

                <ul className="pillar-services-grid">
                  {domain.services.map((service, svcIndex) => {
                    const slug = serviceSlug(service.name)
                    const shouldTrace = isFirstDomain && svcIndex < MAX_FIRST_ROW_TRACED
                    const svcTraceOrder = shouldTrace ? order++ : undefined
                    const isPulsed = pulsedId === slug

                    return (
                      <li
                        key={service.name}
                        id={slug}
                        className={`pillar-service-item${isPulsed ? " is-anchor-pulse" : ""}`}
                        data-pillar-spot=""
                        data-trace={shouldTrace ? "card" : undefined}
                        data-trace-order={svcTraceOrder}
                      >
                        <div className="pillar-service-body">
                          <h3 className="pillar-service-title">{service.name}</h3>
                          <p className="pillar-service-detail">{service.detail}</p>
                        </div>
                        <Link
                          className="pillar-service-scope"
                          to={`/request?service=${encodeURIComponent(service.name)}`}
                        >
                          <span>Scope</span>
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>

        <div className="pillar-page-links">
          <Link className="twin-pill" to="/request">
            <span className="twin-pill-label">Start a project brief</span>
            <span className="twin-pill-circle" aria-hidden="true">
              <ArrowUpRight size={15} />
            </span>
          </Link>
          <Link className="pillar-secondary-pill" to="/services">
            View all-in-one directory
          </Link>
        </div>
      </main>
    </>
  )
}
