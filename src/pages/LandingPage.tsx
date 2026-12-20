import { useEffect, useRef, useState, type MouseEvent } from "react"
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import { ClientTileCanvas } from "@/components/site/ClientTileCanvas"
import { ScrollGradientReveal } from "@/components/ui/scroll-gradient-reveal"
import { WarpCarousel, type WarpCard } from "@/components/ui/warp-carousel"
import { WebGLShader, type RibbonFocus } from "@/components/ui/web-gl-shader"
import { SeoHead } from "@/components/site/SeoHead"
import { ServicesDial } from "@/components/site/ServicesDial"
import { PILLAR_FLIGHT_CANCEL_EVENT, PILLAR_FLIGHT_EVENT, PILLAR_PAGES, type PillarFlightDetail, type PillarPageId } from "@/content/pillarPages"
import {
  CLIENT_LOGOS,
  FEATURED_PROJECTS,
  FOUNDER_FAQS,
  type ClientLogoSlot,
} from "@/content/site"

type HeroPillarId = PillarPageId

const HERO_PILLARS = PILLAR_PAGES.map((pillar) => ({
  ...pillar,
  to: pillar.path,
  line: (pillar.id === "core" || pillar.id === "ai" ? 1 : 2) as 1 | 2,
}))

function LogoMark({ shape }: { shape: ClientLogoSlot["shape"] }) {
  switch (shape) {
    case "monolith":
      return (
        <svg viewBox="0 0 24 24" className="logo-mark-svg" aria-hidden="true">
          <rect x="4" y="4" width="6" height="16" fill="currentColor" opacity="0.85" />
          <rect x="13" y="8" width="7" height="12" fill="currentColor" opacity="0.45" />
        </svg>
      )
    case "hex":
      return (
        <svg viewBox="0 0 24 24" className="logo-mark-svg" aria-hidden="true">
          <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
      )
    case "grid":
      return (
        <svg viewBox="0 0 24 24" className="logo-mark-svg" aria-hidden="true">
          <rect x="4" y="4" width="7" height="7" fill="currentColor" opacity="0.85" />
          <rect x="13" y="4" width="7" height="7" fill="currentColor" opacity="0.35" />
          <rect x="4" y="13" width="7" height="7" fill="currentColor" opacity="0.35" />
          <rect x="13" y="13" width="7" height="7" fill="currentColor" opacity="0.85" />
        </svg>
      )
    case "prism":
      return (
        <svg viewBox="0 0 24 24" className="logo-mark-svg" aria-hidden="true">
          <polygon points="12,4 21,19 3,19" fill="none" stroke="currentColor" strokeWidth="1.7" />
        </svg>
      )
    case "ring":
      return (
        <svg viewBox="0 0 24 24" className="logo-mark-svg" aria-hidden="true">
          <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.7" />
        </svg>
      )
    case "cross":
      return (
        <svg viewBox="0 0 24 24" className="logo-mark-svg" aria-hidden="true">
          <line x1="12" y1="4" x2="12" y2="20" stroke="currentColor" strokeWidth="2" />
          <line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="2" />
        </svg>
      )
  }
}

const WARP_PROJECT_CARDS: WarpCard[] = [
  {
    title: "Multi-Plant\nERP",
    value: "01",
    unit: "/03",
    footer: FEATURED_PROJECTS[0]?.tags[0] ?? "Custom Operations System",
    detail: "slider",
    sliderPosition: 0.62,
    labels: ["Raw Material", "Dispatch"],
    numeral: ["#3ad2ff", "#8cf6ff"],
    accent: "#7fe8ff",
    glow: "#12b0e8",
    mesh: ["#022852", "#031e3f", "#031934", "#021831", "#021b36", "#022246", "#022345", "#020e1e", "#01040f", "#000416", "#020b31", "#021c57", "#01172f", "#01010c", "#03001d", "#0a0f4c", "#112383", "#0b36af", "#021142", "#050b47", "#0c2e8f", "#165bd4", "#1675fd", "#167bff", "#03288e", "#0438af", "#0d66e7", "#107eec", "#30afff", "#71dcff", "#0356e8", "#0259ec", "#0945b0", "#001a49", "#3f7c9d", "#d4ffff", "#0365ff", "#0256ea", "#052a87", "#00001f", "#1f4c7b", "#9ee7ff"],
  },
  {
    title: "Elfoxis\nWebsite",
    value: "02",
    unit: "/03",
    footer: FEATURED_PROJECTS[1]?.tags[0] ?? "Website",
    detail: "cross",
    labels: ["Elfoxis", "in", "out"],
    numeral: ["#e2a6ff", "#fff6ff"],
    accent: "#d9a8ff",
    glow: "#62bce8",
    mesh: ["#4c2d5f", "#3b2245", "#3e285b", "#33204f", "#381844", "#572571", "#644096", "#4f3688", "#8358f6", "#8d54f3", "#5e20ac", "#6e24b7", "#482e6d", "#261b48", "#825bf6", "#d48cff", "#d07bff", "#b359ff", "#2d1837", "#140a1b", "#2c1d66", "#3a2383", "#693bca", "#8b42ef", "#411c5b", "#300753", "#3b006e", "#500f79", "#7e31c1", "#9541f3", "#44245a", "#3f0c69", "#6f15b9", "#d17cff", "#e2a3ff", "#a668ff", "#4b2f60", "#4d2172", "#6819aa", "#9b48dc", "#965dc9", "#7745c4"],
  },
  {
    title: "Vedrise\nCRM",
    value: "03",
    unit: "/03",
    footer: FEATURED_PROJECTS[2]?.tags[0] ?? "CRM",
    detail: "wave",
    numeral: ["#fffdf8", "#e8603f"],
    accent: "#ff6a3d",
    glow: "#ff6a3d",
    mesh: ["#48001c", "#400119", "#41011d", "#4b021e", "#47021a", "#480019", "#7e0036", "#8c0033", "#4b0120", "#10000c", "#1f010b", "#390116", "#e84396", "#ff568c", "#dc433c", "#0e0705", "#090004", "#2f0213", "#ff9fd9", "#ff6f90", "#a53625", "#190d05", "#050002", "#2f0110", "#ff67b5", "#b11348", "#000000", "#11000c", "#3e021b", "#8a0c31", "#e31771", "#5d0027", "#3a0021", "#620030", "#640627", "#dc184a", "#c10b5f", "#920245", "#ab054f", "#910041", "#650226", "#c01240"],
  },
]

type RollEntry = { key: string; label: string; isClient: boolean }

const DEFAULT_CLIENT_ROLL: RollEntry = {
  key: "default",
  label: "150+ clients",
  isClient: false,
}

export function LandingPage() {
  const navigate = useNavigate()
  const [hoveredPillar, setHoveredPillar] = useState<HeroPillarId | null>(null)
  const [flyingId, setFlyingId] = useState<HeroPillarId | null>(null)
  const [tighten, setTighten] = useState(false)
  const flightLock = useRef(false)
  const [hoveredClientId, setHoveredClientId] = useState<string | null>(null)
  const [rollState, setRollState] = useState<{
    current: RollEntry
    outgoing: RollEntry | null
    seq: number
  }>({ current: DEFAULT_CLIENT_ROLL, outgoing: null, seq: 0 })
  const rollTimerRef = useRef<number | null>(null)
  const [featuredIndex, setFeaturedIndex] = useState(0)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)
  const [reduceMotion, setReduceMotion] = useState(false)

  const heroSectionRef = useRef<HTMLElement>(null)
  const heroTitleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduceMotion(media.matches)
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  const ribbonFocus: RibbonFocus =
    hoveredPillar === "ai" || hoveredPillar === "data" || hoveredPillar === "security"
      ? hoveredPillar
      : "idle"

  const handlePillarClick = (event: MouseEvent<HTMLAnchorElement>, id: HeroPillarId, to: string) => {
    if (flightLock.current) {
      event.preventDefault()
      return
    }
    if (id === "core") setTighten(true)
    if (reduceMotion) return

    const pillar = HERO_PILLARS.find((item) => item.id === id)
    if (!pillar) return

    event.preventDefault()
    flightLock.current = true
    setFlyingId(id)
    const rect = event.currentTarget.getBoundingClientRect()
    const computed = window.getComputedStyle(event.currentTarget)
    const fontSizePx = Number.parseFloat(computed.fontSize) || 0
    const letterSpacing = computed.letterSpacing === "normal" ? `${-0.056 * fontSizePx}px` : computed.letterSpacing
    const ribbonEl = heroSectionRef.current?.querySelector("canvas")
    const ribbon = ribbonEl?.getBoundingClientRect()
    const detail: PillarFlightDetail = {
      id,
      to,
      label: pillar.label,
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      fontSize: computed.fontSize,
      fontWeight: computed.fontWeight,
      letterSpacing,
      lineHeight: computed.lineHeight,
      fontFamily: computed.fontFamily,
      ribbon: ribbon
        ? { left: ribbon.left, top: ribbon.top, width: ribbon.width, height: ribbon.height }
        : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight },
    }
    window.dispatchEvent(new CustomEvent<PillarFlightDetail>(PILLAR_FLIGHT_EVENT, { detail }))
  }

  useEffect(() => {
    const clear = () => {
      flightLock.current = false
      setFlyingId(null)
    }
    window.addEventListener(PILLAR_FLIGHT_CANCEL_EVENT, clear)
    return () => window.removeEventListener(PILLAR_FLIGHT_CANCEL_EVENT, clear)
  }, [])

  // Local weighted magnetic pull per hero pillar (only reacts within local proximity; capped <= 9px)
  useEffect(() => {
    if (typeof window === "undefined") return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    if (reduced || !finePointer) return

    const hero = heroSectionRef.current
    const title = heroTitleRef.current
    if (!hero || !title) return

    const words = Array.from(title.querySelectorAll<HTMLElement>(".hero-pillar-magnet"))
    if (words.length === 0) return

    type Box = { left: number; top: number; right: number; bottom: number; cx: number; cy: number }
    const boxes: Box[] = words.map(() => ({ left: 0, top: 0, right: 0, bottom: 0, cx: 0, cy: 0 }))

    const refreshBoxes = () => {
      words.forEach((el, i) => {
        const tx = parseFloat(el.style.getPropertyValue("--mag-x") || "0") || 0
        const ty = parseFloat(el.style.getPropertyValue("--mag-y") || "0") || 0
        const r = el.getBoundingClientRect()
        const left = r.left - tx
        const top = r.top - ty
        const right = r.right - tx
        const bottom = r.bottom - ty
        boxes[i] = { left, top, right, bottom, cx: (left + right) / 2, cy: (top + bottom) / 2 }
      })
    }

    refreshBoxes()

    const cur = words.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }))
    const tgt = words.map(() => ({ x: 0, y: 0 }))
    const LOCAL_RADIUS = 140
    const MAX_X = 9
    const MAX_Y = 8
    const STIFFNESS = 140
    const DAMPING = 22
    let raf = 0
    let lastNow = performance.now()

    const clamp = (val: number, limit: number) => Math.max(-limit, Math.min(limit, val))

    const tick = () => {
      raf = 0
      const now = performance.now()
      const dt = Math.min(0.04, Math.max(0.004, (now - lastNow) / 1000))
      lastNow = now
      let moving = false

      words.forEach((el, i) => {
        const s = cur[i]
        const t = tgt[i]
        const ax = (t.x - s.x) * STIFFNESS - s.vx * DAMPING
        const ay = (t.y - s.y) * STIFFNESS - s.vy * DAMPING
        s.vx += ax * dt
        s.vy += ay * dt
        s.x += s.vx * dt
        s.y += s.vy * dt

        if (
          Math.abs(t.x - s.x) < 0.04 &&
          Math.abs(t.y - s.y) < 0.04 &&
          Math.abs(s.vx) < 0.05 &&
          Math.abs(s.vy) < 0.05
        ) {
          s.x = t.x
          s.y = t.y
          s.vx = 0
          s.vy = 0
        } else {
          moving = true
        }

        el.style.setProperty("--mag-x", `${s.x.toFixed(2)}px`)
        el.style.setProperty("--mag-y", `${s.y.toFixed(2)}px`)
      })

      if (moving) {
        raf = requestAnimationFrame(tick)
      }
    }

    const kick = () => {
      if (!raf) {
        lastNow = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }

    const onPointerEnter = () => {
      refreshBoxes()
    }

    const onPointerMove = (event: PointerEvent) => {
      const mx = event.clientX
      const my = event.clientY
      words.forEach((_, i) => {
        const b = boxes[i]
        const edgeDx = Math.max(b.left - mx, 0, mx - b.right)
        const edgeDy = Math.max(b.top - my, 0, my - b.bottom)
        const edgeDist = Math.hypot(edgeDx, edgeDy)

        if (edgeDist >= LOCAL_RADIUS) {
          tgt[i].x = 0
          tgt[i].y = 0
          return
        }

        const proximity = Math.pow(1 - edgeDist / LOCAL_RADIUS, 1.35)
        const dx = mx - b.cx
        const dy = my - b.cy
        const dist = Math.hypot(dx, dy) + 90
        tgt[i].x = clamp((dx / dist) * 14 * proximity, MAX_X)
        tgt[i].y = clamp((dy / dist) * 12 * proximity, MAX_Y)
      })
      kick()
    }

    const onPointerLeave = () => {
      words.forEach((_, i) => {
        tgt[i].x = 0
        tgt[i].y = 0
      })
      kick()
    }

    hero.addEventListener("pointerenter", onPointerEnter, { passive: true })
    hero.addEventListener("pointermove", onPointerMove, { passive: true })
    hero.addEventListener("pointerleave", onPointerLeave, { passive: true })
    window.addEventListener("resize", refreshBoxes, { passive: true })
    window.addEventListener("scroll", refreshBoxes, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      hero.removeEventListener("pointerenter", onPointerEnter)
      hero.removeEventListener("pointermove", onPointerMove)
      hero.removeEventListener("pointerleave", onPointerLeave)
      window.removeEventListener("resize", refreshBoxes)
      window.removeEventListener("scroll", refreshBoxes)
    }
  }, [])

  const activeClient = CLIENT_LOGOS.find((c) => c.id === hoveredClientId) ?? null
  const activeProject = FEATURED_PROJECTS[featuredIndex] ?? FEATURED_PROJECTS[0]
  const stepFeatured = (delta: number) => {
    setFeaturedIndex((prev) => (prev + delta + FEATURED_PROJECTS.length) % FEATURED_PROJECTS.length)
  }

  useEffect(() => {
    const next: RollEntry = activeClient
      ? { key: activeClient.id, label: activeClient.name, isClient: true }
      : DEFAULT_CLIENT_ROLL

    setRollState((prev) => {
      if (prev.current.key === next.key) return prev
      return { current: next, outgoing: prev.current, seq: prev.seq + 1 }
    })

    if (rollTimerRef.current !== null) {
      window.clearTimeout(rollTimerRef.current)
      rollTimerRef.current = null
    }
    if (reduceMotion) {
      setRollState((prev) => (prev.outgoing ? { ...prev, outgoing: null } : prev))
      return
    }
    rollTimerRef.current = window.setTimeout(() => {
      rollTimerRef.current = null
      setRollState((prev) => (prev.outgoing ? { ...prev, outgoing: null } : prev))
    }, 540)

    return () => {
      if (rollTimerRef.current !== null) {
        window.clearTimeout(rollTimerRef.current)
        rollTimerRef.current = null
      }
    }
  }, [activeClient?.id, activeClient?.name, reduceMotion])

  return (
    <>
      <SeoHead
        title="Pinakalp — Custom Software, AI, Data & Security Engineering"
        description="Custom Software, AI, Data, and Security engineering—tailored around how your company operates across web browsers and cloud infrastructure."
        path="/"
      />
      <main className="landing-exec-main">
        <ScrollGradientReveal
          afterColor="#000000"
          scrollLength={1}
          waveHeight={0.6}
          waveWidth={0.45}
          wavePosition={0.5}
          softness={0.37}
          grain={4}
          smoothness={0}
          before={
        <section ref={heroSectionRef} className="hero-exec" aria-labelledby="hero-exec-title">
          <WebGLShader focus={ribbonFocus} tighten={tighten} />
          <div className="hero-exec-top">
            <h1 ref={heroTitleRef} id="hero-exec-title" className="hero-exec-display">
              <span className="hero-exec-row">
                {HERO_PILLARS.filter((p) => p.line === 1).map((p) => {
                  const isHov = hoveredPillar === p.id
                  const isDim = Boolean(hoveredPillar && hoveredPillar !== p.id)
                  const cls = [
                    "hero-pillar-word",
                    `pillar-glow-${p.id}`,
                    isHov ? "is-hovered" : "",
                    isDim ? "is-dimmed" : "",
                    flyingId === p.id ? "is-flying" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")
                  return (
                    <Link
                      key={p.id}
                      to={p.to}
                      className={cls}
                      onMouseEnter={() => setHoveredPillar(p.id)}
                      onMouseLeave={() => setHoveredPillar(null)}
                      onFocus={() => setHoveredPillar(p.id)}
                      onBlur={() => setHoveredPillar(null)}
                      onClick={(event) => handlePillarClick(event, p.id, p.to)}
                    >
                      <span className="hero-pillar-magnet">{p.label}</span>
                    </Link>
                  )
                })}
              </span>
              <span className="hero-exec-row">
                {HERO_PILLARS.filter((p) => p.line === 2).map((p) => {
                  const isHov = hoveredPillar === p.id
                  const isDim = Boolean(hoveredPillar && hoveredPillar !== p.id)
                  const cls = [
                    "hero-pillar-word",
                    `pillar-glow-${p.id}`,
                    isHov ? "is-hovered" : "",
                    isDim ? "is-dimmed" : "",
                    flyingId === p.id ? "is-flying" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")
                  return (
                    <Link
                      key={p.id}
                      to={p.to}
                      className={cls}
                      onMouseEnter={() => setHoveredPillar(p.id)}
                      onMouseLeave={() => setHoveredPillar(null)}
                      onFocus={() => setHoveredPillar(p.id)}
                      onBlur={() => setHoveredPillar(null)}
                      onClick={(event) => handlePillarClick(event, p.id, p.to)}
                    >
                      <span className="hero-pillar-magnet">{p.label}</span>
                    </Link>
                  )
                })}
              </span>
            </h1>
          </div>

          <div className="hero-exec-foot">
            <div className="hero-exec-proof">
              <span className="hero-proof-dot" aria-hidden="true" />
              <span>Custom Systems · 13 Engineering Domains</span>
            </div>

            <div className="hero-exec-cta-block">
              <p>
                We build custom business software, AI systems, automation, and secure cloud platforms—tailored
                around how your company actually operates.
              </p>
              <Link className="twin-pill" to="/work">
                <span className="twin-pill-label">VIEW WORK</span>
                <span className="twin-pill-circle" aria-hidden="true">
                  <ArrowUpRight size={15} />
                </span>
              </Link>
            </div>
          </div>
        </section>
          }
          after={
        <section className="clients-section" aria-labelledby="trusted-by-title">
          <div className="clients-inner">
            <p id="trusted-by-title" className="clients-eyebrow" data-sgr-stagger="0">
              <span className="clients-eyebrow-muted">Trusted by</span>
              <span className="clients-roll-window" aria-live="polite">
                {rollState.outgoing ? (
                  <span
                    key={`out-${rollState.seq}`}
                    className="clients-roll-item is-rolling-out"
                    aria-hidden="true"
                  >
                    <em>{rollState.outgoing.label}</em>
                    {rollState.outgoing.isClient ? (
                      <ArrowUpRight size={28} strokeWidth={1.9} aria-hidden="true" />
                    ) : null}
                  </span>
                ) : null}
                <span
                  key={`in-${rollState.seq}`}
                  className={`clients-roll-item${rollState.outgoing ? " is-rolling-in" : ""}`}
                >
                  <em>{rollState.current.label}</em>
                  {rollState.current.isClient ? (
                    <ArrowUpRight size={28} strokeWidth={1.9} aria-hidden="true" />
                  ) : null}
                </span>
              </span>
            </p>
            <ul
              className="clients-grid"
              onMouseLeave={() => setHoveredClientId(null)}
            >
              {CLIENT_LOGOS.map((slot, index) => {
                const isHov = hoveredClientId === slot.id
                const isDim = Boolean(hoveredClientId && hoveredClientId !== slot.id)
                const staggerStep = (Math.floor(index / 4) + 1 + (index % 4) * 0.2).toFixed(2)
                const cls = [
                  "client-cell",
                  isHov ? "is-hovered" : "",
                  isDim ? "is-dimmed" : "",
                ]
                  .filter(Boolean)
                  .join(" ")

                return (
                  <li
                    key={slot.id}
                    className={cls}
                    data-sgr-stagger={staggerStep}
                    tabIndex={0}
                    onMouseEnter={() => setHoveredClientId(slot.id)}
                    onFocus={() => setHoveredClientId(slot.id)}
                    onBlur={() => setHoveredClientId(null)}
                  >
                    {isHov ? <ClientTileCanvas active={true} /> : null}
                    <div className="client-cell-content">
                      <LogoMark shape={slot.shape} />
                      <div className="client-cell-text">
                        <span className="client-label">{slot.label}</span>
                        <span className="client-sector mono-tag">{slot.sector}</span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
          }
        />

        {/* 3. Featured Projects — Interactive Warp Carousel (no autoplay spin) */}
        <section className="featured-warp-section" aria-labelledby="featured-projects-title">
          <div className="featured-warp-head" data-focus-pull="">
            <h2 id="featured-projects-title">Featured Projects</h2>
            <div className="featured-warp-controls" aria-label="Project controls">
              <span className="featured-warp-counter mono-tag">
                {activeProject.number} / 0{FEATURED_PROJECTS.length}
              </span>
              <button
                type="button"
                className="featured-warp-btn"
                aria-label="Previous project"
                onClick={() => stepFeatured(-1)}
              >
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="featured-warp-btn"
                aria-label="Next project"
                onClick={() => stepFeatured(1)}
              >
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="featured-warp-stage">
            <WarpCarousel
              cards={WARP_PROJECT_CARDS}
              index={featuredIndex}
              onIndexChange={setFeaturedIndex}
              onCardClick={(idx) => {
                const target = FEATURED_PROJECTS[idx]
                if (target) navigate(target.to)
              }}
              autoplay={false}
              step={1}
              background="#000000"
              warp={1}
              ariaLabel="Featured projects"
            />
          </div>

          <div className="featured-warp-meta" data-focus-pull="">
            <div className="featured-warp-copy">
              <h3>{activeProject.title}</h3>
              <p>{activeProject.summary}</p>
            </div>
            <div className="featured-warp-side">
              <ul className="featured-card-tags">
                {activeProject.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
              <Link className="featured-warp-link" to={activeProject.to}>
                <span>View project</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 4. Pinned 13-Services Scroll Wheel (minimal 50% dial on /, zero jargon) */}
        <ServicesDial
          viewMode="executive"
          variant="minimal"
          suppressMorph={true}
        />

        {/* 5. Combined Impact CTA + Founder FAQ (img 6 + img 7) */}
        <section id="impact-faq" className="impact-faq-section" aria-label="Contact and frequently asked questions">
          <div className="impact-faq-grid">
            <aside className="impact-sticky-card">
              <div className="impact-hatch-box" data-focus-pull="">
                <span className="impact-kicker">Contact</span>
                <h2>Let&apos;s make an impact together.</h2>
                <Link className="impact-direct-link" to="/request">
                  Start a project brief →
                </Link>
                <div className="impact-cta-wrap">
                  <Link className="twin-pill" to="/request">
                    <span className="twin-pill-label">BOOK A CALL</span>
                    <span className="twin-pill-circle" aria-hidden="true">
                      <ArrowUpRight size={15} />
                    </span>
                  </Link>
                </div>
              </div>
            </aside>

            <div className="founder-faq-col">
              <h2 className="founder-faq-title" data-focus-pull="">FREQUENTLY ASKED QUESTIONS</h2>
              <div className="founder-faq-list">
                {FOUNDER_FAQS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx
                  return (
                    <article
                      key={item.question}
                      className={isOpen ? "founder-faq-item is-open" : "founder-faq-item"}
                      data-focus-pull=""
                    >
                      <button
                        type="button"
                        className="founder-faq-trigger"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx((current) => (current === idx ? null : idx))}
                      >
                        <span>{item.question}</span>
                        <ArrowDownRight className="founder-faq-arrow" size={16} aria-hidden="true" />
                      </button>
                      <div className="founder-faq-body">
                        <div className="founder-faq-body-inner">
                          <p>{item.answer}</p>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
