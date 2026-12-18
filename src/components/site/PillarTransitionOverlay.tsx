import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"

import {
  markPillarAssembly,
  pillarThemeById,
  PILLAR_ASSEMBLED_EVENT,
  PILLAR_FLIGHT_CANCEL_EVENT,
  type PillarFlightDetail,
} from "@/content/pillarThemes"

const GLIDE_AT = 280
const DRAW_AT = 1050
const DRAW_MS = 520
const HANDOFF_AT = 2650
const DONE_AT = 2950
const FAILSAFE_AT = 3800
const TRAVEL_MS = 760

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

function ease(amount: number) {
  const t = Math.min(1, Math.max(0, amount))
  return 1 - (1 - t) ** 3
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
  return cubic(
    { x: ox, y: oy },
    { x: ox + Math.min(140, Math.abs(x - ox) * 0.5), y: oy },
    { x, y: oy + (y - oy) * 0.45 },
    { x, y },
    22,
  )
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

function ripple(points: Pt[], loopAt: number, time: number) {
  const out: Pt[] = []
  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)]
    const next = points[Math.min(points.length - 1, i + 1)]
    const tx = next.x - prev.x
    const ty = next.y - prev.y
    const len = Math.hypot(tx, ty) || 1
    const approach = loopAt <= 1 ? 1 : Math.min(1, i / loopAt)
    const damp = (1 - approach) * (1 - approach)
    const amp = Math.sin(i * 0.55 - time * 0.004) * 8 * damp
    out.push({
      x: points[i].x + (-ty / len) * amp,
      y: points[i].y + (tx / len) * amp,
    })
  }
  return out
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
  const idxs: number[] = []
  for (let i = 0; i <= last; i++) {
    const u = i / last
    if (u >= windowStart && u <= windowEnd) idxs.push(i)
  }
  if (idxs.length < 2) return
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  const bands = 6
  for (const pass of PASSES) {
    for (let band = 0; band < bands; band++) {
      const from = Math.floor(((idxs.length - 1) * band) / bands)
      const to = Math.floor(((idxs.length - 1) * (band + 1)) / bands)
      if (to <= from) continue
      const local = (band + 0.5) / bands
      const taper = Math.sin(Math.PI * local)
      const u = idxs[Math.floor((from + to) / 2)] / last
      const [r, g, b] = colorAt(u)
      ctx.beginPath()
      ctx.moveTo(points[idxs[from]].x, points[idxs[from]].y)
      for (let k = from + 1; k <= to; k++) ctx.lineTo(points[idxs[k]].x, points[idxs[k]].y)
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
  const theme = pillarThemeById(detail.id)
  const onFinishRef = useRef(onFinish)
  const skipRef = useRef<() => void>(() => {})
  const wordRef = useRef<HTMLSpanElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  onFinishRef.current = onFinish
  const [gliding, setGliding] = useState(false)
  const [glide, setGlide] = useState("translate3d(0,0,0) scale(1)")
  const [wordOpacity, setWordOpacity] = useState(1)
  const [handed, setHanded] = useState(false)
  const word = detail.label.endsWith(".") ? detail.label.slice(0, -1) : detail.label

  useEffect(() => {
    const colors: [RGB, RGB] = [hexToRgb(theme.string[0]), hexToRgb(theme.string[1])]
    const root = document.documentElement
    const site = document.querySelector<HTMLElement>(".site")
    const previousOverflow = root.style.overflow
    root.style.overflow = "hidden"
    site?.classList.add("is-pillar-transition", "is-pillar-isolate")

    let cancelled = false
    let finished = false
    let navigated = false
    const timers: number[] = []
    const frames: number[] = []
    const startedAt = performance.now()
    const dock = { x: detail.ribbon.left + 24, y: detail.ribbon.top + detail.ribbon.height * 0.42, ready: 0 }
    const streams: Stream[] = []
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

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
      site?.classList.remove("is-pillar-transition", "is-pillar-isolate")
    }
    const finish = (cancelFlight: boolean) => {
      if (finished) return
      finished = true
      cancelled = true
      for (const timer of timers) window.clearTimeout(timer)
      unlock()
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
        navigate(detail.to)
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

    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d") ?? null
    let paint = 0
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

      const glideAmount = dock.ready ? ease((now - dock.ready) / 870) : 0
      const y0 = detail.ribbon.top + detail.ribbon.height * 0.42
      const originX = detail.ribbon.left + 24 + (dock.x - (detail.ribbon.left + 24)) * glideAmount
      const originY = y0 + (dock.y - y0) * glideAmount
      const span = (detail.ribbon.width - 48) * (1 - glideAmount * 0.82) + 120 * glideAmount
      const ribbonFade = now < startedAt + DRAW_AT ? 1 : Math.max(0, 1 - (now - (startedAt + DRAW_AT)) / 420)
      if (ribbonFade > 0.02) {
        for (let strand = 0; strand < 4; strand++) {
          const pts: Pt[] = []
          const freq = 1.5 + strand * 0.38
          const speed = 0.00115 + strand * 0.00022
          const amp = (9 + strand * 3.2) * (1 - glideAmount * 0.8)
          const steps = 56
          for (let i = 0; i <= steps; i++) {
            const u = i / steps
            const drift = Math.sin(now * 0.00045 + strand * 0.9) * 16 * Math.sin(Math.PI * u)
            pts.push({
              x: originX + u * span + drift,
              y: originY + Math.sin(u * Math.PI * freq - now * speed + strand * 1.7) * amp,
            })
          }
          const shimmer = 0.84 + 0.16 * Math.sin(now * 0.0022 + strand)
          paintStrand(ctx, pts, (u) => {
            const bias = theme.id === "ai" && strand % 2 === 0 ? 1 - u : u
            return mix(colors[0], colors[1], bias)
          }, 0, 1, shimmer * ribbonFade)
        }
      }

      for (const stream of streams) {
        const head = ((now - stream.born) / TRAVEL_MS) * 1.35
        if (head <= 0) continue
        const wake = 0.24
        const points = ripple(stream.points, stream.loopAt, now)
        paintStrand(
          ctx,
          points,
          (u) => mix(colors[0], colors[1], theme.id === "ai" ? 0.35 + u * 0.65 : u),
          Math.max(0, head - wake),
          Math.min(1, head),
          0.9 + 0.1 * Math.sin(now * 0.003),
        )
      }
      paint = window.requestAnimationFrame(draw)
    }
    if (!reduced && ctx) paint = window.requestAnimationFrame(draw)

    at(GLIDE_AT, () => {
      markPillarAssembly()
      const previous = root.style.scrollBehavior
      root.style.scrollBehavior = "auto"
      window.scrollTo(0, 0)
      root.style.scrollBehavior = previous
      site?.classList.remove("is-pillar-isolate")
      navigated = true
      navigate(detail.to)
      const aim = (attempt: number) => {
        const title = document.querySelector<HTMLElement>(".pillar-page-title")
        if (!title) {
          if (attempt > 12) finish(false)
          else frame(() => aim(attempt + 1))
          return
        }
        const dest = restingRect(title)
        const natural = wordRef.current?.offsetWidth || detail.rect.width
        const scale = dest.width > 0 && natural > 0 ? dest.width / natural : 1
        dock.x = dest.left
        dock.y = dest.bottom + 14
        dock.ready = performance.now()
        setGliding(true)
        frame(() => {
          setGlide(`translate3d(${dest.left - detail.rect.left}px, ${dest.top - detail.rect.top}px, 0) scale(${scale})`)
        })
      }
      frame(() => aim(0))
    })

    at(DRAW_AT, () => {
      const title = document.querySelector<HTMLElement>(".pillar-page-title")
      if (!title) {
        finish(false)
        return
      }
      const dockRect = restingRect(title)
      const ox = dockRect.left
      const oy = dockRect.bottom + 14
      const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-trace]"))
        .filter((node) => node.dataset.trace !== "title")
        .sort((a, b) => Number(a.dataset.traceOrder || 0) - Number(b.dataset.traceOrder || 0))
      const rule = nodes.find((node) => node.classList.contains("pillar-page-rule"))
      nodes.forEach((node, index) => {
        const delay = index * 70
        const revealAt = DRAW_AT + delay + DRAW_MS * 0.85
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
        at(revealAt, () => node.classList.add("is-traced"))
      })
    })

    at(HANDOFF_AT, () => {
      document.querySelector(".pillar-page-title")?.classList.add("is-traced")
      setWordOpacity(0)
      setHanded(true)
      root.style.overflow = previousOverflow
      site?.classList.remove("is-pillar-transition", "is-pillar-isolate")
      window.dispatchEvent(new Event(PILLAR_ASSEMBLED_EVENT))
    })
    at(DONE_AT, () => finish(false))
    at(FAILSAFE_AT, () => finish(false))

    return () => {
      cancelled = true
      for (const timer of timers) window.clearTimeout(timer)
      for (const id of frames) window.cancelAnimationFrame(id)
      window.cancelAnimationFrame(paint)
      unlock()
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("resize", settle)
      window.removeEventListener("popstate", onPop)
    }
  }, [detail, navigate, theme])

  return (
    <div className={`pillar-transition${handed ? " is-handed" : ""}`}>
      <button className="pillar-transition-skip" type="button" aria-label="Skip transition" onClick={() => skipRef.current()} />
      <canvas ref={canvasRef} className="pillar-transition-canvas" />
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
          transform: glide,
          opacity: wordOpacity,
        }}
      >
        {word}
        <span style={{ color: theme.accent }}>.</span>
      </span>
    </div>
  )
}
