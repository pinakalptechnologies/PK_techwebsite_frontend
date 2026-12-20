import { useEffect, useRef, useState, type MouseEvent } from "react"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"

import { ClientTileCanvas } from "@/components/site/ClientTileCanvas"
import { ScrollGradientReveal } from "@/components/ui/scroll-gradient-reveal"
import { WebGLShader, type RibbonFocus } from "@/components/ui/web-gl-shader"
import { SeoHead } from "@/components/site/SeoHead"
import { ServicesDial } from "@/components/site/ServicesDial"
import { PILLAR_FLIGHT_CANCEL_EVENT, PILLAR_FLIGHT_EVENT, PILLAR_PAGES, type PillarFlightDetail, type PillarPageId } from "@/content/pillarPages"
import {
  CLIENT_LOGOS,
  FEATURED_PROJECTS,
  FOUNDER_FAQS,
  type ClientLogoSlot,
  type FeaturedProjectCard,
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

function ProjectVisual({ visual }: { visual: FeaturedProjectCard["visual"] }) {
  if (visual === "steel-ops") {
    return (
      <svg viewBox="0 0 640 420" className="featured-visual-svg" aria-hidden="true">
        <defs>
          <radialGradient id="fg-steel" cx="38%" cy="62%" r="55%">
            <stop offset="0%" stopColor="rgba(226, 232, 240, 0.24)" />
            <stop offset="55%" stopColor="rgba(59, 130, 246, 0.1)" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>
        <rect width="640" height="420" fill="url(#fg-steel)" />
        <g stroke="rgba(255,255,255,0.08)" strokeWidth="1">
          <line x1="80" y1="310" x2="560" y2="110" />
          <line x1="80" y1="310" x2="540" y2="310" />
          <line x1="250" y1="140" x2="360" y2="310" />
        </g>
        <polygon points="150,310 250,145 360,310" fill="rgba(252,252,252,0.92)" />
        <polygon points="250,145 535,105 360,310" fill="rgba(252,252,252,0.12)" />
        <g fill="#fcfcfc" opacity="0.48">
          <circle cx="385" cy="215" r="2" />
          <circle cx="408" cy="195" r="2" />
          <circle cx="430" cy="178" r="1.5" />
          <circle cx="456" cy="158" r="1.5" />
          <circle cx="484" cy="138" r="1.5" />
          <circle cx="512" cy="120" r="1.5" />
        </g>
      </svg>
    )
  }

  if (visual === "ai-assistant") {
    return (
      <svg viewBox="0 0 640 420" className="featured-visual-svg" aria-hidden="true">
        <defs>
          <radialGradient id="fg-ai" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="rgba(129, 140, 248, 0.34)" />
            <stop offset="60%" stopColor="rgba(99, 102, 241, 0.08)" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>
        <rect width="640" height="420" fill="url(#fg-ai)" />
        <circle cx="320" cy="210" r="126" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        <circle cx="320" cy="210" r="84" fill="none" stroke="rgba(129,140,248,0.42)" strokeWidth="1.2" />
        <circle cx="320" cy="210" r="42" fill="rgba(252,252,252,0.08)" stroke="rgba(252,252,252,0.45)" strokeWidth="1.2" />
        <circle cx="320" cy="210" r="10" fill="#fcfcfc" />
        <g stroke="rgba(129,140,248,0.45)" strokeWidth="1">
          <line x1="160" y1="210" x2="278" y2="210" />
          <line x1="362" y1="210" x2="480" y2="210" />
          <line x1="320" y1="68" x2="320" y2="168" />
          <line x1="320" y1="252" x2="320" y2="352" />
        </g>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 640 420" className="featured-visual-svg" aria-hidden="true">
      <defs>
        <radialGradient id="fg-data" cx="52%" cy="50%" r="55%">
          <stop offset="0%" stopColor="rgba(34, 211, 238, 0.28)" />
          <stop offset="55%" stopColor="rgba(16, 185, 129, 0.09)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>
      <rect width="640" height="420" fill="url(#fg-data)" />
      {[0, 1, 2, 3, 4].map((row) => (
        <line
          key={row}
          x1="96"
          y1={115 + row * 48}
          x2="544"
          y2={115 + row * 48}
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />
      ))}
      <path
        d="M 104 285 L 210 232 L 308 256 L 418 158 L 536 124"
        fill="none"
        stroke="rgba(34, 211, 238, 0.9)"
        strokeWidth="2.2"
      />
      {[
        [104, 285],
        [210, 232],
        [308, 256],
        [418, 158],
        [536, 124],
      ].map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="5" fill="#fcfcfc" />
      ))}
    </svg>
  )
}

export function LandingPage() {
  const [hoveredPillar, setHoveredPillar] = useState<HeroPillarId | null>(null)
  const [flyingId, setFlyingId] = useState<HeroPillarId | null>(null)
  const [tighten, setTighten] = useState(false)
  const flightLock = useRef(false)
  const [hoveredClientId, setHoveredClientId] = useState<string | null>(null)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)
  const [reduceMotion, setReduceMotion] = useState(false)

  const heroSectionRef = useRef<HTMLElement>(null)
  const heroTitleRef = useRef<HTMLHeadingElement>(null)
  const projectsStageRef = useRef<HTMLElement>(null)
  const projectsCardsRef = useRef<HTMLDivElement>(null)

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

  // Pinned 3-Project Deck Mechanics (~155vh dwell per card, top-to-bottom stacking, linear scale/blur)
  useEffect(() => {
    if (typeof window === "undefined") return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) return

    let raf = 0
    let lastNow = performance.now()
    const curRise = [0, 0]
    const tgtRise = [0, 0]

    const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

    const update = () => {
      raf = 0
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000))
      lastNow = now
      const alpha = 1 - Math.exp(-12 * dt)
      const viewH = window.innerHeight || 900
      let needsMoreFrames = false

      const stage = projectsStageRef.current
      const wrap = projectsCardsRef.current
      if (stage && wrap) {
        const sRect = stage.getBoundingClientRect()
        const runway = Math.max(1, sRect.height - viewH)
        const s = clamp01(-sRect.top / runway)

        // Same rise as the services pillar deck: 96px settled, then 48px slide, tracked with the same ease.
        const dwell = 96 / 416
        const slide = 48 / 416
        const raws = [1, 2].map((n) => clamp01((s - (n * dwell + (n - 1) * slide)) / slide))

        for (let i = 0; i < 2; i++) {
          tgtRise[i] = raws[i]
          const diff = tgtRise[i] - curRise[i]
          if (Math.abs(diff) < 0.002) {
            curRise[i] = tgtRise[i]
          } else {
            curRise[i] += diff * alpha
            needsMoreFrames = true
          }
        }

        const [rise2, rise3] = curRise
        const cards = Array.from(wrap.querySelectorAll<HTMLElement>(".featured-card"))
        const specs = [
          {
            rise: 1,
            y: 0,
            scale: 1,
            blur: rise2 * 4.5 + rise3 * 2.0,
            op: 1 - rise2 * 0.38 - rise3 * 0.34,
          },
          {
            rise: rise2,
            y: (1 - rise2) * 108,
            scale: 1,
            blur: rise3 * 4.5,
            op: 1 - rise3 * 0.38,
          },
          {
            rise: rise3,
            y: (1 - rise3) * 108,
            scale: 1,
            blur: 0,
            op: 1,
          },
        ]

        cards.forEach((card, idx) => {
          const sp = specs[idx]
          if (!sp) return
          const hidden = idx > 0 && sp.rise <= 0.002
          card.style.setProperty("--proj-y", `${sp.y.toFixed(2)}%`)
          card.style.setProperty("--proj-scale", sp.scale.toFixed(4))
          card.style.setProperty("--proj-blur", `${sp.blur.toFixed(2)}px`)
          card.style.setProperty("--proj-opacity", Math.max(0.22, sp.op).toFixed(3))
          card.style.setProperty("--proj-vis", hidden ? "hidden" : "visible")
          card.style.pointerEvents = hidden ? "none" : "auto"
        })
      }

      if (needsMoreFrames) {
        raf = requestAnimationFrame(update)
      }
    }

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", kick, { passive: true })
    window.addEventListener("resize", kick, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener("scroll", kick)
      window.removeEventListener("resize", kick)
    }
  }, [])

  const activeClient = CLIENT_LOGOS.find((c) => c.id === hoveredClientId) ?? null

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
              {activeClient ? (
                <span className="clients-eyebrow-active is-visible">
                  <span>Trusted by {activeClient.name}</span>
                  <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
              ) : (
                <span className="clients-eyebrow-muted">
                  Trusted by <em className="clients-eyebrow-count">150+ clients</em>
                </span>
              )}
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

        {/* 3. Pinned Featured Projects: 3 Edge-to-Edge Square Cards (img 3) */}
        <section
          ref={projectsStageRef}
          className="featured-deck-stage"
          aria-labelledby="featured-projects-title"
        >
          <div className="featured-deck-sticky">
            <header className="featured-head" data-focus-pull="">
              <h2 id="featured-projects-title">Featured Projects</h2>
            </header>

            <div className="featured-viewport">
              <div className="featured-cards" ref={projectsCardsRef}>
                {FEATURED_PROJECTS.map((project, index) => (
                  <Link
                    key={project.id}
                    to={project.to}
                    className="featured-card"
                    style={{ zIndex: index + 1 }}
                  >
                    <div className="featured-card-visual">
                      {project.videoSrc && !reduceMotion ? (
                        <video
                          className="featured-card-video"
                          src={project.videoSrc}
                          muted
                          loop
                          playsInline
                          autoPlay
                        />
                      ) : (
                        <ProjectVisual visual={project.visual} />
                      )}
                    </div>

                    <div className="featured-card-mid">
                      <p className="featured-card-summary">{project.summary}</p>
                      <ul className="featured-card-tags">
                        {project.tags.map((tag) => (
                          <li key={tag}>{tag}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="featured-card-right">
                      <span className="featured-card-num mono-tag">{project.number} / 03</span>
                      <h3>{project.title}</h3>
                    </div>
                  </Link>
                ))}
              </div>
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
