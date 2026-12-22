import { useEffect, useRef, type CSSProperties } from "react"
import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"

import { ClientQuotesSection } from "@/components/site/ClientQuotesSection"
import { SeoHead } from "@/components/site/SeoHead"
import { PILLAR_THEMES } from "@/content/pillarThemes"
import {
  SITE_URL,
  executivePillars,
} from "@/content/site"

const DISCIPLINE_COPY: Record<string, string> = {
  "enterprise-core":
    "Custom ERPs, CRMs, commerce portals, and internal ledgers shaped around real approvals instead of rigid SaaS seat templates.",
  "applied-ai-vision":
    "Private document search, workflow agents, OCR extraction, and browser-based vision systems wired directly into the software layer.",
  "data-scrapers-automation":
    "Resilient crawlers, structured ETL pipelines, and API middleware turning scattered external and internal feeds into clean records.",
  "security-cloud-web3":
    "Access boundaries, WAF and prompt defense, hardened cloud infrastructure, and reproducible deployments built alongside every module.",
}

const ENGAGEMENT_MODELS = [
  {
    number: "01",
    title: "Discovery & Architecture Blueprint",
    description:
      "Focused architecture pass mapping workflows, data models, user roles, integrations, and build sequence before production code begins.",
  },
  {
    number: "02",
    title: "Fixed-Scope Milestone Build",
    description:
      "Bounded delivery against an agreed acceptance list, split cleanly across kickoff, staging review, and handover.",
  },
  {
    number: "03",
    title: "Phased Modular Rollout",
    description:
      "Multi-department or multi-branch systems shipped in working operational phases so teams validate early phases in production before expanding.",
  },
  {
    number: "04",
    title: "Monthly AMC / SLA Retainer",
    description:
      "Ongoing stewardship covering patches, backups, uptime monitoring, scraper/model upkeep, and defined response windows.",
  },
] as const

const OPERATING_PRINCIPLES = [
  {
    number: "01",
    title: "Architecture before code",
    description:
      "Map real workflows, permissions, and edge cases first so production builds avoid expensive rewrites.",
  },
  {
    number: "02",
    title: "Built for daily operators",
    description:
      "Clean, readable browser interfaces engineered around the people using them every shift, not slide-deck demos.",
  },
  {
    number: "03",
    title: "No vendor lock-in",
    description:
      "Clean codebases, direct client account ownership, and documented deployments your team can maintain or scale freely.",
  },
  {
    number: "04",
    title: "Security built in from day one",
    description:
      "Access boundaries, auditability, and cloud hardening treated as core engineering rather than a post-launch patch.",
  },
] as const

export function AboutPage() {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof window === "undefined") return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    if (!fine) return

    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-about-spot]"))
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
  }, [])

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "About", item: `${SITE_URL}/about` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: "About — Pinakalp Technologies",
      url: `${SITE_URL}/about`,
      description:
        "Pinakalp Technologies is an independent engineering studio building custom web, cloud, API, AI, data, and security systems under direct client ownership.",
    },
  ]

  const disciplines = PILLAR_THEMES.map((theme) => {
    const pillar = executivePillars.find((item) => item.slug === theme.slug)
    return {
      id: theme.id,
      number: theme.number,
      to: theme.path,
      accent: theme.accent,
      title: pillar?.title ?? theme.label.replace(/\.$/, ""),
      description: DISCIPLINE_COPY[theme.slug] ?? pillar?.executiveSummary ?? "",
      tags: pillar?.tags ?? [],
    }
  })

  return (
    <>
      <SeoHead
        title="About — Pinakalp Technologies"
        description="Pinakalp Technologies is an independent engineering studio designing and building custom web, cloud, API, AI, data, and security systems shaped around how organizations actually operate."
        path="/about"
        schemas={schemas}
      />
      <main ref={rootRef} className="about-page" aria-labelledby="about-hero-title">
        {/* Section 1 — Studio Thesis */}
        <section className="about-hero" aria-labelledby="about-hero-title">
          <p className="about-eyebrow mono-tag">ABOUT · PINAKALP TECHNOLOGIES</p>
          <h1 id="about-hero-title" className="about-hero-title">
            Precise execution of imagination.
          </h1>
          <p className="about-hero-subtitle">
            Pinakalp Technologies is an independent engineering studio building custom web, cloud,
            API, AI, and browser-extension systems shaped around how your organization actually
            operates—instead of forcing teams into rigid off-the-shelf software.
          </p>
          <div className="about-boundary-pill" role="note">
            <span className="about-boundary-dot" aria-hidden="true" />
            <span>
              Web · Cloud · APIs · Browser Extensions — No native Android, iOS, or Windows desktop
              apps.
            </span>
          </div>
        </section>

        {/* Section 2 — Four Disciplines Under One Roof */}
        <section className="about-section" aria-labelledby="about-disciplines-title">
          <div className="about-section-head">
            <p className="about-eyebrow mono-tag">FOUR DISCIPLINES · ONE STUDIO</p>
            <h2 id="about-disciplines-title" className="about-section-title">
              Connected engineering instead of disconnected vendors.
            </h2>
            <p className="about-section-lede">
              Software, AI, Data, and Security sit under one roof so permissions, schemas,
              pipelines, and interfaces are designed once and shipped together.
            </p>
          </div>
          <ul className="about-disciplines-grid">
            {disciplines.map((item) => (
              <li key={item.id}>
                <Link
                  className="about-glass-card about-discipline-card"
                  to={item.to}
                  data-about-spot=""
                  style={{ ["--about-accent" as string]: item.accent } as CSSProperties}
                >
                  <div className="about-card-top">
                    <span className="about-card-num mono-tag">{item.number}</span>
                    <ArrowUpRight className="about-card-arrow" size={16} aria-hidden="true" />
                  </div>
                  <h3 className="about-card-title">{item.title}</h3>
                  <p className="about-card-copy">{item.description}</p>
                  {item.tags.length > 0 ? (
                    <ul className="about-card-tags">
                      {item.tags.slice(0, 3).map((tag) => (
                        <li key={tag} className="mono-tag">
                          {tag}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Section 3 — Engagement Models */}
        <section className="about-section" aria-labelledby="about-engagements-title">
          <div className="about-section-head">
            <p className="about-eyebrow mono-tag">ENGAGEMENT MODELS</p>
            <h2 id="about-engagements-title" className="about-section-title">
              Structured around the shape of the system.
            </h2>
            <p className="about-section-lede">
              Every engagement is scoped against your actual workflows, integrations, and operating
              constraints—never fixed templates or bloated retainers.
            </p>
          </div>
          <div className="about-engagements-grid">
            {ENGAGEMENT_MODELS.map((model) => (
              <article key={model.number} className="about-glass-card about-engagement-card" data-about-spot="">
                <span className="about-card-num mono-tag">{model.number}</span>
                <h3 className="about-card-title">{model.title}</h3>
                <p className="about-card-copy">{model.description}</p>
              </article>
            ))}
          </div>
          <div className="about-ownership-strip" role="note">
            <span className="about-ownership-label mono-tag">DIRECT OWNERSHIP</span>
            <p>
              Cloud servers, GPU compute, domains, SSL, third-party API accounts, and source
              repositories remain registered directly under client-owned accounts with zero studio
              infrastructure markup.
            </p>
          </div>
        </section>

        {/* Section 4 — Operating Principles */}
        <section className="about-section" aria-labelledby="about-principles-title">
          <div className="about-section-head">
            <p className="about-eyebrow mono-tag">OPERATING PRINCIPLES</p>
            <h2 id="about-principles-title" className="about-section-title">
              How every build is approached.
            </h2>
          </div>
          <ol className="about-principles-list">
            {OPERATING_PRINCIPLES.map((principle) => (
              <li key={principle.number} className="about-principle-row">
                <span className="about-principle-num mono-tag">{principle.number}</span>
                <h3 className="about-principle-title">{principle.title}</h3>
                <p className="about-principle-copy">{principle.description}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Section 5 — Shared 3D Client Testimonials Marquee */}
        <ClientQuotesSection id="about-quotes" />

        {/* Section 6 — Quiet Closing CTA */}
        <section className="about-cta" aria-label="Start a conversation">
          <p className="about-eyebrow mono-tag">NEXT STEP</p>
          <h2 className="about-cta-title">Ready to map out what you need built?</h2>
          <div className="about-cta-actions">
            <Link className="twin-pill" to="/request">
              <span className="twin-pill-label">Start a project brief</span>
              <span className="twin-pill-circle" aria-hidden="true">
                <ArrowUpRight size={15} />
              </span>
            </Link>
            <Link className="pillar-secondary-pill about-secondary-cta" to="/services">
              Explore services
            </Link>
          </div>
        </section>
      </main>
    </>
  )
}
