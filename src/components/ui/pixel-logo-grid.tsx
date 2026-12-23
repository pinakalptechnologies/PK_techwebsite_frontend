import { useEffect, useRef, type CSSProperties } from "react"

import type { ClientLogoSlot } from "@/content/site"
import { cn } from "@/lib/utils"

const GAP = 5
const RATE = 1.25
const SPEED = 0.03 * RATE
const MIN_SIZE = 0.5
const FRAME_MS = 1000 / 60

type Mode = "appear" | "disappear"

const rand = (min: number, max: number) => Math.random() * (max - min) + min

class Pixel {
  private size = 0
  private counter = 0
  private shimmering = false
  private shrinking = false
  private readonly sizeStep = Math.random() * 0.4 * RATE
  private readonly maxSize = rand(MIN_SIZE, 2)
  private readonly counterStep: number
  private readonly x: number
  private readonly y: number
  readonly color: string
  private readonly speed: number
  private readonly delay: number

  constructor(x: number, y: number, color: string, speed: number, delay: number, counterStep: number) {
    this.x = x
    this.y = y
    this.color = color
    this.speed = rand(0.1, 0.9) * speed
    this.delay = delay
    this.counterStep = (Math.random() * 4 + counterStep) * RATE
  }

  /** Advances one frame. Returns false once the pixel has fully faded out. */
  step(ctx: CanvasRenderingContext2D, mode: Mode): boolean {
    if (mode === "disappear") {
      this.shimmering = false
      this.counter = 0
      if (this.size <= 0) return false
      this.size = Math.max(0, this.size - 0.1 * RATE)
    } else if (this.counter <= this.delay) {
      this.counter += this.counterStep
      return true
    } else {
      if (this.size >= this.maxSize) this.shimmering = true
      if (!this.shimmering) {
        this.size += this.sizeStep
      } else {
        if (this.size >= this.maxSize) this.shrinking = true
        else if (this.size <= MIN_SIZE) this.shrinking = false
        this.size += this.shrinking ? -this.speed : this.speed
      }
    }
    const offset = 1 - this.size / 2
    ctx.fillRect(this.x + offset, this.y + offset, this.size, this.size)
    return true
  }
}

/** Grid of pixels that ripples out from the center while the parent card is hovered. */
function PixelCanvas({ colors }: { colors: string[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const card = canvas?.parentElement
    const ctx = canvas?.getContext("2d")
    if (!canvas || !card || !ctx) return
    // A tap would start the ripple and leave it running, so touch screens keep the resting state.
    if (!window.matchMedia("(hover: hover)").matches) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let pixels: Pixel[] = []
    let raf = 0
    let last = 0

    const build = () => {
      const w = (canvas.width = card.clientWidth)
      const h = (canvas.height = card.clientHeight)
      pixels = []
      for (let x = 0; x < w; x += GAP) {
        for (let y = 0; y < h; y += GAP) {
          const color = colors[Math.floor(Math.random() * colors.length)]
          const delay = reduced ? 0 : Math.hypot(x - w / 2, y - h / 2)
          pixels.push(new Pixel(x, y, color, reduced ? 0 : SPEED, delay, (w + h) * 0.01))
        }
      }
      // Changing fillStyle is the slow part of drawing, so pixels of one color are drawn together.
      pixels.sort((a, b) => a.color.localeCompare(b.color))
    }

    const run = (mode: Mode) => {
      cancelAnimationFrame(raf)
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop)
        if (now - last < FRAME_MS - 1) return
        // Carry the remainder over, so 90Hz and 144Hz screens also average 60 steps a second.
        last = now - ((now - last) % FRAME_MS)
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        let active = false
        let color = ""
        for (const pixel of pixels) {
          if (pixel.color !== color) ctx.fillStyle = color = pixel.color
          active = pixel.step(ctx, mode) || active
        }
        if (!active) cancelAnimationFrame(raf)
      }
      raf = requestAnimationFrame(loop)
    }

    const enter = () => {
      if (canvas.width !== card.clientWidth || canvas.height !== card.clientHeight || !pixels.length) build()
      run("appear")
    }
    const leave = () => run("disappear")
    card.addEventListener("mouseenter", enter)
    card.addEventListener("mouseleave", leave)
    return () => {
      cancelAnimationFrame(raf)
      card.removeEventListener("mouseenter", enter)
      card.removeEventListener("mouseleave", leave)
    }
  }, [colors])

  return <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-hidden="true" />
}

function LogoCard({ logo, stagger }: { logo: ClientLogoSlot; stagger: string }) {
  const { name, logoSrc, monoSrc, logoHeight, pixelColors } = logo
  const imgClass = "col-start-1 row-start-1 h-full w-auto max-w-full object-contain transition-opacity duration-300"

  return (
    <li
      data-sgr-stagger={stagger}
      className={cn(
        "group relative isolate grid select-none place-items-center overflow-hidden bg-black",
        // The line is drawn by each tile, not by the grid behind it, so it fades in with the tile.
        "shadow-[0_0_0_1px_#242424] transition-shadow duration-300 hover:z-[2]",
        "hover:shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--brand)_25%,transparent),0_0_0_1px_color-mix(in_srgb,var(--brand)_40%,transparent)]",
      )}
      style={{ "--brand": pixelColors[0] } as CSSProperties}
    >
      <PixelCanvas colors={pixelColors} />
      {logoSrc ? (
        <span
          className="relative z-[1] grid max-w-[65%] grid-rows-[100%] place-items-center transition-transform duration-300 group-hover:scale-[1.06]"
          style={{ height: `min(${logoHeight}px, 7dvh)` }}
        >
          <img
            src={monoSrc ?? logoSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn(imgClass, "opacity-50 brightness-0 invert group-hover:opacity-0")}
          />
          <img
            src={logoSrc}
            alt={name}
            loading="lazy"
            decoding="async"
            className={cn(imgClass, "opacity-0 group-hover:opacity-100")}
          />
        </span>
      ) : (
        <span className="relative z-[1] px-3 text-center text-[17px] font-semibold leading-tight tracking-[-0.03em] text-white/50 transition duration-300 group-hover:scale-[1.06] group-hover:text-[var(--brand)] md:text-[19px]">
          {name}
        </span>
      )}
    </li>
  )
}

/** Twelve client tiles around a 2x2 heading block. The tiles flow around the block on their own. */
export function PixelLogoGrid({
  logos,
  badge,
  heading,
  headingId,
}: {
  logos: ClientLogoSlot[]
  badge: string
  heading: string
  headingId: string
}) {
  return (
    // Rows shrink on short screens because the reveal stage clips anything taller than the viewport.
    <div className="mx-auto grid w-full max-w-[1160px] auto-rows-[min(76px,calc((100dvh-104px)/8))] grid-cols-2 gap-px md:auto-rows-[min(112px,calc((100dvh-172px)/4))] md:grid-cols-4">
      <div
        data-sgr-stagger="0"
        className="col-span-2 row-span-2 flex flex-col items-center justify-center gap-5 bg-black shadow-[0_0_0_1px_#242424] md:col-start-2 md:row-start-2"
      >
        <span className="rounded-full border border-[#2e2e2e] px-3 py-1 text-sm font-medium text-white/60">{badge}</span>
        <h2
          id={headingId}
          className="max-w-[516px] px-4 text-center text-2xl font-semibold leading-tight tracking-tight text-white md:text-3xl"
        >
          {heading}
        </h2>
      </div>
      <ul className="contents">
        {logos.map((logo, index) => (
          <LogoCard key={logo.id} logo={logo} stagger={(0.4 + index * 0.25).toFixed(2)} />
        ))}
      </ul>
    </div>
  )
}
