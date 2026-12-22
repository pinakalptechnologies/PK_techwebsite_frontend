import { useEffect, useRef } from "react"

// Warp exponent so smootherstep(0.40^CURVE_EXP) === 0.50 -> exact mono%/color% crossover at r = 0.40
const CURVE_EXP = Math.log(0.5) / Math.log(0.4)

// C2 smootherstep (zero 1st & 2nd derivative at both ends -> zero visible ring or sharp step)
function smootherstep(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return c * c * c * (c * (c * 6 - 15) + 10)
}

function dullnessAt(rNorm: number): number {
  const warped = Math.pow(Math.max(0, Math.min(1, rNorm)), CURVE_EXP)
  return 1 - smootherstep(warped)
}

export function ClientTileCanvas({
  active,
  color,
  logoSrc,
  maskShape = "rect",
}: {
  active: boolean
  color?: string
  logoSrc?: string
  maskShape?: "rect" | "square" | "circle"
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!active || typeof window === "undefined") return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let width = 340
    let height = 120
    let dpr = 1

    const colorLayer = document.createElement("canvas")
    const colorCtx = colorLayer.getContext("2d")
    const blurLayer = document.createElement("canvas")
    const blurCtx = blurLayer.getContext("2d")
    const maskLayer = document.createElement("canvas")
    const maskCtx = maskLayer.getContext("2d")
    let logoImg: HTMLImageElement | null = null
    let logoReady = false
    let disposed = false

    const rebuildMask = () => {
      if (!maskCtx || !color) return
      maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
      maskCtx.clearRect(0, 0, width, height)
      if (!logoImg || !logoReady || !logoImg.naturalWidth || !logoImg.naturalHeight) return

      // Mirror Layer 7 bounding box (+25%: max 198px/74% x 58px)
      const maxW = Math.min(198, width * 0.74)
      const maxH = 58
      const scale = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight, 1)
      const drawW = logoImg.naturalWidth * scale
      const drawH = logoImg.naturalHeight * scale

      const cx = width * 0.5
      const cy = height * 0.5

      // Generous reactive radii so wide logos (like HATT / Ashtarik / Shrusti) sit clearly
      // inside the blurred monochrome core while outer edges stay richly colored
      let rx: number
      let ry: number
      if (maskShape === "circle") {
        const r = Math.max(Math.max(drawW, drawH) * 1.32, Math.min(width, height) * 0.80)
        rx = r
        ry = r
      } else if (maskShape === "square") {
        const r = Math.max(Math.max(drawW, drawH) * 1.36, Math.min(width, height) * 0.84)
        rx = r
        ry = r
      } else {
        rx = Math.max(drawW * 1.12, width * 0.48)
        ry = Math.max(drawH * 1.48, height * 0.76)
      }

      maskCtx.save()
      maskCtx.translate(cx, cy)
      maskCtx.scale(rx, ry)
      const grad = maskCtx.createRadialGradient(0, 0, 0, 0, 0, 1.0)
      // 16-stop C2 smootherstep vector curve warped so mono% and color% intersect at r = 0.40
      const STOPS = 16
      for (let i = 0; i <= STOPS; i++) {
        const rNorm = i / STOPS
        const dullness = dullnessAt(rNorm)
        grad.addColorStop(rNorm, `rgba(0, 0, 0, ${dullness.toFixed(4)})`)
      }
      maskCtx.fillStyle = grad
      maskCtx.beginPath()
      maskCtx.arc(0, 0, 1.0, 0, Math.PI * 2)
      maskCtx.fill()
      maskCtx.restore()
    }

    let glowGrad: CanvasGradient | null = null

    const rebuildGlow = () => {
      if (!color || !colorCtx) {
        glowGrad = null
        return
      }
      const glow = colorCtx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.08,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.68,
      )
      glow.addColorStop(0, `rgba(${color}, 0.25)`)
      glow.addColorStop(0.55, `rgba(${color}, 0.11)`)
      glow.addColorStop(1, `rgba(${color}, 0)`)
      glowGrad = glow
    }

    const syncSize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      width = Math.max(120, rect.width)
      height = Math.max(80, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const cw = Math.round(width * dpr)
      const ch = Math.round(height * dpr)
      canvas.width = cw
      canvas.height = ch
      colorLayer.width = cw
      colorLayer.height = ch
      blurLayer.width = cw
      blurLayer.height = ch
      maskLayer.width = cw
      maskLayer.height = ch
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      colorCtx?.setTransform(dpr, 0, 0, dpr, 0, 0)
      blurCtx?.setTransform(dpr, 0, 0, dpr, 0, 0)
      rebuildGlow()
      rebuildMask()
    }

    syncSize()
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncSize) : null
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement)

    if (color && logoSrc) {
      const img = new Image()
      img.decoding = "async"
      img.onload = () => {
        if (disposed) return
        logoImg = img
        logoReady = true
        rebuildMask()
        if (reduced) drawFrame(0.65)
      }
      img.src = logoSrc
    }

    const SPACING = 9
    const TILT = 0.78
    const DRIFT_SPEED = 24
    const hasPath2D = typeof Path2D !== "undefined"

    // Exact same flowing line geometry built once per frame for colored, monochrome, and blurred passes.
    const buildLinesPath = (t: number, targetCtx?: CanvasRenderingContext2D): Path2D | null => {
      const path = targetCtx ? null : new Path2D()
      const shift = (t * DRIFT_SPEED) % SPACING
      const startX = -height * TILT - 48 + shift
      const endX = width + height * TILT + 48
      const yStep = 6

      if (targetCtx) targetCtx.beginPath()
      const sink = targetCtx ?? path!
      for (let x0 = startX; x0 <= endX; x0 += SPACING) {
        for (let y = -4; y <= height + 4; y += yStep) {
          const bx = x0 - y * TILT
          const nx = bx / width
          const ny = y / height
          const warp1 = Math.sin(ny * 5.2 - t * 1.15 + nx * 3.1) * 14
          const warp2 = Math.cos(nx * 6.4 - t * 0.85 - ny * 2.8) * 9
          const pinch = Math.sin((bx - t * 32) * 0.024 + Math.cos(ny * 4.2) * 1.4) * 7
          const px = bx + warp1 + warp2 + pinch
          if (y === -4) sink.moveTo(px, y)
          else sink.lineTo(px, y)
        }
      }
      return path
    }

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, width, height)

      // No brand color (e.g. Sai Daya Steel text tile): plain white flowing lines
      if (!color || !colorCtx || !blurCtx) {
        ctx.lineWidth = 1
        ctx.strokeStyle = "rgba(255, 255, 255, 0.088)"
        buildLinesPath(t, ctx)
        ctx.stroke()
        return
      }

      const sharedPath = hasPath2D ? buildLinesPath(t) : null

      // 1. Colored outer layer: ~25% radial brand glow + crisp flowing colored lines
      colorCtx.clearRect(0, 0, width, height)
      colorCtx.globalCompositeOperation = "source-over"

      if (glowGrad) {
        colorCtx.fillStyle = glowGrad
        colorCtx.fillRect(0, 0, width, height)
      }

      colorCtx.lineWidth = 1
      colorCtx.strokeStyle = `rgba(${color}, 0.30)`
      if (sharedPath) {
        colorCtx.stroke(sharedPath)
      } else {
        buildLinesPath(t, colorCtx)
        colorCtx.stroke()
      }

      // 2. Build blurred monochrome center layer (TRUE replacement — no sharp lines peeking underneath!)
      blurCtx.clearRect(0, 0, width, height)
      blurCtx.save()
      blurCtx.globalCompositeOperation = "source-over"
      blurCtx.fillStyle = "rgba(9, 13, 22, 0.32)"
      blurCtx.fillRect(0, 0, width, height)
      blurCtx.filter = "blur(5.5px)"
      blurCtx.lineWidth = 2.0
      blurCtx.strokeStyle = "rgba(215, 218, 224, 0.14)"
      if (sharedPath) {
        blurCtx.stroke(sharedPath)
      } else {
        buildLinesPath(t, blurCtx)
        blurCtx.stroke()
      }
      blurCtx.restore()

      // 3. Crossfade smoothly along the exact C2 r=0.40 curve:
      //    inside center (mask = 1): 100% blurred monochrome lines (0% sharp color)
      //    at r = 0.40 (mask = 0.5): exact 50% mono blur / 50% sharp color blend
      //    outside (mask = 0): 100% crisp vibrant colored lines
      if (logoReady) {
        colorCtx.save()
        colorCtx.setTransform(1, 0, 0, 1, 0, 0)
        colorCtx.globalCompositeOperation = "destination-out"
        colorCtx.drawImage(maskLayer, 0, 0)
        colorCtx.restore()

        blurCtx.save()
        blurCtx.setTransform(1, 0, 0, 1, 0, 0)
        blurCtx.globalCompositeOperation = "destination-in"
        blurCtx.drawImage(maskLayer, 0, 0)
        blurCtx.restore()

        ctx.save()
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.drawImage(colorLayer, 0, 0)
        ctx.drawImage(blurLayer, 0, 0)
        ctx.restore()
      } else {
        ctx.save()
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.drawImage(colorLayer, 0, 0)
        ctx.restore()
      }
    }

    if (reduced) {
      drawFrame(0.65)
      return () => {
        disposed = true
        ro?.disconnect()
      }
    }

    let raf = 0
    const started = performance.now()
    const tick = (now: number) => {
      raf = 0
      if (disposed || document.visibilityState !== "visible") return
      const t = (now - started) / 1000
      drawFrame(t)
      raf = requestAnimationFrame(tick)
    }
    const onVis = () => {
      if (document.visibilityState === "visible") {
        if (!raf && !disposed) raf = requestAnimationFrame(tick)
      } else if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }
    document.addEventListener("visibilitychange", onVis)
    raf = requestAnimationFrame(tick)

    return () => {
      disposed = true
      if (raf) cancelAnimationFrame(raf)
      document.removeEventListener("visibilitychange", onVis)
      ro?.disconnect()
    }
  }, [active, color, logoSrc, maskShape])

  return <canvas ref={canvasRef} className="client-tile-canvas" aria-hidden="true" />
}
