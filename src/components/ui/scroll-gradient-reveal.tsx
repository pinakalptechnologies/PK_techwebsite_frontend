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

  const clients = ["0% 100%", "100% 100%"]
  for (let i = xs.length - 1; i >= 0; i--) {
    clients.push(`${pct(xs[i])} ${pct(1 - outers[i])}`)
  }

  const glass: string[] = []
  for (let i = 0; i < xs.length; i++) {
    glass.push(`${pct(xs[i])} ${pct(1 - outers[i])}`)
  }
  for (let i = xs.length - 1; i >= 0; i--) {
    glass.push(`${pct(xs[i])} ${pct(1 - (outers[i] - softness))}`)
  }

  return {
    clients: `polygon(${clients.join(",")})`,
    glass: `polygon(${glass.join(",")})`,
  }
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
    if (!track || !stage || !afterEl || !shiftEl || !glassEl) return

    let shown = -1
    let raf = 0

    const layoutAndDraw = (snap: boolean) => {
      const view = stage.clientHeight || window.innerHeight
      const overflow = Math.max(0, shiftEl.scrollHeight - view)
      track.style.height = `${view * (1 + scrollLength) + overflow}px`
      const rect = track.getBoundingClientRect()
      const travel = Math.max(1, view * scrollLength)
      const target = clamp01(-rect.top / travel)
      const follow = 1 - clamp(smoothness, 0, 0.95) * 0.9
      if (snap || shown < 0) {
        shown = target
      } else {
        const diff = target - shown
        shown = Math.abs(diff) < 0.0008 ? target : shown + diff * follow
      }

      const aspect = (stage.clientWidth || window.innerWidth) / Math.max(view, 1)
      const clips = waveClips(shown, aspect, waveHeight, waveWidth, wavePosition, softness)
      setClip(afterEl, clips.clients)
      setClip(glassEl, clips.glass)

      const past = Math.max(0, -rect.top - travel)
      shiftEl.style.transform = `translate3d(0, ${-Math.min(overflow, past)}px, 0)`
      return shown !== target
    }

    const tick = () => {
      raf = 0
      if (layoutAndDraw(false)) raf = requestAnimationFrame(tick)
    }

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    layoutAndDraw(true)
    const observer = new ResizeObserver(kick)
    observer.observe(stage)
    observer.observe(shiftEl)
    window.addEventListener("scroll", kick, { passive: true })
    window.addEventListener("resize", kick)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener("scroll", kick)
      window.removeEventListener("resize", kick)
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
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="18" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div ref={stageRef} className="sgr-stage">
        {before}
        <div ref={afterRef} className="sgr-after">
          <div ref={shiftRef} className="sgr-after-shift">
            {after}
          </div>
        </div>
        <div ref={glassRef} className="sgr-glass" aria-hidden="true">
          <div className="sgr-grain" />
        </div>
      </div>
    </div>
  )
}
