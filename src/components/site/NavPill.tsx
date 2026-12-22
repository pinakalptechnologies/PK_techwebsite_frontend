import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react"
import { ArrowLeft, ArrowUpRight, ChevronDown, Plus, Search, X } from "lucide-react"
import { Link, useLocation } from "react-router-dom"

import { triggerHomeReturn } from "@/content/pillarThemes"
import { domains, executivePillars, pillarPathForSlug } from "@/content/site"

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
    to: "/security#web-platforms-comms",
    items: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Vite", "Three.js / WebGL"],
  },
  {
    title: "BACKEND",
    to: "/data#apis-automation",
    items: ["Python", "FastAPI", "Django", "Node.js", "REST & GraphQL APIs", "WebSockets"],
  },
  {
    title: "AI & VISION",
    to: "/ai#ai-llm-agents",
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
    to: "/data#scrapers-extraction",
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
    to: "/security#cloud-devops-networking",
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
    to: "/security#security-ai-defense",
    items: [
      "WAF & DDoS Mitigation",
      "Zero-Trust IAM & RBAC",
      "Prompt Firewalls",
      "Smart Contracts",
      "Audit Ledgers",
    ],
  },
]

export function NavPill() {
  const location = useLocation()
  const containerRef = useRef<HTMLDivElement>(null)
  const [activeState, setActiveState] = useState<{ path: string; key: string } | null>(null)
  const [mobileAccordion, setMobileAccordion] = useState<MegaMenuKey | null>("services")
  const [scrolled, setScrolled] = useState(false)

  const openKey = activeState?.path === location.pathname ? activeState.key : null
  const mobileOpen = openKey === "__mobile__"
  const megaKey: MegaMenuKey | null =
    openKey === "portfolio" || openKey === "services" || openKey === "technologies" ? openKey : null
  const normalizedPath = location.pathname.replace(/\/+$/, "") || "/"
  const activeTab: MegaMenuKey | "about" | null =
    normalizedPath === "/work" || normalizedPath.startsWith("/work/")
      ? "portfolio"
      : normalizedPath === "/services" || normalizedPath.startsWith("/services/")
        ? "services"
        : normalizedPath === "/about" || normalizedPath.startsWith("/about/")
          ? "about"
          : normalizedPath === "/technology" ||
              normalizedPath.startsWith("/technology/") ||
              normalizedPath === "/technologies" ||
              normalizedPath.startsWith("/technologies/")
            ? "technologies"
            : null
  const onRequestPage = normalizedPath === "/request"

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

  useEffect(() => {
    if (!mobileOpen || typeof document === "undefined") return
    const prevBodyOverflow = document.body.style.overflow
    const prevHtmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = "hidden"
    document.documentElement.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prevBodyOverflow
      document.documentElement.style.overflow = prevHtmlOverflow
    }
  }, [mobileOpen])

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

  function handleHomeClick(event: ReactMouseEvent<HTMLAnchorElement>) {
    closeMenus()
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    if (triggerHomeReturn(location.pathname)) {
      event.preventDefault()
    }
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
    <div
      ref={containerRef}
      className={[
        "nav-bar",
        scrolled ? "is-scrolled" : "",
        mobileOpen ? "is-mobile-open" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="nav-shell">
        <Link className="nav-brand" to="/" onClick={handleHomeClick}>
          <span className="nav-brand-dot" aria-hidden="true" />
          <span className="nav-brand-text">
            <strong>Pinakalp</strong>
            <small className="mono-tag">TECHNOLOGIES</small>
          </span>
        </Link>

        <nav className="nav-sectors" aria-label="Primary navigation">
          {menuItems.map((item) => {
            const isOpen = megaKey === item.key
            const isActive = activeTab === item.key
            const btnClass = [
              "nav-sector-btn",
              isActive ? "is-active" : "",
              isOpen ? "is-open" : "",
            ]
              .filter(Boolean)
              .join(" ")
            return (
              <button
                key={item.key}
                type="button"
                className={btnClass}
                aria-expanded={isOpen}
                aria-controls={`nav-mega-${item.key}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => toggleMenu(item.key)}
              >
                <span>{item.label}</span>
                {isOpen ? <X size={12} aria-hidden="true" /> : <Plus size={12} aria-hidden="true" />}
              </button>
            )
          })}
          <Link
            className={activeTab === "about" ? "nav-sector-link is-active" : "nav-sector-link"}
            to="/about"
            aria-current={activeTab === "about" ? "page" : undefined}
            onClick={closeMenus}
          >
            <span>ABOUT</span>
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
            <Link className="nav-back-pill" to="/" onClick={handleHomeClick}>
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
              const pillarPath = pillarPathForSlug(pillar.slug)
              return (
                <div key={pillar.slug} className="nav-mega-group">
                  <Link
                    to={pillarPath}
                    className="nav-mega-cat"
                    onClick={closeMenus}
                  >
                    {pillar.title.toUpperCase()}
                  </Link>
                  <ul>
                    {pillarDomains.map((dom) => (
                      <li key={dom.id}>
                        <Link to={`${pillarPath}#${dom.id}`} onClick={closeMenus}>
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
        <div
          className="nav-drawer-backdrop"
          role="presentation"
          onClick={closeMenus}
        >
          <nav
            id="site-nav"
            className="nav-panel"
            aria-label="Mobile navigation"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="nav-drawer-head">
              <Link className="nav-brand" to="/" onClick={handleHomeClick}>
                <span className="nav-brand-dot" aria-hidden="true" />
                <span className="nav-brand-text">
                  <strong>Pinakalp</strong>
                  <small className="mono-tag">TECHNOLOGIES</small>
                </span>
              </Link>
              <button
                type="button"
                className="nav-drawer-close"
                aria-label="Close navigation menu"
                onClick={closeMenus}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="nav-drawer-scroll">
              <button type="button" className="nav-search-btn nav-drawer-search" onClick={openSearch}>
                <span>Search 13 domains &amp; 115 services</span>
                <Search size={16} aria-hidden="true" />
              </button>

              <Link className="nav-drawer-link" to="/" onClick={handleHomeClick}>
                <span>Home</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>

              <div className="nav-drawer-accordion">
                <button
                  type="button"
                  className={mobileAccordion === "services" ? "nav-drawer-acc-btn is-open" : "nav-drawer-acc-btn"}
                  aria-expanded={mobileAccordion === "services"}
                  onClick={() => setMobileAccordion((c) => (c === "services" ? null : "services"))}
                >
                  <span>Services (4 Pillars · 13 Sectors)</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
                {mobileAccordion === "services" ? (
                  <div className="nav-drawer-acc-body">
                    <Link className="nav-drawer-subhead" to="/services" onClick={closeMenus}>
                      <span>All Services Directory</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                    {executivePillars.map((pillar) => {
                      const pillarDomains = domains.filter((d) => d.pillarSlug === pillar.slug)
                      const pillarPath = pillarPathForSlug(pillar.slug)
                      return (
                        <div key={pillar.slug} className="nav-drawer-pillar">
                          <Link className="nav-drawer-pillar-title" to={pillarPath} onClick={closeMenus}>
                            {pillar.title.toUpperCase()}
                          </Link>
                          <ul>
                            {pillarDomains.map((dom) => (
                              <li key={dom.id}>
                                <Link to={`${pillarPath}#${dom.id}`} onClick={closeMenus}>
                                  <span>{dom.shortTitle}</span>
                                  <span className="nav-drawer-count mono-tag">{dom.services.length}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    })}
                  </div>
                ) : null}
              </div>

              <div className="nav-drawer-accordion">
                <button
                  type="button"
                  className={mobileAccordion === "portfolio" ? "nav-drawer-acc-btn is-open" : "nav-drawer-acc-btn"}
                  aria-expanded={mobileAccordion === "portfolio"}
                  onClick={() => setMobileAccordion((c) => (c === "portfolio" ? null : "portfolio"))}
                >
                  <span>Portfolio</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
                {mobileAccordion === "portfolio" ? (
                  <div className="nav-drawer-acc-body">
                    {PORTFOLIO_LINKS.map((item) => (
                      <Link key={item.label} className="nav-drawer-sublink" to={item.to} onClick={closeMenus}>
                        {item.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="nav-drawer-accordion">
                <button
                  type="button"
                  className={mobileAccordion === "technologies" ? "nav-drawer-acc-btn is-open" : "nav-drawer-acc-btn"}
                  aria-expanded={mobileAccordion === "technologies"}
                  onClick={() => setMobileAccordion((c) => (c === "technologies" ? null : "technologies"))}
                >
                  <span>Technologies</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
                {mobileAccordion === "technologies" ? (
                  <div className="nav-drawer-acc-body">
                    {TECH_CATEGORIES.map((cat) => (
                      <Link key={cat.title} className="nav-drawer-sublink" to={cat.to} onClick={closeMenus}>
                        {cat.title}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>

              <Link className="nav-drawer-link" to="/about" onClick={closeMenus}>
                <span>About</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {onRequestPage ? null : (
              <div className="nav-drawer-foot">
                <Link className="talk" to="/request" onClick={closeMenus}>
                  Start a Project
                </Link>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </div>
  )
}
