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
  label: string
  rect: { left: number; top: number; width: number; height: number }
  fontSize: string
  fontWeight: string
  letterSpacing: string
  lineHeight: string
  fontFamily: string
  ribbon: { left: number; top: number; width: number; height: number }
}

export const PILLAR_FLIGHT_EVENT = "pinakalp:pillar-flight"
export const PILLAR_ASSEMBLED_EVENT = "pinakalp:pillar-assembled"
export const PILLAR_FLIGHT_CANCEL_EVENT = "pinakalp:pillar-flight-cancel"

let pendingAssembly = false

export function markPillarAssembly() {
  pendingAssembly = true
}

export function peekPillarAssembly() {
  return pendingAssembly
}

export function takePillarAssembly() {
  const value = pendingAssembly
  pendingAssembly = false
  return value
}

export function pillarThemeById(id: string) {
  return PILLAR_THEMES.find((theme) => theme.id === id) ?? PILLAR_THEMES[0]
}

export function pillarThemeByPath(pathname: string) {
  return PILLAR_THEMES.find((theme) => theme.path === pathname) ?? null
}
