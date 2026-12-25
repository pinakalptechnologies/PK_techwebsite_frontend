import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"

import { setRibbonSweep } from "@/components/ui/web-gl-shader"
import {
  markPillarAssembly,
  pillarThemeById,
  PILLAR_ASSEMBLED_EVENT,
  PILLAR_FLIGHT_CANCEL_EVENT,
  settlePillarAssembly,
  type PillarFlightDetail,
} from "@/content/pillarThemes"
import { prefersReducedMotion } from "@/lib/media"

const FLIGHT_MS = 1150
const SWEEP_MS = 560
const EXIT_MS = 220
const MAX_FRAME_DELTA_MS = 48
const FADE_IN_MS = 280
const BLUR_MS = 960
const DRAW_AT = FLIGHT_MS + 90
const DRAW_MS = 520
const HANDOFF_AT = DRAW_AT + 1500
const DONE_AT = HANDOFF_AT + 300
const FAILSAFE_AT = DONE_AT + 900
const TRAVEL_MS = 760
const DEST_TEXT_SHADOW = "0 1px 0 rgba(255, 255, 255, 0.22)"

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

function estimateDest(vw: number, detail: PillarFlightDetail): { left: number; top: number; scale: number } {
  // Mirrors .pillar-page padding and .pillar-page-title font-size clamp so the word arrives before navigation.
  const padX = Math.min(48, Math.max(20, vw * 0.04))
  const destFontPx = Math.min(84, Math.max(48, vw * 0.054))
  const heroFontPx = Number.parseFloat(detail.fontSize) || destFontPx
  return { left: padX, top: 104, scale: heroFontPx > 0 ? destFontPx / heroFontPx : 1 }
}

function flightControls(p0: Pt, p1: Pt): [Pt, Pt] {
  const dx = p1.x - p0.x
  const dy = p1.y - p0.y
  const dist = Math.hypot(dx, dy)
  if (dist < 1) return [p0, p1]
  // Top-row words sweep slightly downward to clear the navbar; bottom-row words arc smoothly upward into top-left.
  const isTopRow = p0.y < p1.y + 40
  const bowY = isTopRow ? Math.min(110, dist * 0.2) : -Math.min(100, dist * 0.18)
  const bowX = Math.abs(dy) > Math.abs(dx) ? Math.min(72, dist * 0.42) : 0
  return [
    { x: p0.x + dx * 0.28 + bowX, y: Math.max(68, p0.y + dy * 0.14 + bowY) },
    { x: p0.x + dx * 0.72 + bowX * 0.35, y: Math.max(68, p0.y + dy * 0.84 + bowY * 0.3) },
  ]
}

function evalCubic(p0: Pt, c1: Pt, c2: Pt, p1: Pt, t: number): Pt {
  const mt = 1 - t
  return {
    x: mt ** 3 * p0.x + 3 * mt ** 2 * t * c1.x + 3 * mt * t ** 2 * c2.x + t ** 3 * p1.x,
    y: mt ** 3 * p0.y + 3 * mt ** 2 * t * c1.y + 3 * mt * t ** 2 * c2.y + t ** 3 * p1.y,
  }
}

type Pt = { x: number; y: number }
type RGB = [number, number, number]
type Stream = { points: Pt[]; loopAt: number; born: number }

const PASSES = [
  { width: 11, alpha: 0.035 },
  { width: 4.2, alpha: 0.1 },
  { width: 1.15, alpha: 0.36 },
]

function hexToRgb(hex: string): RGB {
  const n = hex.replace("#", "")
  return [Number.parseInt(n.slice(0, 2), 16), Number.parseInt(n.slice(2, 4), 16), Number.parseInt(n.slice(4, 6), 16)]
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, steps: number) {
  const pts: Pt[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const mt = 1 - t
    pts.push({
      x: mt ** 3 * p0.x + 3 * mt ** 2 * t * p1.x + 3 * mt * t ** 2 * p2.x + t ** 3 * p3.x,
      y: mt ** 3 * p0.y + 3 * mt ** 2 * t * p1.y + 3 * mt * t ** 2 * p2.y + t ** 3 * p3.y,
    })
  }
  return pts
}

function feederPoints(ox: number, oy: number, x: number, y: number) {
  const dx = x - ox
  const dy = y - oy
  const c1x = dx >= 0 ? ox + Math.min(120, dx * 0.45) : ox + Math.max(-90, dx * 0.28)
  const c1y = dx >= 0 ? oy + Math.min(32, Math.max(0, dy) * 0.16) : oy + Math.min(54, Math.max(24, dy * 0.35))
  const c2x = x
  const c2y = oy + dy * 0.52
  return cubic({ x: ox, y: oy }, { x: c1x, y: c1y }, { x: c2x, y: c2y }, { x, y }, 26)
}

function arcPoints(cx: number, cy: number, radius: number, a0: number, a1: number, steps: number) {
  const pts: Pt[] = []
  for (let i = 1; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps
    pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius })
  }
  return pts
}

function roundedPoints(x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  if (radius < 1) {
    return [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
      { x, y },
    ]
  }
  return [
    { x: x + radius, y },
    { x: x + w - radius, y },
    ...arcPoints(x + w - radius, y + radius, radius, -Math.PI / 2, 0, 5),
    { x: x + w, y: y + h - radius },
    ...arcPoints(x + w - radius, y + h - radius, radius, 0, Math.PI / 2, 5),
    { x: x + radius, y: y + h },
    ...arcPoints(x + radius, y + h - radius, radius, Math.PI / 2, Math.PI, 5),
    { x, y: y + radius },
    ...arcPoints(x + radius, y + radius, radius, Math.PI, Math.PI * 1.5, 5),
  ]
}

function rippleInto(points: Pt[], loopAt: number, time: number, out: Pt[]) {
  const lenPts = points.length
  out.length = lenPts
  for (let i = 0; i < lenPts; i++) {
    const prev = points[i > 0 ? i - 1 : 0]
    const next = points[i < lenPts - 1 ? i + 1 : lenPts - 1]
    const tx = next.x - prev.x
    const ty = next.y - prev.y
    const len = Math.hypot(tx, ty) || 1
    const approach = loopAt <= 1 ? 1 : Math.min(1, i / loopAt)
    const startPin = Math.min(1, i / 5)
    const damp = (1 - approach) * (1 - approach) * startPin
    const amp = Math.sin(i * 0.55 - time * 0.004) * 8 * damp
    const slot = out[i]
    const nx = points[i].x + (-ty / len) * amp
    const ny = points[i].y + (tx / len) * amp
    if (slot) {
      slot.x = nx
      slot.y = ny
    } else {
      out[i] = { x: nx, y: ny }
    }
  }
}

function periodCenter(node: HTMLElement, ctx: CanvasRenderingContext2D | null): Pt {
  const rect = restingRect(node)
  if (!ctx) {
    const fs = Number.parseFloat(getComputedStyle(node).fontSize) || 64
    return { x: rect.left + rect.width * 0.5, y: rect.bottom - fs * 0.14 }
  }
  const cs = getComputedStyle(node)
  ctx.save()
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
  const m = ctx.measureText(".")
  ctx.restore()
  const lineH = rect.height || Number.parseFloat(cs.lineHeight) || Number.parseFloat(cs.fontSize) * 0.9
  const fontAsc = m.fontBoundingBoxAscent ?? 0
  const fontDesc = m.fontBoundingBoxDescent ?? 0
  const contentH = fontAsc + fontDesc
  const baselineY = contentH > 0 ? rect.top + (lineH - contentH) / 2 + fontAsc : rect.bottom - lineH * 0.14
  const inkMidOffset = ((m.actualBoundingBoxAscent ?? 0) - (m.actualBoundingBoxDescent ?? 0)) / 2
  const inkX =
    typeof m.actualBoundingBoxRight === "number" && typeof m.actualBoundingBoxLeft === "number"
      ? rect.left + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2
      : rect.left + rect.width / 2
  return { x: inkX, y: baselineY - inkMidOffset }
}

function paintStrand(
  ctx: CanvasRenderingContext2D,
  points: Pt[],
  colorAt: (u: number) => RGB,
  windowStart: number,
  windowEnd: number,
  shimmer: number,
) {
  if (points.length < 2 || windowEnd <= windowStart) return
  const last = points.length - 1
  const firstIdx = Math.max(0, Math.ceil(windowStart * last))
  const lastIdx = Math.min(last, Math.floor(windowEnd * last))
  const count = lastIdx - firstIdx + 1
  if (count < 2) return
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  const bands = 6
  for (let p = 0; p < PASSES.length; p++) {
    const pass = PASSES[p]
    for (let band = 0; band < bands; band++) {
      const from = firstIdx + Math.floor(((count - 1) * band) / bands)
      const to = firstIdx + Math.floor(((count - 1) * (band + 1)) / bands)
      if (to <= from) continue
      const local = (band + 0.5) / bands
      const taper = Math.sin(Math.PI * local)
      const u = ((from + to) >> 1) / last
      const [r, g, b] = colorAt(u)
      ctx.beginPath()
      ctx.moveTo(points[from].x, points[from].y)
      for (let k = from + 1; k <= to; k++) ctx.lineTo(points[k].x, points[k].y)
      ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${pass.alpha * taper * shimmer})`
      ctx.lineWidth = pass.width * (0.34 + 0.66 * taper)
      ctx.stroke()
    }
  }
}

function restingRect(node: HTMLElement) {
  const rect = node.getBoundingClientRect()
  const transform = getComputedStyle(node).transform
  if (!transform || transform === "none" || typeof DOMMatrixReadOnly === "undefined") return rect
  const matrix = new DOMMatrixReadOnly(transform)
  return new DOMRect(rect.x - matrix.m41, rect.y - matrix.m42, rect.width, rect.height)
}

export function PillarTransitionOverlay({
  detail,
  onFinish,
}: {
  detail: PillarFlightDetail
  onFinish: () => void
}) {
  const navigate = useNavigate()
  const navigateRef = useRef(navigate)
  navigateRef.current = navigate
  const theme = pillarThemeById(detail.id)
  const onFinishRef = useRef(onFinish)
  const skipRef = useRef<() => void>(() => {})
  const wordRef = useRef<HTMLSpanElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const lastTransformRef = useRef(`translate3d(0, 0, 0) scale(${detail.startScale})`)
  onFinishRef.current = onFinish
  const isReverse = detail.direction === "reverse"
  const isHomeReturn = detail.direction === "home-return"
  const isNoBeam = isReverse || isHomeReturn
  const [gliding, setGliding] = useState(false)
  const [veilOpacity, setVeilOpacity] = useState(0)
  const [veilInstant, setVeilInstant] = useState(false)
  const [wordOpacity, setWordOpacity] = useState(1)
  const [handed, setHanded] = useState(false)
  const word = detail.label.endsWith(".") ? detail.label.slice(0, -1) : detail.label

  useEffect(() => {
    const colors: [RGB, RGB] = [hexToRgb(theme.string[0]), hexToRgb(theme.string[1])]
    const root = document.documentElement
    const site = document.querySelector<HTMLElement>(".site")
    const previousOverflow = root.style.overflow
    root.style.overflow = "hidden"

    let cancelled = false
    let finished = false
    let navigated = false
    let targetHeroLink: HTMLElement | null = null
    const timers: number[] = []
    const frames: number[] = []
    const streams: Stream[] = []
    const reduced = prefersReducedMotion()
    const startedAt = performance.now()
    const p0: Pt = { x: detail.rect.left, y: detail.rect.top }
    const destEst = estimateDest(window.innerWidth, detail)
    const p1: Pt = { x: destEst.left, y: destEst.top }
    const [c1, c2] = flightControls(p0, p1)
    let flightRaf = 0

    const at = (ms: number, fn: () => void) => {
      const wait = Math.max(0, ms - (performance.now() - startedAt))
      timers.push(window.setTimeout(() => { if (!cancelled) fn() }, wait))
    }
    const frame = (fn: () => void) => {
      const id = window.requestAnimationFrame(() => { if (!cancelled) fn() })
      frames.push(id)
    }
    const unlock = () => {
      root.style.overflow = previousOverflow
      setRibbonSweep(1)
      targetHeroLink?.classList.remove("is-flying")
      targetHeroLink?.removeAttribute("data-return-landed")
      site?.classList.remove(
        "is-pillar-transition",
        "is-pillar-blurring",
        "is-page-exiting",
        "is-pillar-returning",
        "is-pillar-returning-in",
      )
    }
    const finish = (cancelFlight: boolean) => {
      if (finished) return
      finished = true
      cancelled = true
      for (const timer of timers) window.clearTimeout(timer)
      unlock()
      settlePillarAssembly()
      window.dispatchEvent(new Event(PILLAR_ASSEMBLED_EVENT))
      if (cancelFlight) window.dispatchEvent(new Event(PILLAR_FLIGHT_CANCEL_EVENT))
      onFinishRef.current()
    }
    const settle = () => {
      if (!navigated) {
        const previous = root.style.scrollBehavior
        root.style.scrollBehavior = "auto"
        window.scrollTo(0, 0)
        root.style.scrollBehavior = previous
        navigated = true
        navigateRef.current(detail.to)
      }
      finish(false)
    }
    skipRef.current = settle
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") settle()
    }
    const onPop = () => finish(true)
    window.addEventListener("keydown", onKey)
    window.addEventListener("resize", settle)
    window.addEventListener("popstate", onPop)

    if (isHomeReturn) {
      setRibbonSweep(0)
      site?.classList.add("is-pillar-transition", "is-page-exiting")

      at(EXIT_MS, () => {
        // Keep is-page-exiting ON while scrolling and mounting / so the old page can never flash back.
        const previous = root.style.scrollBehavior
        root.style.scrollBehavior = "auto"
        window.scrollTo(0, 0)
        root.style.scrollBehavior = previous
        navigated = true
        navigateRef.current("/")

        const startSweep = (attempt: number) => {
          if (!document.querySelector(".hero-exec")) {
            if (attempt > 30) finish(false)
            else frame(() => startSweep(attempt + 1))
            return
          }
          // Swap atomically once .hero-exec is mounted; .is-pillar-returning disables transition on .site-stage-morph.
          setRibbonSweep(0)
          site?.classList.add("is-pillar-returning")
          site?.classList.remove("is-page-exiting")
          // Wait two frames so layout, font metrics, and WebGL shader compile finish before the sweep clock starts.
          frame(() => {
            frame(() => {
              let elapsed = 0
              let lastTick = 0
              const tickSweep = (now: number) => {
                if (cancelled) return
                if (lastTick > 0) {
                  elapsed += Math.min(MAX_FRAME_DELTA_MS, Math.max(0, now - lastTick))
                }
                lastTick = now
                const rawT = Math.min(1, elapsed / SWEEP_MS)
                setRibbonSweep(easeInOutCubic(rawT))
                if (rawT < 1) {
                  flightRaf = window.requestAnimationFrame(tickSweep)
                } else {
                  setRibbonSweep(1)
                  setHanded(true)
                  frame(() => {
                    site?.classList.remove("is-pillar-returning")
                    site?.classList.add("is-pillar-returning-in")
                    root.style.overflow = previousOverflow
                    timers.push(window.setTimeout(() => { if (!cancelled) finish(false) }, FADE_IN_MS + 40))
                  })
                }
              }
              flightRaf = window.requestAnimationFrame(tickSweep)
            })
          })
        }
        frame(() => startSweep(0))
      })

      timers.push(window.setTimeout(() => { if (!cancelled) finish(false) }, EXIT_MS + SWEEP_MS + 2200))

      return () => {
        cancelled = true
        if (flightRaf) window.cancelAnimationFrame(flightRaf)
        for (const timer of timers) window.clearTimeout(timer)
        for (const id of frames) window.cancelAnimationFrame(id)
        unlock()
        window.removeEventListener("keydown", onKey)
        window.removeEventListener("resize", settle)
        window.removeEventListener("popstate", onPop)
      }
    }

    if (isReverse) {
      document.querySelector<HTMLElement>(".pillar-page-title")?.classList.add("is-returning-hidden")
      setRibbonSweep(0)
      site?.classList.add("is-pillar-transition", "is-pillar-returning")
      const previous = root.style.scrollBehavior
      root.style.scrollBehavior = "auto"
      window.scrollTo(0, 0)
      root.style.scrollBehavior = previous
      navigated = true
      navigateRef.current("/")

      const aimHero = (attempt: number) => {
        const dotEl = document.querySelector<HTMLElement>(`[data-pillar-dot="${detail.id}"]`)
        const heroLink = dotEl?.closest<HTMLElement>(".hero-pillar-word") ?? null
        if (!heroLink) {
          if (attempt > 20) finish(false)
          else frame(() => aimHero(attempt + 1))
          return
        }
        targetHeroLink = heroLink
        heroLink.classList.add("is-flying")
        const dest = restingRect(heroLink)
        const natural = wordRef.current?.offsetWidth || detail.rect.width / (detail.startScale || 1)
        const endScale = dest.width > 0 && natural > 0 ? dest.width / natural : 1
        const destPt: Pt = { x: dest.left, y: dest.top }
        const [rc1, rc2] = flightControls(destPt, p0)

        frame(() => {
          setGliding(true)
          let revElapsed = 0
          let revLastTick = 0
          const tickReverse = (now: number) => {
            if (cancelled) return
            if (revLastTick > 0) {
              revElapsed += Math.min(MAX_FRAME_DELTA_MS, Math.max(0, now - revLastTick))
            }
            revLastTick = now
            const rawT = Math.min(1, revElapsed / FLIGHT_MS)
            const e = easeInOutCubic(rawT)
            const pt = evalCubic(p0, rc2, rc1, destPt, e)
            const sc = detail.startScale + (endScale - detail.startScale) * e
            const nextTransform = `translate3d(${(pt.x - p0.x).toFixed(2)}px, ${(pt.y - p0.y).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`
            lastTransformRef.current = nextTransform
            if (wordRef.current) wordRef.current.style.transform = nextTransform
            setRibbonSweep(e)

            if (rawT < 1) {
              flightRaf = window.requestAnimationFrame(tickReverse)
            } else {
              setRibbonSweep(1)
              heroLink.dataset.returnLanded = "true"
              heroLink.classList.remove("is-flying")
              setWordOpacity(0)
              setHanded(true)
              frame(() => {
                site?.classList.remove("is-pillar-returning")
                site?.classList.add("is-pillar-returning-in")
                root.style.overflow = previousOverflow
                timers.push(window.setTimeout(() => { if (!cancelled) finish(false) }, FADE_IN_MS + 40))
              })
            }
          }
          flightRaf = window.requestAnimationFrame(tickReverse)
        })
      }
      frame(() => aimHero(0))
      timers.push(window.setTimeout(() => { if (!cancelled) finish(false) }, FLIGHT_MS + 2200))

      return () => {
        cancelled = true
        if (flightRaf) window.cancelAnimationFrame(flightRaf)
        for (const timer of timers) window.clearTimeout(timer)
        for (const id of frames) window.cancelAnimationFrame(id)
        unlock()
        window.removeEventListener("keydown", onKey)
        window.removeEventListener("resize", settle)
        window.removeEventListener("popstate", onPop)
      }
    }

    site?.classList.add("is-pillar-transition", "is-pillar-blurring")

    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d") ?? null
    let paint = 0
    const rippleScratch: Pt[] = []
    const draw = (now: number) => {
      if (cancelled || !canvas || !ctx) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = window.innerWidth
      const height = window.innerHeight
      const pxW = Math.round(width * dpr)
      const pxH = Math.round(height * dpr)
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW
        canvas.height = pxH
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = "lighter"

      const colorAt = (u: number) => mix(colors[0], colors[1], theme.id === "ai" ? 0.35 + u * 0.65 : u)
      const shimmer = 0.9 + 0.1 * Math.sin(now * 0.003)
      for (let s = 0; s < streams.length; s++) {
        const stream = streams[s]
        const head = ((now - stream.born) / TRAVEL_MS) * 1.35
        if (head <= 0) continue
        const wake = 0.24
        rippleInto(stream.points, stream.loopAt, now, rippleScratch)
        paintStrand(
          ctx,
          rippleScratch,
          colorAt,
          Math.max(0, head - wake),
          Math.min(1, head),
          shimmer,
        )
      }
      paint = window.requestAnimationFrame(draw)
    }
    if (!reduced && ctx) paint = window.requestAnimationFrame(draw)

    // Start hero blur-out + #090d16 veil + color transition together while rAF drives the shared 1150ms Bezier flight
    frame(() => {
      setGliding(true)
      setVeilOpacity(1)
    })

    const flightStart = performance.now()
    const tickFlight = (now: number) => {
      if (cancelled) return
      const rawT = Math.min(1, Math.max(0, (now - flightStart) / FLIGHT_MS))
      const e = easeInOutCubic(rawT)
      const pt = evalCubic(p0, c1, c2, p1, e)
      const sc = detail.startScale + (destEst.scale - detail.startScale) * e
      const nextTransform = `translate3d(${(pt.x - p0.x).toFixed(2)}px, ${(pt.y - p0.y).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`
      lastTransformRef.current = nextTransform
      if (wordRef.current) {
        wordRef.current.style.transform = nextTransform
      }
      if (rawT < 1) {
        flightRaf = window.requestAnimationFrame(tickFlight)
      }
    }
    if (!reduced) {
      flightRaf = window.requestAnimationFrame(tickFlight)
    }

    // By FLIGHT_MS the hero is fully blurred/hidden under #090d16; mount the new pillar page seamlessly underneath.
    at(FLIGHT_MS, () => {
      if (flightRaf) {
        window.cancelAnimationFrame(flightRaf)
        flightRaf = 0
      }
      markPillarAssembly()
      const previous = root.style.scrollBehavior
      root.style.scrollBehavior = "auto"
      window.scrollTo(0, 0)
      root.style.scrollBehavior = previous
      site?.classList.remove("is-pillar-blurring")
      navigated = true
      navigateRef.current(detail.to)
      const snapToTitle = (attempt: number) => {
        const title = document.querySelector<HTMLElement>(".pillar-page-title")
        if (!title || !title.isConnected) {
          if (attempt > 16) finish(false)
          else frame(() => snapToTitle(attempt + 1))
          return
        }
        const dest = restingRect(title)
        const natural = wordRef.current?.offsetWidth || detail.rect.width / (detail.startScale || 1)
        const scale = dest.width > 0 && natural > 0 ? dest.width / natural : destEst.scale
        const snapped = `translate3d(${(dest.left - p0.x).toFixed(2)}px, ${(dest.top - p0.y).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
        lastTransformRef.current = snapped
        if (wordRef.current) {
          wordRef.current.style.transform = snapped
        }
        // Drop veil instantly once PillarPage's identical #090d16 ground is mounted so traced cards can reveal.
        setVeilInstant(true)
        setVeilOpacity(0)
      }
      frame(() => snapToTitle(0))
    })

    const startDraw = (attempt: number) => {
      if (cancelled || finished) return
      const title = document.querySelector<HTMLElement>(".pillar-page-title")
      if (!title || !title.isConnected) {
        if (attempt > 16) finish(false)
        else frame(() => startDraw(attempt + 1))
        return
      }
      const dot =
        title.querySelector<HTMLElement>("[data-pillar-dot]") ??
        title.querySelector<HTMLElement>(".pillar-page-dot")
      const origin = dot?.isConnected ? periodCenter(dot, ctx) : (() => {
        const dockRect = restingRect(title)
        return { x: dockRect.right, y: dockRect.bottom }
      })()
      const ox = origin.x
      const oy = origin.y
      const vh = window.innerHeight || 900
      const allTraceNodes = Array.from(document.querySelectorAll<HTMLElement>("[data-trace]"))
        .filter((node) => node.isConnected && node.dataset.trace !== "title")
        .sort((a, b) => Number(a.dataset.traceOrder || 0) - Number(b.dataset.traceOrder || 0))
      const nodes = allTraceNodes.filter((node) => {
        const r = restingRect(node)
        return r.bottom > 0 && r.top < vh + 24
      })
      const tracedSet = new Set(nodes)
      // Immediately keep any below-the-fold elements calm/visible without ray clutter
      allTraceNodes.forEach((node) => {
        if (!tracedSet.has(node)) node.classList.add("is-traced")
      })
      const rule = nodes.find((node) => node.classList.contains("pillar-page-rule"))
      nodes.forEach((node, index) => {
        const delay = index * 55
        const revealAt = DRAW_AT + delay + DRAW_MS * 0.8
        if (node === rule) {
          const rect = restingRect(node)
          const y = rect.top + rect.height / 2
          const feed = feederPoints(ox, oy, rect.left, y)
          const line: Pt[] = []
          const segs = 12
          for (let i = 1; i <= segs; i++) line.push({ x: rect.left + ((rect.right - rect.left) * i) / segs, y })
          streams.push({ points: [...feed, ...line], loopAt: feed.length, born: performance.now() + delay })
          const dividers = nodes.filter((item) => item.dataset.trace === "divider")
          at(revealAt, () => dividers.forEach((item) => item.classList.add("is-traced")))
          return
        }
        if (node.dataset.trace === "divider") return
        const rect = restingRect(node)
        const radius = Number.parseFloat(getComputedStyle(node).borderRadius) || 0
        const joinX = rect.left + Math.min(radius || 0, rect.width / 2, rect.height / 2)
        const feed = feederPoints(ox, oy, joinX, rect.top)
        streams.push({
          points: [...feed, ...roundedPoints(rect.left, rect.top, rect.width, rect.height, radius)],
          loopAt: feed.length,
          born: performance.now() + delay,
        })
        at(revealAt, () => { if (node.isConnected) node.classList.add("is-traced") })
      })
    }
    at(DRAW_AT, () => startDraw(0))

    at(HANDOFF_AT, () => {
      document.querySelector(".pillar-page-title")?.classList.add("is-traced")
      setWordOpacity(0)
      setVeilOpacity(0)
      setHanded(true)
      root.style.overflow = previousOverflow
      site?.classList.remove("is-pillar-transition", "is-pillar-blurring")
      settlePillarAssembly()
      window.dispatchEvent(new Event(PILLAR_ASSEMBLED_EVENT))
    })
    at(DONE_AT, () => finish(false))
    at(FAILSAFE_AT, () => finish(false))

    return () => {
      cancelled = true
      if (flightRaf) window.cancelAnimationFrame(flightRaf)
      for (const timer of timers) window.clearTimeout(timer)
      for (const id of frames) window.cancelAnimationFrame(id)
      window.cancelAnimationFrame(paint)
      unlock()
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("resize", settle)
      window.removeEventListener("popstate", onPop)
    }
  }, [detail, isHomeReturn, isReverse, theme])

  return (
    <div className={`pillar-transition${handed ? " is-handed" : ""}`}>
      {isNoBeam ? null : (
        <div
          className={`pillar-transition-veil${veilInstant ? " is-instant" : ""}`}
          aria-hidden="true"
          style={{ opacity: veilOpacity, transitionDuration: veilInstant ? "0ms" : `${BLUR_MS}ms` }}
        />
      )}
      <button className="pillar-transition-skip" type="button" aria-label="Skip transition" onClick={() => skipRef.current()} />
      {isNoBeam ? null : <canvas ref={canvasRef} className="pillar-transition-canvas" />}
      {isHomeReturn ? null : (
        <span
          ref={wordRef}
          className={`pillar-flight-word${gliding ? " is-gliding" : ""}`}
          style={{
            left: detail.rect.left,
            top: detail.rect.top,
            fontSize: detail.fontSize,
            fontWeight: detail.fontWeight,
            letterSpacing: detail.letterSpacing,
            lineHeight: detail.lineHeight,
            fontFamily: detail.fontFamily,
            color: gliding ? (isReverse ? "#fcfcfc" : "#f5f7fa") : detail.startColor,
            textShadow: gliding ? (isReverse ? "none" : DEST_TEXT_SHADOW) : detail.startTextShadow,
            transform: lastTransformRef.current,
            opacity: wordOpacity,
          }}
        >
          {word}
          <span
            className="pillar-flight-dot"
            style={{ color: gliding ? (isReverse ? "#fcfcfc" : theme.accent) : (isReverse ? theme.accent : detail.startColor) }}
          >
            .
          </span>
        </span>
      )}
    </div>
  )
}
