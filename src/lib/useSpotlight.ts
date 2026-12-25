import { useEffect, type RefObject } from "react"

import { hasFinePointer } from "@/lib/media"

/** Tight cursor-origin border spotlight glow across matching cards inside rootRef. */
export function useSpotlight(
  rootRef: RefObject<HTMLElement | null>,
  selector: string,
  radius = 150,
  dep?: string | null,
) {
  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof window === "undefined" || !hasFinePointer()) return

    const cards = Array.from(root.querySelectorAll<HTMLElement>(selector))
    if (cards.length === 0) return

    let raf = 0
    let lastX = -9999
    let lastY = -9999
    let rects: DOMRect[] | null = null

    const invalidateRects = () => {
      rects = null
    }

    const update = () => {
      raf = 0
      if (!rects) rects = cards.map((card) => card.getBoundingClientRect())
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i]
        const rect = rects[i]
        const dx = Math.max(rect.left - lastX, 0, lastX - rect.right)
        const dy = Math.max(rect.top - lastY, 0, lastY - rect.bottom)
        const dist = Math.hypot(dx, dy)
        if (dist <= radius) {
          const proximity = 1 - dist / radius
          card.style.setProperty("--spot-x", `${(lastX - rect.left).toFixed(1)}px`)
          card.style.setProperty("--spot-y", `${(lastY - rect.top).toFixed(1)}px`)
          card.style.setProperty("--spot-o", proximity.toFixed(3))
        } else {
          card.style.setProperty("--spot-o", "0")
        }
      }
    }

    const onMove = (event: PointerEvent) => {
      lastX = event.clientX
      lastY = event.clientY
      if (!raf) raf = window.requestAnimationFrame(update)
    }

    const clear = () => {
      if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
      lastX = -9999
      lastY = -9999
      rects = null
      for (const card of cards) {
        card.style.setProperty("--spot-o", "0")
      }
    }

    root.addEventListener("pointermove", onMove, { passive: true })
    root.addEventListener("pointerleave", clear)
    window.addEventListener("scroll", invalidateRects, { passive: true })
    window.addEventListener("resize", invalidateRects, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", clear)
      window.removeEventListener("scroll", invalidateRects)
      window.removeEventListener("resize", invalidateRects)
    }
  }, [rootRef, selector, radius, dep])
}
