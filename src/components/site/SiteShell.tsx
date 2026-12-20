import { useEffect, useRef, useState, type ReactNode } from "react"
import { useLocation, useNavigate } from "react-router-dom"

import { CommandPalette } from "@/components/site/CommandPalette"
import { PillarTransitionOverlay } from "@/components/site/PillarTransitionOverlay"
import { PILLAR_FLIGHT_EVENT, type PillarFlightDetail } from "@/content/pillarThemes"
import { prefetchTechHome } from "@/pages/techHome"
import { HomeModeSwitch } from "@/components/site/HomeModeSwitch"
import { Loader } from "@/components/site/Loader"
import { NavPill } from "@/components/site/NavPill"
import { SiteFooter } from "@/components/site/SiteFooter"

const STORAGE_KEY = "pinakalp.loaded"
const HOLD_MS = 1100

function shouldSkipIntro(): boolean {
  if (typeof window === "undefined") return true
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "1"
  } catch {
    return true
  }
}

function EdgeFlareVeil() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    const check = () => {
      const remaining = document.documentElement.scrollHeight - (window.scrollY + window.innerHeight)
      setVisible(window.scrollY > 40 && remaining > 130)
    }
    check()
    window.addEventListener("scroll", check, { passive: true })
    window.addEventListener("resize", check)
    return () => {
      window.removeEventListener("scroll", check)
      window.removeEventListener("resize", check)
    }
  }, [])

  if (!visible) return null

  return (
    <>
      <div className="edge-flare-slice edge-flare-l1" aria-hidden="true" />
      <div className="edge-flare-slice edge-flare-l2" aria-hidden="true" />
      <div className="edge-flare-slice edge-flare-l3" aria-hidden="true" />
      <div className="edge-flare-slice edge-flare-l4" aria-hidden="true" />
    </>
  )
}

export function SiteShell({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [skip] = useState(shouldSkipIntro)
  const [progress, setProgress] = useState(skip ? 100 : 0)
  const [ready, setReady] = useState(skip)
  const [visible, setVisible] = useState(!skip)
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
    void prefetchTechHome()
    if (skip) {
      try {
        window.sessionStorage.setItem(STORAGE_KEY, "1")
      } catch {
        // Ignore storage restriction
      }
      return
    }

    let frame = 0
    let loaded = document.readyState === "complete"
    const started = performance.now()

    function onLoad() {
      loaded = true
    }

    window.addEventListener("load", onLoad)

    function tick(now: number) {
      const elapsed = now - started
      const cap = loaded && elapsed >= HOLD_MS ? 100 : 92
      const next = Math.min(cap, (elapsed / HOLD_MS) * 100)
      setProgress(next)
      if (next >= 100) {
        try {
          window.sessionStorage.setItem(STORAGE_KEY, "1")
        } catch {
          // Ignore storage restriction
        }
        setReady(true)
        return
      }
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("load", onLoad)
    }
  }, [skip])

  useEffect(() => {
    if (typeof window === "undefined") return
    if (!ready || skip) return
    const timer = window.setTimeout(() => setVisible(false), 460)
    return () => window.clearTimeout(timer)
  }, [ready, skip])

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
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      if (reduced) {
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

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced || typeof IntersectionObserver === "undefined") {
      nodes.forEach((el) => el.classList.add("is-in-focus"))
      return
    }

    const syncFocalZone = () => {
      const vh = window.innerHeight || 900
      const atBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 40
      const cutoff = vh * 0.88
      for (const el of nodes) {
        const rect = el.getBoundingClientRect()
        if (atBottom || rect.top < cutoff) {
          el.classList.add("is-in-focus")
        } else if (rect.top > vh * 0.98) {
          el.classList.remove("is-in-focus")
        }
      }
    }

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
    syncFocalZone()
    window.addEventListener("scroll", syncFocalZone, { passive: true })
    window.addEventListener("resize", syncFocalZone, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", syncFocalZone)
      window.removeEventListener("resize", syncFocalZone)
    }
  }, [location.pathname])

  useEffect(() => {
    const onFlight = (event: Event) => {
      const detail = (event as CustomEvent<PillarFlightDetail>).detail
      if (!detail?.to || !detail.rect) return
      setFlight((current) => current ?? detail)
    }
    window.addEventListener(PILLAR_FLIGHT_EVENT, onFlight)
    return () => window.removeEventListener(PILLAR_FLIGHT_EVENT, onFlight)
  }, [])

  useEffect(() => {
    if (!flight) return
    if (location.pathname === "/" || location.pathname === flight.to) return
    setFlight(null)
  }, [flight, location.pathname])

  const classes = ["site"]
  if (ready) classes.push("site-ready")

  return (
    <div className={classes.join(" ")}>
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
        {location.pathname === "/inbox" ? null : <SiteFooter />}
      </div>
      {location.pathname === "/inbox" ? null : <EdgeFlareVeil />}
      <HomeModeSwitch />
      <CommandPalette />
      {visible ? <Loader progress={progress} leaving={ready} /> : null}
      {flight ? <PillarTransitionOverlay detail={flight} onFinish={() => setFlight(null)} /> : null}
    </div>
  )
}
