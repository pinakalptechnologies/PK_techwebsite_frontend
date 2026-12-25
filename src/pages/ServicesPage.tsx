import { useEffect, useState } from "react"
import { ArrowUpRight, Search } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import { SeoHead } from "@/components/site/SeoHead"
import { ServicesDial } from "@/components/site/ServicesDial"
import {
  PASS_THROUGH_NOTICE,
  SITE_URL,
  domains,
  executivePillars,
  pillarPathForSlug,
  servicesFaqs,
  type ExecutivePillar,
  type ViewMode,
} from "@/content/site"

const steps = [
  ["01", "Architecture Blueprint"],
  ["02", "Core Systems Build"],
  ["03", "Hardening & Security"],
  ["04", "Deployment & SLA"],
]

const PILLAR_ROW_GROUPS: ReadonlyArray<{
  slug: ExecutivePillar["slug"]
  label: string
  badge: string
}> = [
    { slug: "enterprise-core", label: "01 SOFTWARE", badge: "P01" },
    { slug: "applied-ai-vision", label: "02 AI", badge: "P02" },
    { slug: "data-scrapers-automation", label: "03 DATA", badge: "P03" },
    { slug: "security-cloud-web3", label: "04 SECURITY", badge: "P04" },
  ]

function trackSpecular(event: React.PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`)
  event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`)
}

export function ServicesPage() {
  const navigate = useNavigate()

  const [viewMode, setViewMode] = useState<ViewMode>("executive")
  const [hoveredPillar, setHoveredPillar] = useState<ExecutivePillar["slug"] | null>(null)
  const [hoveredDomainId, setHoveredDomainId] = useState<string | null>(null)

  const hoveredDomainPillar = domains.find((d) => d.id === hoveredDomainId)?.pillarSlug ?? null
  const activeHoverPillar = hoveredPillar ?? hoveredDomainPillar

  // Staggered lift cascade for lower tiles & footer
  useEffect(() => {
    if (typeof window === "undefined") return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) return

    let raf = 0
    const lowerTiles = Array.from(document.querySelectorAll<HTMLElement>("[data-cascade-tile]"))
    let scrollHeight = document.documentElement.scrollHeight
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

    const update = () => {
      raf = 0
      const viewH = window.innerHeight || 900
      const atBottom = window.scrollY + viewH >= scrollHeight - 48
      for (const el of lowerTiles) {
        if (atBottom) {
          el.style.setProperty("--cascade", "1")
          continue
        }
        const stagger = Number(el.dataset.cascadeStagger || "0")
        const rect = el.getBoundingClientRect()
        const enterY = viewH * (1.0 - stagger * 0.02)
        const settledY = viewH * (0.78 - stagger * 0.02)
        const p = clamp01((enterY - rect.top) / Math.max(1, enterY - settledY))
        el.style.setProperty("--cascade", p.toFixed(3))
      }
    }

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    const onResize = () => {
      scrollHeight = document.documentElement.scrollHeight
      kick()
    }

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null
    ro?.observe(document.documentElement)

    update()
    window.addEventListener("scroll", kick, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro?.disconnect()
      window.removeEventListener("scroll", kick)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  function navigateToDomain(domainId: string) {
    const dom = domains.find((item) => item.id === domainId)
    if (!dom) return
    navigate(`${pillarPathForSlug(dom.pillarSlug)}#${dom.id}`)
  }

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Services", item: `${SITE_URL}/services` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: "Pinakalp Custom Engineering Catalog",
      provider: { "@type": "Organization", name: "Pinakalp", url: SITE_URL },
      serviceType: domains.map((domain) => domain.name),
      areaServed: ["IN", "Worldwide"],
      description:
        "13 engineering domains and 115 custom web, AI, scraper, security, surveillance, cloud, and Web3 deliverables with direct pass-through infrastructure billing.",
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "13 Engineering Domains",
        itemListElement: domains.map((domain) => ({
          "@type": "OfferCatalog",
          name: domain.name,
          description: domain.definition,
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
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: servicesFaqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ]

  let seqCounter = 0

  return (
    <>
      <SeoHead
        title="Services & Capabilities — 4 Pillars, 13 Domains | Pinakalp"
        description="Explore Software, AI, Data, and Security across 13 domains and 115 custom web, AI, scraper, cloud, and Web3 services with custom scoping and direct pass-through billing."
        path="/services"
        schemas={schemas}
      />
      <main className="landing-main services-flow-main">
        {/* Act 1: 4 Equal Pillar Summary Cards + 4 Pillar-Grouped Horizontal Rows (01-13) */}
        <section
          id="services"
          className="pillars-matrix-stage"
          aria-label="Engineering pillars"
        >
          <div className="section-bar deck-heading-bar">
            <div>
              <p className="section-kicker mono-tag">
                13 domains · 115 browser &amp; cloud services
              </p>
              <h1>Four engineering pillars</h1>
            </div>
            <div className="deck-head-actions">
              <button
                type="button"
                className="search-trigger"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("pinakalp:open-search"))
                  }
                }}
              >
                <Search size={14} aria-hidden="true" />
                <span>Search 115 services</span>
              </button>
              <div className="view-toggle" role="group" aria-label="Perspective toggle">
                <button
                  type="button"
                  className={viewMode === "executive" ? "is-on" : ""}
                  aria-pressed={viewMode === "executive"}
                  onClick={() => setViewMode("executive")}
                >
                  Executive
                </button>
                <button
                  type="button"
                  className={viewMode === "technical" ? "is-on" : ""}
                  aria-pressed={viewMode === "technical"}
                  onClick={() => setViewMode("technical")}
                >
                  Technical
                </button>
              </div>
            </div>
          </div>

          <div className="matrix-shell" aria-label="4 pillars and 13 grouped engineering sectors">
            <div className="matrix-pillars-band" role="list" aria-label="4 engineering pillars overview">
              {executivePillars.map((pillar) => {
                const line = viewMode === "executive" ? pillar.executiveSummary : pillar.technicalSummary
                const isHighlighted = activeHoverPillar === pillar.slug
                const isDimmed = Boolean(activeHoverPillar && activeHoverPillar !== pillar.slug)
                const cls = [
                  "matrix-pillar-head",
                  isHighlighted ? "is-highlighted" : "",
                  isDimmed ? "is-dimmed" : "",
                ]
                  .filter(Boolean)
                  .join(" ")

                return (
                  <div
                    key={pillar.slug}
                    role="listitem"
                    className={cls}
                    onMouseEnter={() => setHoveredPillar(pillar.slug)}
                    onMouseLeave={() => setHoveredPillar(null)}
                  >
                    <div className="matrix-p-top">
                      <span className="mono-tag matrix-p-num">{pillar.number}</span>
                      <span className="mono-tag matrix-p-counts">
                        {pillar.domainCount} SECTORS · {pillar.serviceCount} SERVICES
                      </span>
                    </div>
                    <h3>{pillar.title}</h3>
                    <p>{line}</p>
                  </div>
                )
              })}
            </div>

            <div className="matrix-sectors-band matrix-grouped-rows" aria-label="All 13 engineering sectors grouped by pillar">
              {PILLAR_ROW_GROUPS.map((group) => {
                const groupDomains = domains.filter((d) => d.pillarSlug === group.slug)
                const rowHighlighted = activeHoverPillar === group.slug
                const rowDimmed = Boolean(activeHoverPillar && activeHoverPillar !== group.slug)
                const rowCls = [
                  "matrix-group-row",
                  rowHighlighted ? "is-row-highlighted" : "",
                  rowDimmed ? "is-row-dimmed" : "",
                ]
                  .filter(Boolean)
                  .join(" ")

                return (
                  <div key={group.slug} className={rowCls}>
                    <div className="matrix-row-label mono-tag">{group.label}</div>
                    <div
                      className="matrix-row-items"
                      style={{ gridTemplateColumns: `repeat(${groupDomains.length}, minmax(0, 1fr))` }}
                    >
                      {groupDomains.map((dom) => {
                        seqCounter += 1
                        const seqNum = String(seqCounter).padStart(2, "0")
                        const isMatch = activeHoverPillar === dom.pillarSlug
                        const isFocused = hoveredDomainId === dom.id
                        const isItemDimmed = hoveredDomainId
                          ? hoveredDomainId !== dom.id
                          : Boolean(activeHoverPillar && dom.pillarSlug !== activeHoverPillar)
                        const itemCls = [
                          "matrix-sector-item",
                          isMatch || isFocused ? "is-highlighted" : "",
                          isItemDimmed ? "is-dimmed" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")

                        return (
                          <button
                            key={dom.id}
                            type="button"
                            className={itemCls}
                            onMouseEnter={() => setHoveredDomainId(dom.id)}
                            onMouseLeave={() => setHoveredDomainId(null)}
                            onClick={() => navigateToDomain(dom.id)}
                          >
                            <span className="matrix-sector-meta-row">
                              <span className="mono-tag matrix-sec-idx">{seqNum}</span>
                              <span className="mono-tag matrix-sec-pbadge">{group.badge}</span>
                              <span className="mono-tag matrix-sec-mods">{dom.services.length}</span>
                            </span>
                            <span className="matrix-sec-title">{dom.shortTitle}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Act 2: Zero-Shift Pinned ServicesDial */}
        <ServicesDial viewMode={viewMode} />

        {/* Act 3: Lower sections (Commercial transparency, 4-step Protocol, Scoping CTA) */}
        <div id="act-lower" className="act3-lower">
          <section className="band act3-band transparency-band" aria-label="Engagement and pass-through billing">
            <div
              className="transparency-box obsidian-surface specular-card"
              data-cascade-tile=""
              data-cascade-stagger="0"
              onPointerMove={trackSpecular}
            >
              <div className="transparency-top">
                <div>
                  <p className="mono-tag">Commercial transparency</p>
                  <h2>Scoped to your system. Zero infra markup.</h2>
                </div>
                <p>
                  Every build is quoted from your custom engineering requirements, integration surface, and security
                  posture—never rigid SaaS packages or pre-baked tiers.
                </p>
              </div>
              <div className="transparency-grid">
                <article className="transparency-cell">
                  <span className="mono-tag">01 / PASS-THROUGH</span>
                  <strong>Direct client-owned billing</strong>
                  <p>{PASS_THROUGH_NOTICE}</p>
                </article>
                <article className="transparency-cell">
                  <span className="mono-tag">02 / CUSTOM SCOPING</span>
                  <strong>Architecture-first custom proposals</strong>
                  <p>
                    We audit workflows, schemas, data volume, and deployment targets first, then issue a milestone or
                    phased engineering quote aligned cleanly to deliverables.
                  </p>
                </article>
                <article className="transparency-cell">
                  <span className="mono-tag">03 / DELIVERY SURFACE</span>
                  <strong>Web, cloud, API &amp; extensions</strong>
                  <p>
                    Every deliverable runs in browsers, cloud servers, APIs, or browser extensions—never native Android,
                    iOS, or Windows desktop binaries.
                  </p>
                </article>
              </div>
            </div>
          </section>

          <section className="band act3-band" aria-label="Execution protocol">
            <ol className="protocol">
              {steps.map(([number, title], idx) => (
                <li key={number} data-cascade-tile="" data-cascade-stagger={String(idx + 1)}>
                  <span className="mono-tag">{number}</span>
                  <strong>{title}</strong>
                </li>
              ))}
            </ol>
          </section>

          <section className="band act3-band" aria-label="Project scoping call to action">
            <div className="scoping-cta" data-cascade-tile="" data-cascade-stagger="1">
              <div>
                <p className="section-kicker mono-tag">Open-ended scoping · Custom quotes</p>
                <h2>Have an architecture or bottleneck in mind?</h2>
                <p>
                  Send an open-ended project brief—no rigid service dropdowns or forced packages—or inspect engineering
                  case studies in production.
                </p>
              </div>
              <div className="domain-card-actions">
                <Link className="service-request" to="/work">
                  View case studies
                </Link>
                <Link className="twin-pill" to="/request">
                  <span className="twin-pill-label">Book Architecture Call</span>
                  <span className="twin-pill-circle" aria-hidden="true">
                    <ArrowUpRight size={15} />
                  </span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  )
}
