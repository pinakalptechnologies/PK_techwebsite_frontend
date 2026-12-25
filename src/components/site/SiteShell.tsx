import { useEffect, useRef, useState, type ReactNode } from "react"
import { useLocation, useNavigate } from "react-router-dom"

import { CommandPalette } from "@/components/site/CommandPalette"
import { PillarTransitionOverlay } from "@/components/site/PillarTransitionOverlay"
import { CLIENT_LOGOS } from "@/content/siteCore"
import { PILLAR_FLIGHT_EVENT, setFlightActive, type PillarFlightDetail } from "@/content/pillarThemes"
import { initPerfLiteGuard, isPerfLite, prefersReducedMotion, preloadAndDecodeImage } from "@/lib/media"
import { prefetchTechHome } from "@/pages/techHome"
import { HomeModeSwitch } from "@/components/site/HomeModeSwitch"
import { NavPill } from "@/components/site/NavPill"
import { SiteFooter } from "@/components/site/SiteFooter"

function EdgeFlareVeil() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    let raf = 0
    let scrollHeight = document.documentElement.scrollHeight

    const syncHeight = () => {
      scrollHeight = document.documentElement.scrollHeight
    }

    const check = () => {
      raf = 0
      const vh = window.innerHeight || 0
      const remaining = scrollHeight - (window.scrollY + vh)
      const next = vh >= 560 && window.scrollY > 40 && remaining > 220
      setVisible((prev) => (prev === next ? prev : next))
    }

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(check)
    }

    const onResize = () => {
      syncHeight()
      schedule()
    }

    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null
    ro?.observe(document.documentElement)

    check()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      ro?.disconnect()
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  if (!visible) return null

  return (
    <>
      <div className="edge-flare-slice edge-flare-l2" aria-hidden="true" />
      <div className="edge-flare-slice edge-flare-l4" aria-hidden="true" />
    </>
  )
}

const PRELOAD_PAGES = [
  prefetchTechHome,
  () => import("@/pages/ServicesPage"),
  () => import("@/pages/WorkPage"),
  () => import("@/pages/AboutPage"),
  () => import("@/pages/PillarPage"),
  () => import("@/pages/RequestPage"),
]

const whenIdle = () =>
  new Promise<void>((resolve) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => resolve(), { timeout: 2500 })
    else window.setTimeout(resolve, 200)
  })

/** Pre-decodes home images right after load, then prefetches routes one per idle tick so transitions stay smooth. */
async function preloadSite(signal: AbortSignal) {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  if (connection?.saveData) return
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }))
  }
  await whenIdle()
  if (signal.aborted) return
  const images = CLIENT_LOGOS.map((logo) => logo.monoSrc ?? logo.logoSrc)
  for (const src of new Set(images)) {
    void preloadAndDecodeImage(src)
  }
  for (const load of PRELOAD_PAGES) {
    await whenIdle()
    if (signal.aborted) return
    await load().catch(() => undefined)
  }
}

export function SiteShell({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [morphPhase, setMorphPhase] = useState<"idle" | "out" | "in">("idle")
  const [flight, setFlight] = useState<PillarFlightDetail | null>(null)
  const morphTimerOutRef = useRef<number | null>(null)
  const morphTimerInRef = useRef<number | null>(null)
  const pathnameRef = useRef(location.pathname)
  pathnameRef.current = location.pathname
  const navigateRef = useRef(navigate)
  navigateRef.current = navigate

  useEffect(() => {
    if (typeof window === "undefined") return

    const stopPerfGuard = initPerfLiteGuard()

    // Enable SVG url(#lg-distortion) backdrop-filter only on Chromium/non-Safari capable engines
    // so Lightning CSS never overwrites Safari's blur-only -webkit-backdrop-filter fallback.
    const ua = navigator.userAgent
    const isAppleWebKitOnly =
      (/Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Android/i.test(ua)) ||
      /iPad|iPhone|iPod/i.test(ua)
    if (
      !isPerfLite() &&
      !isAppleWebKitOnly &&
      typeof CSS !== "undefined" &&
      CSS.supports("backdrop-filter", "url(#lg-distortion)")
    ) {
      document.documentElement.classList.add("supports-svg-backdrop")
    }

    const preload = new AbortController()
    void preloadSite(preload.signal)
    return () => {
      stopPerfGuard()
      preload.abort()
    }
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: "instant" })
    }
  }, [location.pathname, location.hash])

  // Fluid ~420ms optical focus-morph transition between EXEC (/) and TECH (/tech)
  useEffect(() => {
    if (typeof window === "undefined") return

    const clearTimers = () => {
      if (morphTimerOutRef.current !== null) {
        window.clearTimeout(morphTimerOutRef.current)
        morphTimerOutRef.current = null
      }
      if (morphTimerInRef.current !== null) {
        window.clearTimeout(morphTimerInRef.current)
        morphTimerInRef.current = null
      }
    }

    const onModeMorph = (event: Event) => {
      const detail = (event as CustomEvent<{ to?: string }>).detail
      const to = detail?.to
      if (!to || to === pathnameRef.current) return

      clearTimers()
      if (prefersReducedMotion()) {
        window.scrollTo({ top: 0, behavior: "instant" })
        navigateRef.current(to)
        setMorphPhase("idle")
        return
      }

      setMorphPhase("out")
      morphTimerOutRef.current = window.setTimeout(() => {
        morphTimerOutRef.current = null
        window.scrollTo({ top: 0, behavior: "instant" })
        navigateRef.current(to)
        window.requestAnimationFrame(() => {
          setMorphPhase("in")
        })
        morphTimerInRef.current = window.setTimeout(() => {
          morphTimerInRef.current = null
          setMorphPhase("idle")
        }, 280)
      }, 180)
    }

    window.addEventListener("pinakalp:mode-morph", onModeMorph)
    return () => {
      clearTimers()
      window.removeEventListener("pinakalp:mode-morph", onModeMorph)
    }
  }, [])

  // Real-time focal-plane resolve as elements clear the bottom 15% bokeh zone
  useEffect(() => {
    if (typeof window === "undefined") return
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-focus-pull]"))
    if (nodes.length === 0) return

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      nodes.forEach((el) => el.classList.add("is-in-focus"))
      return
    }

    let raf = 0
    let scrollHeight = document.documentElement.scrollHeight
    let bottomRevealed = false

    const checkBottom = () => {
      raf = 0
      if (bottomRevealed) return
      const vh = window.innerHeight || 900
      if (window.scrollY + vh >= scrollHeight - 40) {
        bottomRevealed = true
        for (const el of nodes) el.classList.add("is-in-focus")
      }
    }

    const scheduleBottom = () => {
      if (!raf && !bottomRevealed) raf = window.requestAnimationFrame(checkBottom)
    }

    const onResize = () => {
      scrollHeight = document.documentElement.scrollHeight
      bottomRevealed = false
      scheduleBottom()
    }

    const docResizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null
    docResizeObserver?.observe(document.documentElement)

    const observer = new IntersectionObserver(
      (entries) => {
        const vh = window.innerHeight || 900
        for (const entry of entries) {
          const el = entry.target as HTMLElement
          if (entry.isIntersecting || entry.boundingClientRect.top < vh * 0.88) {
            el.classList.add("is-in-focus")
          } else if (entry.boundingClientRect.top > vh * 0.98) {
            el.classList.remove("is-in-focus")
          }
        }
      },
      { rootMargin: "0px 0px -15% 0px", threshold: 0 },
    )

    nodes.forEach((el) => observer.observe(el))
    checkBottom()
    window.addEventListener("scroll", scheduleBottom, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      docResizeObserver?.disconnect()
      observer.disconnect()
      window.removeEventListener("scroll", scheduleBottom)
      window.removeEventListener("resize", onResize)
    }
  }, [location.pathname])

  useEffect(() => {
    const onFlight = (event: Event) => {
      const detail = (event as CustomEvent<PillarFlightDetail>).detail
      if (!detail?.to || !detail.rect) return
      setFlightActive(true)
      setFlight((current) => current ?? detail)
    }
    window.addEventListener(PILLAR_FLIGHT_EVENT, onFlight)
    return () => {
      window.removeEventListener(PILLAR_FLIGHT_EVENT, onFlight)
      setFlightActive(false)
    }
  }, [])

  useEffect(() => {
    setFlightActive(Boolean(flight))
    if (!flight) return
    if (flight.direction === "reverse" || flight.direction === "home-return") return
    if (location.pathname === "/" || location.pathname === flight.to) return
    setFlightActive(false)
    setFlight(null)
  }, [flight, location.pathname])

  return (
    <div className="site site-ready">
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: "fixed", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }}
      >
        <defs>
          <filter id="lg-distortion" x="-10%" y="-10%" width="120%" height="120%" filterUnits="objectBoundingBox">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014 0.002"
              numOctaves="1"
              seed="5"
              result="turbulence"
            />
            <feGaussianBlur in="turbulence" stdDeviation="3" result="softNoise" />
            <feComponentTransfer in="softNoise" result="verticalMap">
              <feFuncR type="linear" slope="0" intercept="0.5" />
              <feFuncG type="linear" slope="1" intercept="0" />
            </feComponentTransfer>
            <feDisplacementMap
              in="SourceGraphic"
              in2="verticalMap"
              scale="115"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
      <header>
        <NavPill />
      </header>
      <div
        className={`site-stage-morph is-phase-${morphPhase}`}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && morphPhase === "in") {
            setMorphPhase("idle")
          }
        }}
      >
        {children}
        <SiteFooter />
      </div>
      <EdgeFlareVeil />
      <HomeModeSwitch />
      <CommandPalette />
      {flight ? (
        <PillarTransitionOverlay
          detail={flight}
          onFinish={() => {
            setFlightActive(false)
            setFlight(null)
          }}
        />
      ) : null}
    </div>
  )
}
