import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react"
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import { ClientQuotesSection } from "@/components/site/ClientQuotesSection"
import { PixelLogoGrid } from "@/components/ui/pixel-logo-grid"
import { ScrollGradientReveal } from "@/components/ui/scroll-gradient-reveal"
import { WarpCarousel, type WarpCard } from "@/components/ui/warp-carousel"
import { WebGLShader, type RibbonFocus } from "@/components/ui/web-gl-shader"
import { SeoHead } from "@/components/site/SeoHead"
import { PILLAR_FLIGHT_CANCEL_EVENT, PILLAR_FLIGHT_EVENT, PILLAR_PAGES, type PillarFlightDetail, type PillarPageId } from "@/content/pillarPages"
import {
  CLIENT_LOGOS,
  FEATURED_PROJECTS,
  FOUNDER_FAQS,
} from "@/content/site"

type HeroPillarId = PillarPageId

const HERO_PILLARS = PILLAR_PAGES.map((pillar) => ({
  ...pillar,
  to: pillar.path,
  line: (pillar.id === "core" || pillar.id === "ai" ? 1 : 2) as 1 | 2,
}))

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

export function LandingPage() {
  const navigate = useNavigate()
  const [hoveredPillar, setHoveredPillar] = useState<HeroPillarId | null>(null)
  const [flyingId, setFlyingId] = useState<HeroPillarId | null>(null)
  const [tighten, setTighten] = useState(false)
  const flightLock = useRef(false)
  const [featuredIndex, setFeaturedIndex] = useState(0)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)
  const [reduceMotion, setReduceMotion] = useState(false)

  const heroSectionRef = useRef<HTMLElement>(null)
  const heroTitleRef = useRef<HTMLHeadingElement>(null)
  // Touch screens have no hover, so the first tap on a hero word previews it and the second tap opens it.
  const touchScreen = useRef(false)
  const tapPreviewRef = useRef<HeroPillarId | null>(null)
  const lastTapRef = useRef(0)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduceMotion(media.matches)
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  useEffect(() => {
    const touch = window.matchMedia("(hover: none)")
    const sync = () => {
      touchScreen.current = touch.matches
    }
    sync()
    touch.addEventListener("change", sync)
    return () => touch.removeEventListener("change", sync)
  }, [])

  // Touch screens: each word lights up for 1s in turn, then 5s rest. Runs only while the hero is on screen and the tab is visible.
  useEffect(() => {
    const hero = heroSectionRef.current
    if (!hero || reduceMotion) return
    const touch = window.matchMedia("(hover: none)")
    let timer = 0
    let step = 0
    let heroOnScreen = false
    let heroInView = false
    const track = hero.closest<HTMLElement>(".sgr-track")
    // The hero stays stuck on screen while the clients section slides over it, so being in view is not enough.
    const syncOnScreen = () => {
      const on = heroInView && track?.dataset.sgrCovered !== "true" && window.scrollY < window.innerHeight * 0.5
      if (on === heroOnScreen) return
      heroOnScreen = on
      restart()
    }

    // Steps 0-3 light one word for 1s each; steps 4-8 are the 5s rest.
    const tick = () => {
      timer = 0
      if (!touch.matches || !heroOnScreen || document.visibilityState !== "visible") return
      const resting = step >= HERO_PILLARS.length
      const sinceTap = performance.now() - lastTapRef.current
      if (tapPreviewRef.current || sinceTap < 5000) {
        // A tap owns the highlight; the cycle starts over once 5s have passed since the last tap.
        step = 0
        timer = window.setTimeout(tick, tapPreviewRef.current ? 500 : 5000 - sinceTap)
        return
      }
      setHoveredPillar(resting ? null : HERO_PILLARS[step].id)
      step = resting ? 0 : step + 1
      timer = window.setTimeout(tick, resting ? 4000 : 1000)
    }
    const restart = () => {
      window.clearTimeout(timer)
      step = 0
      if (!heroOnScreen) {
        tapPreviewRef.current = null
        setHoveredPillar(null)
      }
      tick()
    }
    const observer = new IntersectionObserver(([entry]) => {
      heroInView = entry.isIntersecting
      syncOnScreen()
    })
    observer.observe(hero)
    const covered = new MutationObserver(syncOnScreen)
    if (track) covered.observe(track, { attributes: true, attributeFilter: ["data-sgr-covered"] })
    window.addEventListener("scroll", syncOnScreen, { passive: true })
    document.addEventListener("visibilitychange", restart)
    touch.addEventListener("change", restart)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
      covered?.disconnect()
      window.removeEventListener("scroll", syncOnScreen)
      setHoveredPillar((current) => (tapPreviewRef.current ? current : null))
      document.removeEventListener("visibilitychange", restart)
      touch.removeEventListener("change", restart)
    }
  }, [reduceMotion])

  // Phones: the widest word, SECURITY., fills 80% of the screen width. Letter widths differ per font, so it is measured.
  useLayoutEffect(() => {
    const title = heroTitleRef.current
    const hero = heroSectionRef.current
    if (!title || !hero) return
    const phone = window.matchMedia("(max-width: 640px)")
    const fit = () => {
      title.style.fontSize = ""
      if (!phone.matches) return
      const words = Array.from(title.querySelectorAll<HTMLElement>(".hero-pillar-word"))
      const widest = Math.max(...words.map((word) => word.getBoundingClientRect().width))
      let size = (Number.parseFloat(getComputedStyle(title).fontSize) * window.innerWidth * 0.8) / widest
      title.style.fontSize = `${size}px`
      // Short screens: shrink until the words and the footer fit inside the hero.
      const foot = hero.querySelector<HTMLElement>(".hero-exec-foot")
      const room = hero.clientHeight - Number.parseFloat(getComputedStyle(hero).paddingTop) - Number.parseFloat(getComputedStyle(hero).paddingBottom) - 16
      const used = title.offsetHeight + (foot?.offsetHeight ?? 0)
      if (used > room) {
        size *= room / used
        title.style.fontSize = `${size}px`
      }
    }
    fit()
    void document.fonts?.ready.then(fit)
    window.addEventListener("resize", fit)
    return () => {
      window.removeEventListener("resize", fit)
      title.style.fontSize = ""
    }
  }, [reduceMotion])

  const ribbonFocus: RibbonFocus =
    hoveredPillar === "ai" || hoveredPillar === "data" || hoveredPillar === "security"
      ? hoveredPillar
      : "idle"

  const handlePillarClick = (event: MouseEvent<HTMLAnchorElement>, id: HeroPillarId, to: string) => {
    if (flightLock.current) {
      event.preventDefault()
      return
    }
    if (touchScreen.current) {
      lastTapRef.current = event.timeStamp
      if (tapPreviewRef.current !== id) {
        event.preventDefault()
        tapPreviewRef.current = id
        setHoveredPillar(id)
        return
      }
      tapPreviewRef.current = null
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
    const naturalW = event.currentTarget.offsetWidth || rect.width
    const startScale = naturalW > 0 ? rect.width / naturalW : 1
    const fontSizePx = Number.parseFloat(computed.fontSize) || 0
    const letterSpacing = computed.letterSpacing === "normal" ? `${-0.056 * fontSizePx}px` : computed.letterSpacing
    const ribbonEl = heroSectionRef.current?.querySelector("canvas")
    const ribbon = ribbonEl?.getBoundingClientRect()
    const detail: PillarFlightDetail = {
      id,
      to,
      label: pillar.label,
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      startScale,
      startColor: computed.color,
      startTextShadow: computed.textShadow,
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

  const activeProject = FEATURED_PROJECTS[featuredIndex] ?? FEATURED_PROJECTS[0]
  const stepFeatured = (delta: number) => {
    setFeaturedIndex((prev) => (prev + delta + FEATURED_PROJECTS.length) % FEATURED_PROJECTS.length)
  }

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
            <section
              ref={heroSectionRef}
              className="hero-exec"
              aria-labelledby="hero-exec-title"
              onClick={(event) => {
                if (!touchScreen.current || (event.target as Element).closest(".hero-pillar-word")) return
                tapPreviewRef.current = null
                lastTapRef.current = event.timeStamp
                setHoveredPillar(null)
              }}
            >
              <WebGLShader focus={ribbonFocus} tighten={tighten} />
              <div className="hero-exec-scrim" aria-hidden="true" />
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
                      const word = p.label.endsWith(".") ? p.label.slice(0, -1) : p.label
                      return (
                        <Link
                          key={p.id}
                          to={p.to}
                          className={cls}
                          onMouseEnter={() => {
                            // A tap also sends mouseenter, which would preview the word before the tap is handled.
                            if (touchScreen.current) return
                            setHoveredPillar(p.id)
                          }}
                          onMouseLeave={() => {
                            if (!touchScreen.current) setHoveredPillar(null)
                          }}
                          onFocus={() => setHoveredPillar(p.id)}
                          onBlur={() => setHoveredPillar(null)}
                          onClick={(event) => handlePillarClick(event, p.id, p.to)}
                        >
                          <span>{word}</span>
                          <span data-pillar-dot={p.id}>.</span>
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
                      const word = p.label.endsWith(".") ? p.label.slice(0, -1) : p.label
                      return (
                        <Link
                          key={p.id}
                          to={p.to}
                          className={cls}
                          onMouseEnter={() => {
                            // A tap also sends mouseenter, which would preview the word before the tap is handled.
                            if (touchScreen.current) return
                            setHoveredPillar(p.id)
                          }}
                          onMouseLeave={() => {
                            if (!touchScreen.current) setHoveredPillar(null)
                          }}
                          onFocus={() => setHoveredPillar(p.id)}
                          onBlur={() => setHoveredPillar(null)}
                          onClick={(event) => handlePillarClick(event, p.id, p.to)}
                        >
                          <span>{word}</span>
                          <span data-pillar-dot={p.id}>.</span>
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
              <PixelLogoGrid
                logos={CLIENT_LOGOS}
                badge="Our clients"
                heading="Trusted by 150+ clients"
                headingId="trusted-by-title"
              />
            </section>
          }
        />

        {/* 3. Featured Projects — Full-Bleed Interactive Warp Carousel (no autoplay spin) */}
        <section className="featured-warp-section" aria-labelledby="featured-projects-title">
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

          <div className="featured-warp-head">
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
        </section>

        {/* 4. 3D Testimonials Marquee (same shared component & CSS as /about, one-time blur-in reveal) */}
        <ClientQuotesSection
          id="landing-quotes"
          className="landing-testimonials-section"
          blurInOnce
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
              <div className="founder-faq-head" data-focus-pull="">
                <h2 className="founder-faq-title">LOOKING FOR ANSWERS?</h2>
                <span className="founder-faq-kicker mono-tag">FAQ</span>
              </div>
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
