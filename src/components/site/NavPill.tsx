import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowUpRight, Plus, Search, X } from "lucide-react"
import { Link, useLocation } from "react-router-dom"

import { domains, executivePillars } from "@/content/site"

type MegaMenuKey = "portfolio" | "services" | "technologies"

const PORTFOLIO_LINKS: ReadonlyArray<{ label: string; to: string }> = [
  { label: "ALL PROJECTS", to: "/work" },
  { label: "STEEL MANUFACTURING ERP", to: "/work#steel-erp" },
  { label: "AUTONOMOUS OPS AGENTS", to: "/work#ai-agents" },
  { label: "PROMPT FIREWALL & AI DEFENSE", to: "/work#ai-agents" },
  { label: "MARKET INTELLIGENCE & ETL", to: "/work#market-etl" },
  { label: "AI VOICE & CHAT SYSTEMS", to: "/work" },
  { label: "CUSTOM BUSINESS PORTALS", to: "/work" },
  { label: "COMPUTER VISION SYSTEMS", to: "/work" },
  { label: "REAL ESTATE & OPERATIONS", to: "/work" },
]

const TECH_CATEGORIES: ReadonlyArray<{
  title: string
  to: string
  items: string[]
}> = [
  {
    title: "FRONTEND",
    to: "/services#web-platforms-comms",
    items: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Vite", "Three.js / WebGL"],
  },
  {
    title: "BACKEND",
    to: "/services#apis-automation",
    items: ["Python", "FastAPI", "Django", "Node.js", "REST & GraphQL APIs", "WebSockets"],
  },
  {
    title: "AI & VISION",
    to: "/services#ai-llm-agents",
    items: [
      "LLM Orchestration",
      "Private RAG",
      "MCP & Tool Agents",
      "LiveKit Voice AI",
      "PyTorch & OpenCV",
      "Guardrails & Evals",
    ],
  },
  {
    title: "DATA & SCRAPING",
    to: "/services#scrapers-extraction",
    items: [
      "PostgreSQL",
      "Redis",
      "Vector Databases",
      "Playwright & Headless Grids",
      "ETL / CDC Pipelines",
      "S3 / Garage Storage",
    ],
  },
  {
    title: "CLOUD & DEVOPS",
    to: "/services#cloud-devops-networking",
    items: [
      "Docker",
      "Kubernetes",
      "Terraform (IaC)",
      "CI/CD Pipelines",
      "Linux & Nginx",
      "AWS / GCP / Cloudflare",
    ],
  },
  {
    title: "SECURITY & WEB3",
    to: "/services#security-ai-defense",
    items: [
      "WAF & DDoS Mitigation",
      "Zero-Trust IAM & RBAC",
      "Prompt Firewalls",
      "Smart Contracts",
      "Audit Ledgers",
    ],
  },
]

const LIQUID_GLASS_MAP_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 54" preserveAspectRatio="none">
    <defs>
      <linearGradient id="topRim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgb(128,242,128)" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="rgb(128,128,128)" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="botRim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgb(128,128,128)" stop-opacity="0"/>
        <stop offset="100%" stop-color="rgb(128,14,128)" stop-opacity="0.96"/>
      </linearGradient>
      <linearGradient id="leftCap" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="rgb(242,128,128)" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="rgb(128,128,128)" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="rightCap" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="rgb(128,128,128)" stop-opacity="0"/>
        <stop offset="100%" stop-color="rgb(14,128,128)" stop-opacity="0.96"/>
      </linearGradient>
    </defs>
    <rect width="1000" height="54" fill="rgb(128,128,128)"/>
    <rect x="0" y="0" width="1000" height="13" fill="url(#topRim)"/>
    <rect x="0" y="41" width="1000" height="13" fill="url(#botRim)"/>
    <rect x="0" y="0" width="44" height="54" fill="url(#leftCap)"/>
    <rect x="956" y="0" width="44" height="54" fill="url(#rightCap)"/>
  </svg>`
)}`

const LIQUID_RIM_MASK_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 54" preserveAspectRatio="none">
    <defs>
      <linearGradient id="mTop" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.88"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="mBot" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.88"/>
      </linearGradient>
      <linearGradient id="mLeft" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="mRight" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.9"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="1000" height="10" fill="url(#mTop)"/>
    <rect x="0" y="44" width="1000" height="10" fill="url(#mBot)"/>
    <rect x="0" y="0" width="32" height="54" fill="url(#mLeft)"/>
    <rect x="968" y="0" width="32" height="54" fill="url(#mRight)"/>
  </svg>`
)}`

export function NavPill() {
  const location = useLocation()
  const containerRef = useRef<HTMLDivElement>(null)
  const [activeState, setActiveState] = useState<{ path: string; key: string } | null>(null)
  const [scrolled, setScrolled] = useState(false)

  const openKey = activeState?.path === location.pathname ? activeState.key : null
  const mobileOpen = openKey === "__mobile__"
  const megaKey: MegaMenuKey | null =
    openKey === "portfolio" || openKey === "services" || openKey === "technologies" ? openKey : null
  const onRequestPage = location.pathname === "/request"

  useEffect(() => {
    if (typeof window === "undefined") return
    let raf = 0
    const applyScroll = () => {
      const y = window.scrollY
      setScrolled(y > 0)
      if (containerRef.current) {
        const progress = Math.min(Math.max(y / 560, 0), 1)
        containerRef.current.style.setProperty("--nav-scroll", progress.toFixed(3))
      }
      raf = 0
    }
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(applyScroll)
    }
    applyScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
    }
  }, [])

  useEffect(() => {
    if (!openKey || typeof window === "undefined") return
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setActiveState(null)
    }
    function onPointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setActiveState(null)
      }
    }
    window.addEventListener("keydown", onKey)
    document.addEventListener("mousedown", onPointerDown)
    return () => {
      window.removeEventListener("keydown", onKey)
      document.removeEventListener("mousedown", onPointerDown)
    }
  }, [openKey])

  function toggleMenu(key: string) {
    setActiveState((current) =>
      current?.path === location.pathname && current.key === key
        ? null
        : { path: location.pathname, key },
    )
  }

  function closeMenus() {
    setActiveState(null)
  }

  function openSearch() {
    setActiveState(null)
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("pinakalp:open-search"))
    }
  }

  const menuItems: ReadonlyArray<{ key: MegaMenuKey; label: string }> = [
    { key: "portfolio", label: "PORTFOLIO" },
    { key: "services", label: "SERVICES" },
    { key: "technologies", label: "TECHNOLOGIES" },
  ]

  return (
    <div ref={containerRef} className={scrolled ? "nav-bar is-scrolled" : "nav-bar"}>
      <svg
        className="nav-liquid-svg"
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: "absolute", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }}
      >
        <defs>
          <filter
            id="liquid-glass-refract"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={LIQUID_GLASS_MAP_URI} result="bevelMap" preserveAspectRatio="none" />
            <feImage href={LIQUID_RIM_MASK_URI} result="rimMask" preserveAspectRatio="none" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="bevelMap"
              scale="20"
              xChannelSelector="R"
              yChannelSelector="G"
              result="refracted"
            />
            <feColorMatrix
              in="refracted"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="redChan"
            />
            <feOffset in="redChan" dx="1.35" dy="0.7" result="redShift" />
            <feColorMatrix
              in="refracted"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="greenChan"
            />
            <feColorMatrix
              in="refracted"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="blueChan"
            />
            <feOffset in="blueChan" dx="-1.35" dy="-0.7" result="blueShift" />
            <feBlend in="redShift" in2="greenChan" mode="screen" result="rgEdge" />
            <feBlend in="rgEdge" in2="blueShift" mode="screen" result="rgbEdge" />
            <feComposite in="rgbEdge" in2="rimMask" operator="in" result="rimChromatic" />
            <feMerge>
              <feMergeNode in="refracted" />
              <feMergeNode in="rimChromatic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      <div className="nav-shell">
        <Link className="nav-brand" to="/" onClick={closeMenus}>
          <span className="nav-brand-dot" aria-hidden="true" />
          <span className="nav-brand-text">
            <strong>Pinakalp</strong>
            <small className="mono-tag">TECHNOLOGIES</small>
          </span>
        </Link>

        <nav className="nav-sectors" aria-label="Primary navigation">
          {menuItems.map((item) => {
            const isOpen = megaKey === item.key
            return (
              <button
                key={item.key}
                type="button"
                className={isOpen ? "nav-sector-btn is-open" : "nav-sector-btn"}
                aria-expanded={isOpen}
                aria-controls={`nav-mega-${item.key}`}
                onClick={() => toggleMenu(item.key)}
              >
                <span>{item.label}</span>
                {isOpen ? <X size={12} aria-hidden="true" /> : <Plus size={12} aria-hidden="true" />}
              </button>
            )
          })}
          <Link className="nav-sector-link" to="/about" onClick={closeMenus}>
            ABOUT
          </Link>
        </nav>

        <div className="nav-actions">
          <button
            id="nav-search-trigger"
            type="button"
            className="nav-search-pill"
            aria-label="Search domains and services"
            onClick={openSearch}
          >
            <Search size={14} aria-hidden="true" />
            <span>Search</span>
          </button>

          <button
            type="button"
            className="nav-pill nav-mobile-trigger"
            aria-expanded={mobileOpen}
            aria-controls="site-nav"
            onClick={() => toggleMenu("__mobile__")}
          >
            {mobileOpen ? "Close" : "Menu"}
          </button>

          {onRequestPage ? (
            <Link className="nav-back-pill" to="/" onClick={closeMenus}>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Home</span>
            </Link>
          ) : (
            <Link className="twin-pill twin-pill-compact" to="/request" onClick={closeMenus}>
              <span className="twin-pill-label">Let's talk</span>
              <span className="twin-pill-circle" aria-hidden="true">
                <ArrowUpRight size={15} />
              </span>
            </Link>
          )}
        </div>
      </div>

      {/* Mega-Menu 1: SERVICES + (img 4: 4 Pillars as headings + ONLY 13 sectors below) */}
      {megaKey === "services" ? (
        <div
          id="nav-mega-services"
          className="nav-mega"
          role="region"
          aria-label="Services across 4 pillars and 13 sectors"
        >
          <div className="nav-mega-left">
            <div>
              <h3 className="nav-mega-title">SERVICES</h3>
            </div>
            <div className="nav-mega-foot">
              <p>
                We engineer custom browser software, applied AI, resilient data pipelines, and secure cloud platforms
                tailored around how your company operates.
              </p>
              <Link to="/services" onClick={closeMenus}>
                Explore all services →
              </Link>
            </div>
          </div>

          <div className="nav-mega-cols is-services-4col">
            {executivePillars.map((pillar) => {
              const pillarDomains = domains.filter((d) => d.pillarSlug === pillar.slug)
              return (
                <div key={pillar.slug} className="nav-mega-group">
                  <Link
                    to={`/services#${pillar.slug}`}
                    className="nav-mega-cat"
                    onClick={closeMenus}
                  >
                    {pillar.title.toUpperCase()}
                  </Link>
                  <ul>
                    {pillarDomains.map((dom) => (
                      <li key={dom.id}>
                        <Link to={`/services#${dom.id}`} onClick={closeMenus}>
                          <span className="nav-mega-bullet" aria-hidden="true" />
                          <span>{dom.shortTitle}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          <aside className="nav-mega-spotlight">
            <span className="mono-tag">PRECISION SYSTEMS</span>
            <h4>4 Pillars · 13 Sectors</h4>
            <p className="nav-mega-spotlight-detail">
              Browser, cloud, API, and extension engineering scoped around your exact workflows with zero infra markup.
            </p>
            <ul className="nav-mega-spotlight-tags">
              <li className="mono-tag">Software</li>
              <li className="mono-tag">AI</li>
              <li className="mono-tag">Data</li>
              <li className="mono-tag">Security</li>
            </ul>
            <Link className="nav-mega-spotlight-cta" to="/services" onClick={closeMenus}>
              <span>Open Services Directory</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      ) : null}

      {/* Mega-Menu 2: PORTFOLIO + (img 5: verified Pinakalp work & capabilities) */}
      {megaKey === "portfolio" ? (
        <div
          id="nav-mega-portfolio"
          className="nav-mega"
          role="region"
          aria-label="Pinakalp production work and case studies"
        >
          <div className="nav-mega-left">
            <div>
              <h3 className="nav-mega-title">PORTFOLIO</h3>
            </div>
            <div className="nav-mega-foot">
              <p>
                Production engineering case studies across multi-plant ERP, private AI safety, and high-throughput data
                extraction.
              </p>
              <Link to="/work" onClick={closeMenus}>
                View all work →
              </Link>
            </div>
          </div>

          <div className="nav-mega-cols is-portfolio-3col">
            {PORTFOLIO_LINKS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="nav-mega-portfolio-link"
                onClick={closeMenus}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <aside className="nav-mega-spotlight">
            <span className="mono-tag">FLAGSHIP PROOF</span>
            <h4>Multi-Plant Steel Manufacturing ERP</h4>
            <p className="nav-mega-spotlight-metric">15% raw-material margin leakage eliminated</p>
            <p className="nav-mega-spotlight-detail">
              Unified plant stock, approvals, and dispatch billing across factories inside one shared browser ledger.
            </p>
            <ul className="nav-mega-spotlight-tags">
              <li className="mono-tag">Software</li>
              <li className="mono-tag">PostgreSQL</li>
              <li className="mono-tag">RBAC</li>
            </ul>
            <Link className="nav-mega-spotlight-cta" to="/work#steel-erp" onClick={closeMenus}>
              <span>View Case Study</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      ) : null}

      {/* Mega-Menu 3: TECHNOLOGIES + (img 6: real stack categories) */}
      {megaKey === "technologies" ? (
        <div
          id="nav-mega-technologies"
          className="nav-mega"
          role="region"
          aria-label="Pinakalp engineering technology stack"
        >
          <div className="nav-mega-left">
            <div>
              <h3 className="nav-mega-title">TECHNOLOGIES</h3>
            </div>
            <div className="nav-mega-foot">
              <p>
                Delivered purely across web browsers, cloud servers, APIs, and extensions—never native mobile or
                desktop binaries.
              </p>
              <Link to="/services" onClick={closeMenus}>
                Inspect capabilities →
              </Link>
            </div>
          </div>

          <div className="nav-mega-cols is-tech-3col">
            {TECH_CATEGORIES.map((cat) => (
              <div key={cat.title} className="nav-mega-group">
                <Link to={cat.to} className="nav-mega-cat" onClick={closeMenus}>
                  {cat.title}
                </Link>
                <ul>
                  {cat.items.map((tech) => (
                    <li key={tech}>
                      <Link to={cat.to} onClick={closeMenus}>
                        <span className="nav-mega-bullet" aria-hidden="true" />
                        <span>{tech}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <aside className="nav-mega-spotlight">
            <span className="mono-tag">CUSTOM ARCHITECTURE</span>
            <h4>Scope Your Stack</h4>
            <p className="nav-mega-spotlight-detail">
              Every cloud server, GPU instance, and third-party API stays registered on your accounts at direct pass-through cost.
            </p>
            <ul className="nav-mega-spotlight-tags">
              <li className="mono-tag">Zero Infra Markup</li>
              <li className="mono-tag">Browser &amp; Cloud</li>
            </ul>
            <Link className="nav-mega-spotlight-cta" to="/request" onClick={closeMenus}>
              <span>Book Architecture Call</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      ) : null}

      {mobileOpen ? (
        <nav id="site-nav" className="nav-panel" aria-label="Mobile navigation">
          <Link to="/" onClick={closeMenus}>
            Home
          </Link>
          <Link to="/work" onClick={closeMenus}>
            Portfolio
          </Link>
          <Link to="/services" onClick={closeMenus}>
            Services (4 Pillars)
          </Link>
          <Link to="/services#cloud-devops-networking" onClick={closeMenus}>
            Technologies
          </Link>
          <Link to="/about" onClick={closeMenus}>
            About
          </Link>
          <button type="button" className="nav-search-btn" onClick={openSearch}>
            <span>Search</span>
            <Search size={14} aria-hidden="true" />
          </button>
          {onRequestPage ? null : (
            <Link className="talk" to="/request" onClick={closeMenus}>
              Start a Project
            </Link>
          )}
        </nav>
      ) : null}
    </div>
  )
}
