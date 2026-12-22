import { useEffect } from "react"

const HOST = [
  ".spotlight-card",
  ".specular-card",
  ".featured-card",
  ".pillar-domain-card",
  ".pillar-domain-card-btn",
  ".pillar-glass-pill",
  ".pillar-secondary-pill",
  ".twin-pill-label",
  ".twin-pill-circle",
  ".deck-card",
  ".proof-subcard",
  ".client-cell",
].join(", ")

export function SpotlightField() {
  useEffect(() => {
    if (typeof window === "undefined") return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    if (!fine) return

    let current: HTMLElement | null = null
    let cachedRect: DOMRect | null = null
    let raf = 0
    let pendingEvent: { target: Element | null; clientX: number; clientY: number } | null = null

    const dim = (node: HTMLElement | null) => {
      node?.style.setProperty("--spot-o", "0")
    }

    const invalidateRect = () => {
      cachedRect = null
    }

    const flush = () => {
      raf = 0
      const e = pendingEvent
      pendingEvent = null
      if (!e) return
      const next = e.target?.closest?.(HOST) as HTMLElement | null
      if (current !== next) {
        dim(current)
        current = next
        cachedRect = null
      }
      if (!next) return
      if (!cachedRect) cachedRect = next.getBoundingClientRect()
      next.style.setProperty("--spot-x", `${e.clientX - cachedRect.left}px`)
      next.style.setProperty("--spot-y", `${e.clientY - cachedRect.top}px`)
      next.style.setProperty("--spot-o", "0.55")
    }

    const onMove = (event: PointerEvent) => {
      pendingEvent = {
        target: event.target as Element | null,
        clientX: event.clientX,
        clientY: event.clientY,
      }
      if (!raf) raf = window.requestAnimationFrame(flush)
    }

    const clear = () => {
      if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
      pendingEvent = null
      dim(current)
      current = null
      cachedRect = null
    }

    document.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", clear)
    window.addEventListener("scroll", invalidateRect, { passive: true })
    window.addEventListener("resize", invalidateRect, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      document.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", clear)
      window.removeEventListener("scroll", invalidateRect)
      window.removeEventListener("resize", invalidateRect)
      clear()
    }
  }, [])

  return null
}
