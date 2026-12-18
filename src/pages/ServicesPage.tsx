import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, X } from "lucide-react"
import { Link, useLocation, useSearchParams } from "react-router-dom"

import { SeoHead } from "@/components/site/SeoHead"
import { ServicesDial } from "@/components/site/ServicesDial"
import {
  PASS_THROUGH_NOTICE,
  SITE_URL,
  domains,
  executivePillars,
  servicesFaqs,
  type Domain,
  type ExecutivePillar,
  type ViewMode,
} from "@/content/site"

const steps = [
  ["01", "Architecture Blueprint"],
  ["02", "Core Systems Build"],
  ["03", "Hardening & Security"],
  ["04", "Deployment & SLA"],
]

const PILLAR_ARCHITECTURE: Record<
  string,
  {
    surface: string
    sla: string
    modules: ReadonlyArray<{ layer: string; title: string; spec: string }>
  }
> = {
  "enterprise-core": {
    surface: "Multi-tenant Web Portals · PostgreSQL · ERP APIs",
    sla: "Row-locked ACID ledgers",
    modules: [
      { layer: "01 / CORE", title: "ERP, CRM & WMS Engines", spec: "Orders, bins, bills, approvals" },
      { layer: "02 / LEDGER", title: "GST / Payment Reconciliation", spec: "Audit trails & automated settlement" },
      { layer: "03 / ACCESS", title: "Fine-Grained RBAC Matrix", spec: "Branch isolation & session control" },
      { layer: "04 / PORTAL", title: "Vendor & Client Workspaces", spec: "Live dispatch, quotes & B2B checkout" },
    ],
  },
  "applied-ai-vision": {
    surface: "Private RAG · MCP Tooling · RTSP/WebRTC CV",
    sla: "Sub-200ms vector + stream inference",
    modules: [
      { layer: "01 / RETRIEVAL", title: "Hybrid Vector + BM25 RAG", spec: "Permission-scoped citations on internal docs" },
      { layer: "02 / AGENTS", title: "MCP & Voice Orchestrators", spec: "Safe read/write connectors to ERP/CRM" },
      { layer: "03 / VISION", title: "Cloud VMS, PPE & ANPR", spec: "Browser stream overlays & gate triggers" },
      { layer: "04 / GUARD", title: "Deterministic Evals & Gates", spec: "Human approval checkpoints & drift logs" },
    ],
  },
  "data-scrapers-automation": {
    surface: "Headless Fleets · S3/ClickHouse · REST/gRPC",
    sla: "Idempotent CDC replay",
    modules: [
      { layer: "01 / EXTRACT", title: "Browser & DOM Extraction Grid", spec: "Anti-bot sessions & residential proxies" },
      { layer: "02 / PIPELINE", title: "CDC & Streaming ETL/ELT", spec: "Schema validation & deduped lakehouse writes" },
      { layer: "03 / SYNC", title: "Bidirectional Webhook Bus", spec: "Dead-letter queues & idempotency keys" },
      { layer: "04 / BI", title: "Executive Telemetry Views", spec: "Live catalog, supply & SLA scorecards" },
    ],
  },
  "security-cloud-web3": {
    surface: "WAF · Zero-Trust IAM · Kubernetes · SSR/Web3",
    sla: "99.99% multi-zone edge posture",
    modules: [
      { layer: "01 / PERIMETER", title: "WAF, DDoS & Bot Scrubbing", spec: "Edge rate-limits & anomaly signatures" },
      { layer: "02 / AI DEFENSE", title: "Prompt Firewall & Red-Teaming", spec: "Blocks jailbreaks & PII exfiltration" },
      { layer: "03 / INFRA", title: "Terraform IaC & K8s Mesh", spec: "WireGuard/Tailscale + zero-downtime CI/CD" },
      { layer: "04 / GROWTH", title: "SSR/GEO & Audit Ledgers", spec: "Static speed & verifiable on-chain proofs" },
    ],
  },
}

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

type DeckPhase = "deck" | "exiting" | "matrix"

function resolveInitialWindowDomain(hash: string, pillarParam: string | null): string | null {
  const cleanHash = hash.replace("#", "")
  if (cleanHash) {
    const byDomain = domains.find((d) => d.id === cleanHash)
    if (byDomain) return byDomain.id
    const byPillar = domains.find((d) => d.pillarSlug === cleanHash)
    if (byPillar) return byPillar.id
  }
  if (pillarParam) {
    const byPillar = domains.find((d) => d.pillarSlug === pillarParam)
    if (byPillar) return byPillar.id
  }
  return null
}

export function ServicesPage() {
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const queryParam = searchParams.get("q") ?? ""
  const pillarParam = searchParams.get("pillar")

  const [viewMode, setViewMode] = useState<ViewMode>("executive")
  const [deckPhase, setDeckPhase] = useState<DeckPhase>("deck")
  const [hoveredPillar, setHoveredPillar] = useState<ExecutivePillar["slug"] | null>(null)
  const [hoveredDomainId, setHoveredDomainId] = useState<string | null>(null)
  const [windowDomainId, setWindowDomainId] = useState<string | null>(() =>
    resolveInitialWindowDomain(location.hash, pillarParam),
  )

  const deckStageRef = useRef<HTMLElement>(null)
  const deckCardsRef = useRef<HTMLDivElement>(null)
  const phaseRef = useRef<DeckPhase>("deck")
  const phaseTimerRef = useRef<number | null>(null)
  const lockUntilRef = useRef(0)

  const hoveredDomainPillar = domains.find((d) => d.id === hoveredDomainId)?.pillarSlug ?? null
  const activeHoverPillar = hoveredPillar ?? hoveredDomainPillar

  // Sync deep links (#domain-id or ?pillar= or ?q=) from NavPill Mega-Menus & Cmd+K Search
  useEffect(() => {
    const nextId = resolveInitialWindowDomain(location.hash, pillarParam)
    if (nextId) {
      setWindowDomainId(nextId)
    } else if (queryParam.trim()) {
      const q = queryParam.trim().toLowerCase()
      const matched = domains.find(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.services.some((s) => s.name.toLowerCase().includes(q)),
      )
      if (matched) setWindowDomainId(matched.id)
    }
  }, [location.hash, pillarParam, queryParam])

  useEffect(() => {
    if (!windowDomainId || typeof window === "undefined") return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDomainWindow()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [windowDomainId])

  // Pinned 4-Pillar Deck -> Calm Two-Beat Transition (220ms fade-out + 830ms matrix) -> 4-Row Matrix
  useEffect(() => {
    if (typeof window === "undefined") return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) {
      setDeckPhase("matrix")
      phaseRef.current = "matrix"
      return
    }

    let raf = 0
    let lastNow = performance.now()
    const curRise = [0, 0, 0]
    const tgtRise = [0, 0, 0]

    const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

    const clearPhaseTimer = () => {
      if (phaseTimerRef.current !== null) {
        window.clearTimeout(phaseTimerRef.current)
        phaseTimerRef.current = null
      }
    }

    const update = () => {
      raf = 0
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000))
      lastNow = now
      const alpha = 1 - Math.exp(-12 * dt)
      const viewH = window.innerHeight || 900
      let needsMoreFrames = false

      const stage = deckStageRef.current
      const cardsWrap = deckCardsRef.current
      if (stage && cardsWrap) {
        const sRect = stage.getBoundingClientRect()
        const runway = Math.max(1, sRect.height - viewH)
        const s = clamp01(-sRect.top / runway)

        // Slide-up is 1.5x longer. The wait before the next slide starts stays 96px.
        const dwell = 96 / 688
        const slide = 48 / 688
        const raws = [1, 2, 3].map((n) => clamp01((s - (n * dwell + (n - 1) * slide)) / slide))

        for (let i = 0; i < 3; i++) {
          tgtRise[i] = raws[i]
          const diff = tgtRise[i] - curRise[i]
          if (Math.abs(diff) < 0.002) {
            curRise[i] = tgtRise[i]
          } else {
            curRise[i] += diff * alpha
            needsMoreFrames = true
          }
        }

        const [rise2, rise3, rise4] = curRise
        const cards = Array.from(cardsWrap.querySelectorAll<HTMLElement>(".deck-card"))

        const specs = [
          {
            rise: 1,
            y: 0,
            scale: 1 - rise2 * 0.055 - rise3 * 0.035 - rise4 * 0.025,
            blur: rise2 * 4.5 + rise3 * 2.0 + rise4 * 1.0,
            op: 1 - rise2 * 0.38 - rise3 * 0.34,
          },
          {
            rise: rise2,
            y: (1 - rise2) * 108,
            scale: 1 - rise3 * 0.055 - rise4 * 0.035,
            blur: rise3 * 4.5 + rise4 * 2.0,
            op: rise2 < 0.01 ? 1 : 1 - rise3 * 0.38 - rise4 * 0.34,
          },
          {
            rise: rise3,
            y: (1 - rise3) * 108,
            scale: 1 - rise4 * 0.055,
            blur: rise4 * 4.5,
            op: 1 - rise4 * 0.38,
          },
          {
            rise: rise4,
            y: (1 - rise4) * 108,
            scale: 1,
            blur: 0,
            op: 1,
          },
        ]

        cards.forEach((card, idx) => {
          const sp = specs[idx]
          if (!sp) return
          const hidden = idx > 0 && sp.rise <= 0.002
          card.style.setProperty("--card-y", `${sp.y.toFixed(2)}%`)
          card.style.setProperty("--card-scale", sp.scale.toFixed(4))
          card.style.setProperty("--card-blur", `${sp.blur.toFixed(2)}px`)
          card.style.setProperty("--card-opacity", Math.max(0.22, sp.op).toFixed(3))
          card.style.setProperty("--card-vis", hidden ? "hidden" : "visible")
          card.style.pointerEvents = hidden ? "none" : "auto"
        })

        // Two-beat reversible transition (~220ms fade -> ~830ms matrix), only AFTER Pillar 04 finishes rising & dwells
        if (phaseRef.current === "deck" && s >= 0.814 && (rise4 >= 0.995 || s >= 0.96)) {
          phaseRef.current = "exiting"
          setDeckPhase("exiting")
          if (s < 0.96) {
            lockUntilRef.current = performance.now() + 1050
          }
          clearPhaseTimer()
          phaseTimerRef.current = window.setTimeout(() => {
            phaseTimerRef.current = null
            if (phaseRef.current === "exiting") {
              phaseRef.current = "matrix"
              setDeckPhase("matrix")
            }
          }, 220)
        } else if (phaseRef.current !== "deck" && s < 0.72) {
          clearPhaseTimer()
          lockUntilRef.current = 0
          phaseRef.current = "deck"
          setDeckPhase("deck")
        }
      }

      // Act 3: Staggered lift cascade for lower tiles & footer
      const atBottom = window.scrollY + viewH >= document.documentElement.scrollHeight - 48
      const lowerTiles = Array.from(document.querySelectorAll<HTMLElement>("[data-cascade-tile]"))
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

      if (needsMoreFrames) {
        raf = requestAnimationFrame(update)
      }
    }

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    const onWheelGuard = (event: WheelEvent) => {
      if (performance.now() < lockUntilRef.current) {
        event.preventDefault()
      }
    }

    update()
    window.addEventListener("scroll", kick, { passive: true })
    window.addEventListener("resize", kick, { passive: true })
    window.addEventListener("wheel", onWheelGuard, { passive: false })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      clearPhaseTimer()
      window.removeEventListener("scroll", kick)
      window.removeEventListener("resize", kick)
      window.removeEventListener("wheel", onWheelGuard)
    }
  }, [])

  function openDomainWindow(domainId: string) {
    setWindowDomainId(domainId)
  }

  function closeDomainWindow() {
    setWindowDomainId(null)
    if (queryParam) {
      setSearchParams({}, { replace: true })
    }
  }

  const activeWindowIndex = windowDomainId ? domains.findIndex((d) => d.id === windowDomainId) : -1
  const activeWindowDomain: Domain | null = activeWindowIndex >= 0 ? domains[activeWindowIndex] : null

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
        {/* Act 1 & 2a: Pinned 4-Pillar Deck -> Calm Two-Beat Matrix (4 Equal Headers + 4 Grouped Rows) */}
        <section
          ref={deckStageRef}
          id="services"
          className={`pillars-deck-stage is-${deckPhase}`}
          aria-label="Engineering pillars"
        >
          <div className="pillars-deck-sticky">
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

            <div className="deck-viewport">
              <div className="deck-cards" ref={deckCardsRef} aria-hidden={deckPhase === "matrix"}>
                {executivePillars.map((pillar, index) => {
                  const summary = viewMode === "executive" ? pillar.executiveSummary : pillar.technicalSummary
                  const pillarDomains = domains.filter((d) => d.pillarSlug === pillar.slug)
                  const arch = PILLAR_ARCHITECTURE[pillar.slug]

                  return (
                    <article
                      key={pillar.slug}
                      className="deck-card"
                      style={{ zIndex: index + 1 }}
                    >
                      <div className="pillar-card-top">
                        <div className="pillar-card-top-left">
                          <span className="pillar-floor-pill mono-tag">
                            PILLAR {pillar.number} · {pillar.domainCount} SECTORS · {pillar.serviceCount} SERVICES
                          </span>
                        </div>
                        <div className="pillar-ticks" aria-label={`Pillar ${pillar.number} of 04`}>
                          <span className="mono-tag pillar-tick-num">{pillar.number}</span>
                          <span className="pillar-tick-bars" aria-hidden="true">
                            {[0, 1, 2, 3].map((tickIdx) => (
                              <i key={tickIdx} className={tickIdx === index ? "is-active" : ""} />
                            ))}
                          </span>
                        </div>
                      </div>

                      <div className="pillar-card-grid">
                        <div className="pillar-card-left">
                          <div className="pillar-card-intro">
                            <h2 className="pillar-card-title">
                              <span className="pillar-title-arrow" aria-hidden="true">
                                <ArrowRight size={28} strokeWidth={1.75} />
                              </span>
                              <span>{pillar.title}</span>
                            </h2>
                            <p className="pillar-card-summary">{summary}</p>
                          </div>

                          <ul
                            className={`pillar-domain-links pillar-domains-count-${pillarDomains.length}`}
                          >
                            {pillarDomains.map((dom) => (
                              <li key={dom.id}>
                                <button
                                  type="button"
                                  className="pillar-domain-card-btn"
                                  onClick={() => openDomainWindow(dom.id)}
                                >
                                  <span className="pillar-dom-name">{dom.name}</span>
                                  <span className="pillar-dom-meta mono-tag">
                                    {dom.services.length} services · inspect →
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>

                          <div className="pillar-card-actions">
                            <button
                              type="button"
                              className="explore pillar-explore pillar-explore-btn"
                              onClick={() => {
                                if (pillarDomains[0]) openDomainWindow(pillarDomains[0].id)
                              }}
                            >
                              Explore capabilities
                              <span className="explore-icon" aria-hidden="true">
                                <ArrowUpRight />
                              </span>
                            </button>
                            <Link
                              className="service-request pillar-scope-btn"
                              to={`/request?service=${encodeURIComponent(pillar.title)}`}
                            >
                              Scope this pillar
                            </Link>
                          </div>
                        </div>

                        <div
                          className="pillar-preview obsidian-surface specular-card"
                          onPointerMove={trackSpecular}
                        >
                          <div className="pillar-preview-head">
                            <span className="mono-tag">SYSTEM ARCHITECTURE · {pillar.number}</span>
                            <span className="mono-tag pillar-preview-sla">{arch.sla}</span>
                          </div>
                          <div className="pillar-preview-modules">
                            {arch.modules.map((mod) => (
                              <div key={mod.layer} className="pillar-module-row">
                                <span className="mono-tag pillar-module-layer">{mod.layer}</span>
                                <div>
                                  <strong>{mod.title}</strong>
                                  <p>{mod.spec}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="pillar-preview-foot mono-tag">
                            <span>{arch.surface}</span>
                            <span>
                              {pillar.domainCount} domains · {pillar.serviceCount} services
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>

              {/* Balanced Two-Band View: 4 Equal Pillar Headers + 4 Pillar-Grouped Horizontal Rows (01-13) */}
              <div className="matrix-shell" aria-label="4 pillars and 13 grouped engineering sectors">
                <div className="matrix-pillars-band" role="list" aria-label="4 engineering pillars overview">
                  {executivePillars.map((pillar, colIdx) => {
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
                        style={{ transitionDelay: `${colIdx * 42}ms` }}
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
                  {PILLAR_ROW_GROUPS.map((group, groupIdx) => {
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
                      <div
                        key={group.slug}
                        className={rowCls}
                        style={{ transitionDelay: `${120 + groupIdx * 48}ms` }}
                      >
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
                                data-matrix-domain={dom.id}
                                className={itemCls}
                                onMouseEnter={() => setHoveredDomainId(dom.id)}
                                onMouseLeave={() => setHoveredDomainId(null)}
                                onClick={() => openDomainWindow(dom.id)}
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
            </div>
          </div>
        </section>

        {/* Act 2b: Direct Table-to-Circle Morph into Zero-Shift Pinned ServicesDial */}
        <ServicesDial viewMode={viewMode} onOpenDomain={openDomainWindow} />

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

      {/* Domain Capability Modal (triggered by Dial OPEN SERVICES, Matrix sectors, Pillar cards, Mega-Menus, Cmd+K) */}
      {activeWindowDomain ? (
        <div
          className="domain-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="domain-modal-title"
          onClick={closeDomainWindow}
        >
          <article className="domain-modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="domain-modal-top">
              <div>
                <p className="mono-tag domain-modal-kicker">
                  {String(activeWindowIndex + 1).padStart(2, "0")} / 13 · {activeWindowDomain.pillar} ·{" "}
                  {activeWindowDomain.services.length} services
                </p>
                <h2 id="domain-modal-title">{activeWindowDomain.name}</h2>
              </div>
              <div className="domain-modal-controls">
                <div className="view-toggle view-toggle-compact" role="group" aria-label="Modal view toggle">
                  <button
                    type="button"
                    className={viewMode === "executive" ? "is-on" : ""}
                    onClick={() => setViewMode("executive")}
                  >
                    Executive
                  </button>
                  <button
                    type="button"
                    className={viewMode === "technical" ? "is-on" : ""}
                    onClick={() => setViewMode("technical")}
                  >
                    Technical
                  </button>
                </div>
                <button
                  type="button"
                  className="domain-modal-close"
                  aria-label="Close domain capabilities window"
                  onClick={closeDomainWindow}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <p className="domain-modal-desc">
              {viewMode === "executive" ? activeWindowDomain.definition : activeWindowDomain.technicalNotes}
            </p>

            <ul className="domain-modal-services">
              {activeWindowDomain.services.map((svc) => {
                const isMatch =
                  queryParam.trim() &&
                  (svc.name.toLowerCase().includes(queryParam.trim().toLowerCase()) ||
                    svc.detail.toLowerCase().includes(queryParam.trim().toLowerCase()))
                return (
                  <li key={svc.name} className={isMatch ? "is-search-match" : ""}>
                    <strong>{svc.name}</strong>
                    <span>{svc.detail}</span>
                  </li>
                )
              })}
            </ul>

            <div className="domain-modal-prereqs">
              <span className="mono-tag">CLIENT-OWNED PREREQUISITES (PASS-THROUGH): </span>
              <span>{activeWindowDomain.prerequisites.join(" · ")}</span>
            </div>

            <div className="domain-modal-foot">
              <div className="domain-modal-pager">
                <button
                  type="button"
                  className="dial-step-btn"
                  aria-label="Previous domain"
                  onClick={() => {
                    const prev = domains[(activeWindowIndex - 1 + domains.length) % domains.length]
                    setWindowDomainId(prev.id)
                  }}
                >
                  <ArrowLeft size={14} />
                </button>
                <button
                  type="button"
                  className="dial-step-btn"
                  aria-label="Next domain"
                  onClick={() => {
                    const next = domains[(activeWindowIndex + 1) % domains.length]
                    setWindowDomainId(next.id)
                  }}
                >
                  <ArrowRight size={14} />
                </button>
              </div>

              <Link
                className="twin-pill twin-pill-compact"
                to={`/request?service=${encodeURIComponent(activeWindowDomain.name)}`}
                onClick={closeDomainWindow}
              >
                <span className="twin-pill-label">Scope this domain</span>
                <span className="twin-pill-circle" aria-hidden="true">
                  <ArrowUpRight size={15} />
                </span>
              </Link>
            </div>
          </article>
        </div>
      ) : null}
    </>
  )
}
