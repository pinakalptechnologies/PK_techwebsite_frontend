import { prefersReducedMotion } from "@/lib/media"

export const PILLAR_THEMES = [
  {
    id: "core",
    path: "/software",
    slug: "enterprise-core",
    label: "SOFTWARE.",
    number: "01",
    string: ["#F5F7FA", "#CBD5E1"] as const,
    accent: "#CBD5E1",
    glow: "rgba(203, 213, 225, 0.9)",
  },
  {
    id: "ai",
    path: "/ai",
    slug: "applied-ai-vision",
    label: "AI.",
    number: "02",
    string: ["#EF4444", "#3B82F6"] as const,
    accent: "#3B82F6",
    glow: "rgba(59, 130, 246, 0.9)",
  },
  {
    id: "data",
    path: "/data",
    slug: "data-scrapers-automation",
    label: "DATA.",
    number: "03",
    string: ["#EF4444", "#F87171"] as const,
    accent: "#EF4444",
    glow: "rgba(239, 68, 68, 0.9)",
  },
  {
    id: "security",
    path: "/security",
    slug: "security-cloud-web3",
    label: "SECURITY.",
    number: "04",
    string: ["#22C55E", "#10B981"] as const,
    accent: "#22C55E",
    glow: "rgba(34, 197, 94, 0.9)",
  },
] as const

export type PillarTheme = (typeof PILLAR_THEMES)[number]
export type PillarPageId = PillarTheme["id"]

export type PillarFlightDetail = {
  id: PillarPageId
  to: string
  direction?: "forward" | "reverse" | "home-return"
  label: string
  rect: { left: number; top: number; width: number; height: number }
  startScale: number
  startColor: string
  startTextShadow: string
  fontSize: string
  fontWeight: string
  letterSpacing: string
  lineHeight: string
  fontFamily: string
  ribbon: { left: number; top: number; width: number; height: number }
}

let flightActive = false

export function setFlightActive(active: boolean) {
  flightActive = active
}

export function triggerHomeReturn(pathname: string): boolean {
  if (typeof window === "undefined") return false
  // Swallow repeat clicks on brand/home links while any transition flight is active.
  if (flightActive) return true
  if (pathname === "/") return false
  if (prefersReducedMotion()) return false

  const page = pillarThemeByPath(pathname)
  const title = page ? document.querySelector<HTMLElement>(".pillar-page-title") : null

  if (page && title) {
    const rect = title.getBoundingClientRect()
    const cs = window.getComputedStyle(title)
    const naturalW = title.offsetWidth || rect.width
    const fontSizePx = Number.parseFloat(cs.fontSize) || 0
    const letterSpacing = cs.letterSpacing === "normal" ? `${-0.056 * fontSizePx}px` : cs.letterSpacing
    const detail: PillarFlightDetail = {
      id: page.id,
      to: "/",
      direction: "reverse",
      label: page.label,
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      startScale: naturalW > 0 ? rect.width / naturalW : 1,
      startColor: cs.color,
      startTextShadow: cs.textShadow,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      letterSpacing,
      lineHeight: cs.lineHeight,
      fontFamily: cs.fontFamily,
      ribbon: { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight },
    }
    flightActive = true
    window.dispatchEvent(new CustomEvent<PillarFlightDetail>(PILLAR_FLIGHT_EVENT, { detail }))
    return true
  }

  // Generic blur + fade-up return with left-to-right RGB ribbon sweep from any non-pillar page
  const detail: PillarFlightDetail = {
    id: "core",
    to: "/",
    direction: "home-return",
    label: "",
    rect: { left: 0, top: 0, width: 0, height: 0 },
    startScale: 1,
    startColor: "#fcfcfc",
    startTextShadow: "none",
    fontSize: "16px",
    fontWeight: "500",
    letterSpacing: "0px",
    lineHeight: "1",
    fontFamily: "inherit",
    ribbon: { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight },
  }
  flightActive = true
  window.dispatchEvent(new CustomEvent<PillarFlightDetail>(PILLAR_FLIGHT_EVENT, { detail }))
  return true
}

export const PILLAR_FLIGHT_EVENT = "pinakalp:pillar-flight"
export const PILLAR_ASSEMBLED_EVENT = "pinakalp:pillar-assembled"
export const PILLAR_FLIGHT_CANCEL_EVENT = "pinakalp:pillar-flight-cancel"

let pendingAssembly = false
let assemblySettled = false

export function markPillarAssembly() {
  pendingAssembly = true
  assemblySettled = false
}

export function peekPillarAssembly() {
  return pendingAssembly
}

export function takePillarAssembly() {
  const value = pendingAssembly
  pendingAssembly = false
  return value
}

export function settlePillarAssembly() {
  pendingAssembly = false
  assemblySettled = true
}

export function peekPillarAssemblySettled() {
  return assemblySettled
}

export function pillarThemeById(id: string) {
  return PILLAR_THEMES.find((theme) => theme.id === id) ?? PILLAR_THEMES[0]
}

export function pillarThemeByPath(pathname: string) {
  return PILLAR_THEMES.find((theme) => theme.path === pathname) ?? null
}
