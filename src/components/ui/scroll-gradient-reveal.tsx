import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

/**
 * Scroll-linked rising hill. Wave math follows Cycloto's MIT
 * scroll-gradient-reveal (github.com/khanmohammadimran/cycloto-components).
 * The hill does not paint its own headline. The open side stays transparent
 * so the hero shows through. The filled side is the after color and uncovers
 * `after`. The leading band is a neutral glass edge.
 *
 * `scrollLength` is extra viewports of native scroll, not Cycloto's track
 * multiplier (theirs clamps to at least 1.5 screens).
 */

type ScrollGradientRevealProps = {
  before: ReactNode
  after: ReactNode
  afterColor?: string
  scrollLength?: number
  waveHeight?: number
  waveWidth?: number
  wavePosition?: number
  softness?: number
  grain?: number
  smoothness?: number
}

const STEPS = 40

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function edgeAt(
  x: number,
  progress: number,
  aspect: number,
  waveHeight: number,
  waveWidth: number,
  wavePosition: number,
  softness: number,
) {
  const g = clamp01(progress / 0.5)
  const grow = 1 - (1 - g) * (1 - g)
  const rise = Math.pow(progress * progress * (3 - 2 * progress), 1.35)
  const width = waveWidth * clamp(1.6 / aspect, 1, 1.9)
  const a = (x - wavePosition) / Math.max(width, 0.01)
  const bell = Math.exp(-a * a)
  return rise * (1 + softness + 0.02) + waveHeight * grow * bell
}

function pct(amount: number) {
  return `${(amount * 100).toFixed(2)}%`
}

function waveClips(
  progress: number,
  aspect: number,
  waveHeight: number,
  waveWidth: number,
  wavePosition: number,
  softness: number,
) {
  const xs: number[] = []
  const outers: number[] = []
  for (let i = 0; i <= STEPS; i++) {
    const x = i / STEPS
    xs.push(x)
    outers.push(edgeAt(x, progress, aspect, waveHeight, waveWidth, wavePosition, softness))
  }

  const band: string[] = []
  for (let i = 0; i < xs.length; i++) {
    band.push(`${pct(xs[i])} ${pct(1 - outers[i])}`)
  }
  for (let i = xs.length - 1; i >= 0; i--) {
    band.push(`${pct(xs[i])} ${pct(1 - (outers[i] - 0.008))}`)
  }

  const clients = ["0% 100%", "100% 100%"]
  for (let i = xs.length - 1; i >= 0; i--) {
    clients.push(`${pct(xs[i])} ${pct(1 - outers[i])}`)
  }

  return {
    clients: `polygon(${clients.join(",")})`,
    band: `polygon(${band.join(",")})`,
    xs,
    outers,
  }
}

function smootherstep(t: number) {
  const x = clamp01(t)
  return x * x * x * (x * (x * 6 - 15) + 10)
}

function setClip(el: HTMLElement, value: string) {
  el.style.clipPath = value
  el.style.setProperty("-webkit-clip-path", value)
}

export function ScrollGradientReveal({
  before,
  after,
  afterColor = "#000000",
  scrollLength = 1,
  waveHeight = 0.6,
  waveWidth = 0.45,
  wavePosition = 0.5,
  softness = 0.37,
  grain = 4,
  smoothness = 1,
}: ScrollGradientRevealProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const afterRef = useRef<HTMLDivElement>(null)
  const shiftRef = useRef<HTMLDivElement>(null)
  const glassRef = useRef<HTMLDivElement>(null)
  const maskPathRef = useRef<SVGPathElement>(null)
  const fogPathRef = useRef<SVGPathElement>(null)
  const [reduce, setReduce] = useState(false)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduce(media.matches)
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  useEffect(() => {
    if (reduce) return
    const track = trackRef.current
    const stage = stageRef.current
    const afterEl = afterRef.current
    const shiftEl = shiftRef.current
    const glassEl = glassRef.current
    const maskPath = maskPathRef.current
    const fogPath = fogPathRef.current
    if (!track || !stage || !afterEl || !shiftEl || !glassEl || !maskPath || !fogPath) return

    let shown = 0
    let staggerShown = 0
    let raf = 0
    let animId = 0
    let staggerId = 0
    let animating = false
    let animStart = 0
    let animFrom = 0
    let animTo: 0 | 1 = 1
    let animDuration = 1450
    let animTrackTop = 0
    let staggerStart = 0
    let staggerFrom = 0
    let staggerTo: 0 | 1 = 1
    let staggerDuration = 1850
    let cooldownUntil = 0
    let phase: "hero" | "clients" = "hero"

    // Find the progress value whose crest sits 25% up from the bottom edge of the viewport.
    const solveCrestProgress = (targetCrest: number, aspect: number) => {
      let lo = 0
      let hi = 1
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) * 0.5
        if (edgeAt(wavePosition, mid, aspect, waveHeight, waveWidth, wavePosition, softness) < targetCrest) {
          lo = mid
        } else {
          hi = mid
        }
      }
      return (lo + hi) * 0.5
    }

    const staggerItems = Array.from(
      afterEl.querySelectorAll<HTMLElement>("[data-sgr-stagger]"),
    ).map((el) => ({
      el,
      step: Number.parseFloat(el.dataset.sgrStagger || "0") || 0,
    }))

    const clearStagger = () => {
      for (const { el } of staggerItems) {
        el.style.removeProperty("opacity")
        el.style.removeProperty("filter")
        el.style.removeProperty("transform")
      }
    }

    const applyStagger = (progress: number) => {
      if (progress >= 0.999) {
        if (lastStaggerApplied < 0.999) clearStagger()
        lastStaggerApplied = 1
        return
      }
      if (Math.abs(progress - lastStaggerApplied) < 0.0005) return
      lastStaggerApplied = progress
      for (const { el, step } of staggerItems) {
        const start = 0.04 + step * 0.14
        const span = 0.44
        const local = clamp01((progress - start) / span)
        const eased = smootherstep(local)
        if (eased >= 0.999) {
          el.style.removeProperty("opacity")
          el.style.removeProperty("filter")
          el.style.removeProperty("transform")
        } else {
          el.style.opacity = eased.toFixed(3)
          el.style.filter = `blur(${((1 - eased) * 20).toFixed(2)}px)`
          el.style.transform = `translate3d(0, ${((1 - eased) * 26).toFixed(1)}px, 0)`
        }
      }
    }

    let lastTrackHeight = -1
    let lastDrawProgress = -1
    let lastShiftY = Number.NaN
    let lastStaggerApplied = -1
    let lastPointerAuto = false
    let cachedMetrics = {
      view: 900,
      overflow: 0,
      travel: 900,
      stageWidth: 1440,
      aspect: 1.6,
      trackTop: 0,
    }

    const measureMetrics = () => {
      const view = stage.clientHeight || window.innerHeight
      const overflow = Math.max(0, shiftEl.scrollHeight - view)
      const nextHeight = Math.round(view * (1 + scrollLength) + overflow)
      if (nextHeight !== lastTrackHeight) {
        track.style.height = `${nextHeight}px`
        lastTrackHeight = nextHeight
      }
      const rect = track.getBoundingClientRect()
      const travel = Math.max(1, view * scrollLength)
      const stageWidth = stage.clientWidth || window.innerWidth
      const aspect = stageWidth / Math.max(view, 1)
      const trackTop = window.scrollY + rect.top
      cachedMetrics = { view, overflow, travel, stageWidth, aspect, trackTop }
      return cachedMetrics
    }

    const getMetrics = () => cachedMetrics

    // Apply SVG masks once instead of rewriting CSS mask properties on every scroll frame.
    setClip(afterEl, "none")
    afterEl.style.mask = "url(#sgr-crest-mask)"
    afterEl.style.setProperty("-webkit-mask", "url(#sgr-crest-mask)")
    setClip(glassEl, "none")
    glassEl.style.mask = "url(#sgr-fog-mask)"
    glassEl.style.setProperty("-webkit-mask", "url(#sgr-fog-mask)")

    const draw = (
      progress: number,
      view: number,
      overflow: number,
      rectTop: number,
      travel: number,
      stageWidth: number,
      aspect: number,
    ) => {
      const clamped = clamp01(progress)
      const past = Math.max(0, -rectTop - travel)
      const shiftY = -Math.min(overflow, past)

      const pointerAuto = clamped >= 0.92
      if (pointerAuto !== lastPointerAuto) {
        // CSS masks do not pass pointer events through transparent regions,
        // so keep .sgr-after inert until the clients layer has fully arrived.
        afterEl.style.pointerEvents = pointerAuto ? "auto" : "none"
        lastPointerAuto = pointerAuto
      }

      const covered = clamped >= 0.999 ? "true" : "false"
      if (track.dataset.sgrCovered !== covered) {
        track.dataset.sgrCovered = covered
      }

      // Hide SVG blur/turbulence/backdrop-filter layers while parked at the Hero top.
      const idle = clamped <= 0.001 ? "true" : "false"
      if (track.dataset.sgrIdle !== idle) {
        track.dataset.sgrIdle = idle
      }

      if (Math.abs(shiftY - lastShiftY) > 0.05) {
        shiftEl.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`
        lastShiftY = shiftY
      }

      if (clamped <= 0.001) {
        lastDrawProgress = clamped
        return
      }

      if (Math.abs(clamped - lastDrawProgress) < 0.0005) return
      lastDrawProgress = clamped

      const clips = waveClips(clamped, aspect, waveHeight, waveWidth, wavePosition, softness)
      const bleed = 180
      const firstY = (1 - clips.outers[0]) * view
      const lastY = (1 - clips.outers[clips.outers.length - 1]) * view
      let d = `M${(-bleed).toFixed(1)} ${firstY.toFixed(1)} `
      for (let i = 0; i < clips.xs.length; i++) {
        const px = clips.xs[i] * stageWidth
        const py = (1 - clips.outers[i]) * view
        d += `L${px.toFixed(1)} ${py.toFixed(1)} `
      }
      d += `L${(stageWidth + bleed).toFixed(1)} ${lastY.toFixed(1)} `
      d += `L${(stageWidth + bleed).toFixed(1)} ${(view * 2).toFixed(1)} L${(-bleed).toFixed(1)} ${(view * 2).toFixed(1)} Z`
      maskPath.setAttribute("d", d)
      const fogDepth = 0.17
      let fog = `M${(-bleed).toFixed(1)} ${firstY.toFixed(1)} `
      for (let i = 0; i < clips.xs.length; i++) {
        const px = clips.xs[i] * stageWidth
        const py = (1 - clips.outers[i]) * view
        fog += `L${px.toFixed(1)} ${py.toFixed(1)} `
      }
      fog += `L${(stageWidth + bleed).toFixed(1)} ${lastY.toFixed(1)} `
      const lastInner = (1 - (clips.outers[clips.outers.length - 1] - fogDepth)) * view
      const firstInner = (1 - (clips.outers[0] - fogDepth)) * view
      fog += `L${(stageWidth + bleed).toFixed(1)} ${lastInner.toFixed(1)} `
      for (let i = clips.xs.length - 1; i >= 0; i--) {
        const px = clips.xs[i] * stageWidth
        const py = (1 - (clips.outers[i] - fogDepth)) * view
        fog += `L${px.toFixed(1)} ${py.toFixed(1)} `
      }
      fog += `L${(-bleed).toFixed(1)} ${firstInner.toFixed(1)} Z`
      fogPath.setAttribute("d", fog)
    }

    const stepStagger = (now: number) => {
      staggerId = 0
      const t = clamp01((now - staggerStart) / staggerDuration)
      const eased = smootherstep(t)
      staggerShown = staggerFrom + (staggerTo - staggerFrom) * eased
      applyStagger(staggerShown)
      if (t < 1) {
        staggerId = requestAnimationFrame(stepStagger)
      } else {
        staggerShown = staggerTo
        applyStagger(staggerTo)
        if (!animating) delete afterEl.dataset.sgrTransitioning
      }
    }

    const startStagger = (to: 0 | 1) => {
      if (staggerId) cancelAnimationFrame(staggerId)
      staggerFrom = staggerShown
      staggerTo = to
      staggerStart = performance.now() + (to === 1 ? 140 : 0)
      staggerDuration = to === 1 ? 1900 : 880
      afterEl.dataset.sgrTransitioning = "true"
      staggerId = requestAnimationFrame(stepStagger)
    }

    const layoutFromScroll = () => {
      const { view, overflow, travel, stageWidth, aspect, trackTop } = getMetrics()
      const rectTop = trackTop - window.scrollY
      const target = clamp01(-rectTop / travel)
      shown = target
      phase = target >= 0.5 ? "clients" : "hero"
      draw(target, view, overflow, rectTop, travel, stageWidth, aspect)
      if (!staggerId) {
        staggerShown = target
        applyStagger(target)
      }
    }

    const stepTransition = (now: number) => {
      animId = 0
      const { view, overflow, travel, stageWidth, aspect } = getMetrics()
      const t = clamp01((now - animStart) / animDuration)
      // C2 smootherstep vector: zero velocity and acceleration jerk at both start and end.
      const eased = smootherstep(t)
      const p = animFrom + (animTo - animFrom) * eased
      shown = p
      const targetY = animTrackTop + p * travel
      window.scrollTo({ top: targetY, behavior: "instant" })
      draw(p, view, overflow, animTrackTop - targetY, travel, stageWidth, aspect)

      if (t < 1) {
        animId = requestAnimationFrame(stepTransition)
      } else {
        animating = false
        phase = animTo === 1 ? "clients" : "hero"
        shown = animTo
        // If receding back to hero, smoothly tuck the final 25% crest to 0 underneath.
        const settleY = animTrackTop + animTo * travel
        window.scrollTo({ top: settleY, behavior: "instant" })
        cooldownUntil = performance.now() + 240
        draw(animTo, view, overflow, -animTo * travel, travel, stageWidth, aspect)
        if (!staggerId) delete afterEl.dataset.sgrTransitioning
      }
    }

    const startTransition = (to: 0 | 1) => {
      if (animId) cancelAnimationFrame(animId)
      const { trackTop, aspect } = measureMetrics()
      const p25 = solveCrestProgress(0.25, aspect)
      animating = true
      animTo = to
      // Start visibly at 25% from the bottom when entering Clients (or leaving Hero).
      animFrom = to === 1 ? Math.max(shown, p25) : Math.min(shown, 1)
      if (to === 0 && shown > p25 && shown >= 0.99) {
        animFrom = 1
      }
      animTrackTop = trackTop
      animStart = performance.now()
      animDuration = to === 1 ? 1450 : 1150
      afterEl.dataset.sgrTransitioning = "true"
      startStagger(to)
      animId = requestAnimationFrame(stepTransition)
    }

    const isInsideOverlay = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false
      return Boolean(target.closest('.cmd-overlay, .mega-menu, [role="dialog"]'))
    }

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)")

    const onWheel = (event: WheelEvent) => {
      if (!finePointer.matches || event.ctrlKey || document.body.style.overflow === "hidden" || isInsideOverlay(event.target)) {
        return
      }
      if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return

      const { trackTop, travel } = getMetrics()
      const pos = window.scrollY - trackTop

      if (animating) {
        event.preventDefault()
        return
      }

      if (performance.now() < cooldownUntil && pos >= -8 && pos <= travel + 28) {
        event.preventDefault()
        return
      }

      if (phase === "hero" && pos >= -4 && pos < travel - 2 && event.deltaY > 4) {
        event.preventDefault()
        startTransition(1)
      } else if (phase === "clients" && pos > 2 && pos <= travel + 24 && event.deltaY < -4) {
        event.preventDefault()
        startTransition(0)
      }
    }

    const tick = () => {
      raf = 0
      if (!animating) layoutFromScroll()
    }

    const kick = () => {
      if (animating) return
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const onResize = () => {
      measureMetrics()
      lastDrawProgress = -1
      kick()
    }

    measureMetrics()
    layoutFromScroll()
    const observer = new ResizeObserver(onResize)
    observer.observe(stage)
    observer.observe(shiftEl)
    window.addEventListener("wheel", onWheel, { passive: false })
    window.addEventListener("scroll", kick, { passive: true })
    window.addEventListener("resize", onResize)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      if (animId) cancelAnimationFrame(animId)
      if (staggerId) cancelAnimationFrame(staggerId)
      delete afterEl.dataset.sgrTransitioning
      delete track.dataset.sgrCovered
      delete track.dataset.sgrIdle
      afterEl.style.removeProperty("pointer-events")
      clearStagger()
      observer.disconnect()
      window.removeEventListener("wheel", onWheel)
      window.removeEventListener("scroll", kick)
      window.removeEventListener("resize", onResize)
    }
  }, [reduce, scrollLength, waveHeight, waveWidth, wavePosition, softness, smoothness])

  if (reduce) {
    return (
      <>
        {before}
        {after}
      </>
    )
  }

  const trackStyle = {
    "--sgr-scroll": String(scrollLength),
    "--sgr-after": afterColor,
    "--sgr-grain": String(grain),
  } as CSSProperties

  return (
    <div ref={trackRef} className="sgr-track" style={trackStyle}>
      <svg className="sgr-defs" aria-hidden="true" width="0" height="0">
        <filter id="sgr-wave-distort" x="-10%" y="-40%" width="120%" height="180%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="40" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div ref={stageRef} className="sgr-stage">
        {before}
        <div ref={afterRef} className="sgr-after">
          <div ref={shiftRef} className="sgr-after-shift">
            {after}
          </div>
        </div>
        <svg className="sgr-feather-svg" aria-hidden="true">
          <filter id="sgr-feather" x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation="48" />
          </filter>
          <mask id="sgr-crest-mask" maskUnits="userSpaceOnUse" x="-25%" y="-30%" width="150%" height="180%">
            <path ref={maskPathRef} fill="white" filter="url(#sgr-feather)" d="" />
          </mask>
          <filter id="sgr-fog-blur" x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <mask id="sgr-fog-mask" maskUnits="userSpaceOnUse" x="-10%" y="-20%" width="120%" height="140%">
            <path ref={fogPathRef} fill="white" filter="url(#sgr-fog-blur)" d="" />
          </mask>
        </svg>
        <div ref={glassRef} className="sgr-glass" aria-hidden="true">
          <div className="sgr-grain" />
        </div>
        <div className="sgr-rim" aria-hidden="true" />
      </div>
    </div>
  )
}
