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
    const dim = (node: HTMLElement | null) => {
      node?.style.setProperty("--spot-o", "0")
    }
    const onMove = (event: PointerEvent) => {
      const next = (event.target as Element | null)?.closest?.(HOST) as HTMLElement | null
      if (current !== next) dim(current)
      current = next
      if (!next) return
      const rect = next.getBoundingClientRect()
      next.style.setProperty("--spot-x", `${event.clientX - rect.left}px`)
      next.style.setProperty("--spot-y", `${event.clientY - rect.top}px`)
      next.style.setProperty("--spot-o", "0.55")
    }
    const clear = () => {
      dim(current)
      current = null
    }
    document.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", clear)
    return () => {
      document.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", clear)
      clear()
    }
  }, [])

  return null
}
