import { useEffect, useRef } from "react"

type Tone = "silver" | "cobalt" | "obsidian"

type NodeItem = {
  bx: number
  by: number
  bz: number
  radius: number
  tone: Tone
  phase: number
  speed: number
}

const NODES: NodeItem[] = [
  { bx: -0.86, by: -0.32, bz: 0.14, radius: 118, tone: "obsidian", phase: 0.4, speed: 0.36 },
  { bx: -0.78, by: 0.28, bz: -0.04, radius: 114, tone: "silver", phase: 2.8, speed: 0.32 },
  { bx: -0.5, by: -0.24, bz: 0.44, radius: 138, tone: "silver", phase: 0.2, speed: 0.34 },
  { bx: -0.44, by: 0.28, bz: 0.26, radius: 128, tone: "cobalt", phase: 1.9, speed: 0.44 },
  { bx: -0.18, by: -0.05, bz: 0.56, radius: 148, tone: "cobalt", phase: 1.1, speed: 0.31 },
  { bx: 0.08, by: -0.34, bz: 0.12, radius: 116, tone: "obsidian", phase: 3.1, speed: 0.46 },
  { bx: 0.12, by: 0.22, bz: 0.42, radius: 138, tone: "silver", phase: 2.5, speed: 0.38 },
  { bx: 0.42, by: -0.08, bz: 0.52, radius: 150, tone: "cobalt", phase: 0.8, speed: 0.35 },
  { bx: 0.5, by: 0.32, bz: 0.22, radius: 126, tone: "silver", phase: 4.1, speed: 0.41 },
  { bx: 0.8, by: -0.22, bz: 0.2, radius: 120, tone: "obsidian", phase: 2.0, speed: 0.45 },
  { bx: 0.86, by: 0.24, bz: -0.02, radius: 112, tone: "cobalt", phase: 4.9, speed: 0.37 },
  { bx: -0.12, by: 0.42, bz: -0.16, radius: 108, tone: "obsidian", phase: 4.7, speed: 0.42 },
  { bx: 0.28, by: -0.42, bz: -0.22, radius: 104, tone: "silver", phase: 5.4, speed: 0.39 },
  { bx: -0.62, by: 0.02, bz: -0.18, radius: 106, tone: "cobalt", phase: 3.4, speed: 0.33 },
]

function buildCrossSprite(tone: Tone, size = 256): HTMLCanvasElement {
  // Raymarched/SDF normal-shaded 3D rounded cross computed once at startup for crisp 60fps compositing
  const sprite = document.createElement("canvas")
  sprite.width = size
  sprite.height = size
  const sctx = sprite.getContext("2d")
  if (!sctx) return sprite

  const img = sctx.createImageData(size, size)
  const data = img.data

  const base =
    tone === "silver"
      ? [226, 222, 238]
      : tone === "cobalt"
        ? [132, 112, 245]
        : [28, 26, 38]
  const specColor = tone === "cobalt" ? [196, 181, 255] : [252, 252, 252]

  const sdCapsule = (px: number, py: number, ax: number, ay: number, bx: number, by: number, r: number) => {
    const pax = px - ax
    const pay = py - ay
    const bax = bx - ax
    const bay = by - ay
    const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)))
    return Math.hypot(pax - bax * h, pay - bay * h) - r
  }

  const sdCross = (x: number, y: number) => {
    const d1 = sdCapsule(x, y, -0.56, 0, 0.56, 0, 0.34)
    const d2 = sdCapsule(x, y, 0, -0.56, 0, 0.56, 0.34)
    // Smooth union for seamless machined fillet between arms
    const k = 0.09
    const h = Math.max(k - Math.abs(d1 - d2), 0) / k
    return Math.min(d1, d2) - h * h * k * 0.25
  }

  // Normalized key light + cool fill light
  const lx = -0.55
  const ly = -0.58
  const lz = 0.6
  const lLen = Math.hypot(lx, ly, lz)
  const kx = lx / lLen
  const ky = ly / lLen
  const kz = lz / lLen

  const boreR = 0.145
  const aa = 2.2 / size

  for (let py = 0; py < size; py++) {
    const y = (py / (size - 1)) * 2 - 1
    for (let px = 0; px < size; px++) {
      const x = (px / (size - 1)) * 2 - 1
      const d = sdCross(x, y)
      if (d > aa) continue

      const idx = (py * size + px) * 4
      const alpha = d < 0 ? 1 : Math.max(0, 1 - d / aa)

      // Smooth 3D height profile from signed distance + bore recess
      const eps = 0.008
      const ddx = (sdCross(x + eps, y) - sdCross(x - eps, y)) / (2 * eps)
      const ddy = (sdCross(x, y + eps) - sdCross(x, y - eps)) / (2 * eps)

      const edgeDepth = Math.min(1, Math.max(0, -d / 0.34))
      const slope = Math.pow(1 - edgeDepth, 1.45) * 0.85

      const rFromCenter = Math.hypot(x, y)
      const inBore = rFromCenter < boreR
      const boreWall = Math.max(0, Math.min(1, (rFromCenter - boreR) / 0.06))

      let nx = ddx * slope
      let ny = ddy * slope
      let nz = Math.sqrt(Math.max(0.08, 1 - nx * nx - ny * ny))

      if (inBore) {
        // Recessed machined bore interior
        const bx = x / Math.max(rFromCenter, 0.0001)
        const by = y / Math.max(rFromCenter, 0.0001)
        nx = -bx * 0.72
        ny = -by * 0.72
        nz = 0.35
      } else if (boreWall < 1) {
        const bx = x / Math.max(rFromCenter, 0.0001)
        const by = y / Math.max(rFromCenter, 0.0001)
        nx = nx * boreWall - bx * (1 - boreWall) * 0.45
        ny = ny * boreWall - by * (1 - boreWall) * 0.45
      }

      const nLen = Math.hypot(nx, ny, nz)
      nx /= nLen
      ny /= nLen
      nz /= nLen

      const diff = Math.max(0, nx * kx + ny * ky + nz * kz)
      const hx = kx
      const hy = ky
      const hz = kz + 1
      const hLen = Math.hypot(hx, hy, hz)
      const spec = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hLen), 34)
      const fresnel = Math.pow(1 - Math.max(0, nz), 2.8) * 0.45
      const ao = inBore ? 0.18 + 0.35 * (rFromCenter / boreR) : 0.32 + 0.68 * Math.sqrt(edgeDepth)

      const lit = ao * (0.28 + 0.88 * diff)
      const rCol = Math.min(255, base[0] * lit + specColor[0] * (spec * 0.72 + fresnel * 0.4))
      const gCol = Math.min(255, base[1] * lit + specColor[1] * (spec * 0.72 + fresnel * 0.4))
      const bCol = Math.min(255, base[2] * lit + specColor[2] * (spec * 0.78 + fresnel * 0.45))

      data[idx] = Math.round(rCol)
      data[idx + 1] = Math.round(gCol)
      data[idx + 2] = Math.round(bCol)
      data[idx + 3] = Math.round(alpha * 255)
    }
  }

  sctx.putImageData(img, 0, 0)
  return sprite
}

export function HeroCanvas({ scrollProgressRef }: { scrollProgressRef: React.RefObject<number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d", { alpha: false })
    if (!ctx) return

    const sprites: Record<Tone, HTMLCanvasElement> = {
      silver: buildCrossSprite("silver"),
      cobalt: buildCrossSprite("cobalt"),
      obsidian: buildCrossSprite("obsidian"),
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let width = 0
    let height = 0
    let dpr = 1
    let raf = 0
    let visible = true
    let pointerX = 0
    let pointerY = 0
    let smoothX = 0
    let smoothY = 0

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      width = Math.max(rect.width, 1)
      height = Math.max(rect.height, 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const renderFrame = (timeMs: number) => {
      const t = reducedMotion ? 0 : timeMs * 0.00058
      const scroll = scrollProgressRef.current ?? 0

      smoothX += (pointerX - smoothX) * 0.055
      smoothY += (pointerY - smoothY) * 0.055

      ctx.fillStyle = "#080808"
      ctx.fillRect(0, 0, width, height)

      const glow = ctx.createRadialGradient(
        width * (0.46 + smoothX * 0.08),
        height * (0.48 + smoothY * 0.08),
        20,
        width * 0.48,
        height * 0.5,
        width * 0.68,
      )
      glow.addColorStop(0, "rgba(157, 134, 255, 0.24)")
      glow.addColorStop(0.55, "rgba(94, 106, 210, 0.12)")
      glow.addColorStop(1, "rgba(8, 8, 8, 0)")
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, height)

      const yaw = t * 0.34 + smoothX * 0.32 + scroll * 0.85
      const pitch = Math.sin(t * 0.32) * 0.14 + smoothY * 0.22

      const projected = NODES.map((node) => {
        const driftX = Math.sin(t * node.speed + node.phase) * 0.035
        const driftY = Math.cos(t * node.speed * 0.82 + node.phase) * 0.035
        const cosY = Math.cos(yaw * 0.3)
        const sinY = Math.sin(yaw * 0.3)
        const nx = node.bx + driftX
        const ny = node.by + driftY
        const x1 = nx * cosY - node.bz * sinY
        const z1 = nx * sinY + node.bz * cosY
        const cosP = Math.cos(pitch)
        const sinP = Math.sin(pitch)
        const y2 = ny * cosP - z1 * sinP
        const z2 = ny * sinP + z1 * cosP
        const persp = 1 / (1.32 - z2 * 0.45)

        return {
          x: width * 0.5 + x1 * width * 0.53 * persp,
          y: height * 0.5 + y2 * height * 0.64 * persp,
          r: Math.max(46, node.radius * (height / 385) * persp * (1 + scroll * 0.1)),
          z: z2,
          tone: node.tone,
          rot: node.phase + t * node.speed * 0.55 + scroll * 0.9,
        }
      }).sort((a, b) => a.z - b.z)

      for (const item of projected) {
        const sprite = sprites[item.tone]
        const drawSize = item.r * 2.15
        ctx.save()
        ctx.translate(item.x, item.y)
        ctx.rotate(item.rot)
        ctx.shadowColor = "rgba(0, 0, 0, 0.72)"
        ctx.shadowBlur = item.r * 0.42
        ctx.shadowOffsetX = item.r * 0.12
        ctx.shadowOffsetY = item.r * 0.18
        ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize)
        ctx.restore()
      }
    }

    const loop = (now: number) => {
      if (visible) renderFrame(now)
      if (!reducedMotion && visible) {
        raf = requestAnimationFrame(loop)
      } else {
        raf = 0
      }
    }

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointerX = ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2
      pointerY = ((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2
    }

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true
        if (visible && !raf && !reducedMotion) {
          raf = requestAnimationFrame(loop)
        }
      },
      { threshold: 0.05 },
    )

    resize()
    renderFrame(0)
    observer.observe(canvas)
    window.addEventListener("resize", resize)
    canvas.addEventListener("pointermove", onPointerMove, { passive: true })

    if (!reducedMotion) {
      raf = requestAnimationFrame(loop)
    }

    return () => {
      if (raf) cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener("resize", resize)
      canvas.removeEventListener("pointermove", onPointerMove)
    }
  }, [scrollProgressRef])

  return <canvas ref={canvasRef} className="hero-canvas" />
}
