import { useEffect, useRef } from "react"

export function ClientTileCanvas({ active }: { active: boolean }) {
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

    const syncSize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      width = Math.max(120, rect.width)
      height = Math.max(80, rect.height)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    syncSize()
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncSize) : null
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement)

    const SPACING = 9
    const TILT = 0.78
    const DRIFT_SPEED = 24
    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, width, height)
      ctx.lineWidth = 1
      ctx.strokeStyle = "rgba(255, 255, 255, 0.088)"

      const shift = (t * DRIFT_SPEED) % SPACING
      const startX = -height * TILT - 48 + shift
      const endX = width + height * TILT + 48
      const yStep = 6

      ctx.beginPath()
      for (let x0 = startX; x0 <= endX; x0 += SPACING) {
        for (let y = -4; y <= height + 4; y += yStep) {
          const bx = x0 - y * TILT
          const nx = bx / width
          const ny = y / height
          const warp1 = Math.sin(ny * 5.2 - t * 1.15 + nx * 3.1) * 14
          const warp2 = Math.cos(nx * 6.4 - t * 0.85 - ny * 2.8) * 9
          const pinch = Math.sin((bx - t * 32) * 0.024 + Math.cos(ny * 4.2) * 1.4) * 7
          const px = bx + warp1 + warp2 + pinch
          if (y === -4) ctx.moveTo(px, y)
          else ctx.lineTo(px, y)
        }
      }
      ctx.stroke()
    }

    if (reduced) {
      drawFrame(0.65)
      return () => {
        ro?.disconnect()
      }
    }

    let raf = 0
    const started = performance.now()
    const tick = (now: number) => {
      const t = (now - started) / 1000
      drawFrame(t)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro?.disconnect()
    }
  }, [active])

  return <canvas ref={canvasRef} className="client-tile-canvas" aria-hidden="true" />
}
