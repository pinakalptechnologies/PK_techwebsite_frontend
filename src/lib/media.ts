type Listener = (matches: boolean) => void

type MediaSlot = {
  mql: MediaQueryList | null
  listeners: Set<Listener>
  onChange: ((event: MediaQueryListEvent) => void) | null
}

const slots = new Map<string, MediaSlot>()
const decodedImages = new Map<string, Promise<void>>()

function getSlot(query: string): MediaSlot {
  let slot = slots.get(query)
  if (slot) return slot
  const mql = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query) : null
  slot = { mql, listeners: new Set(), onChange: null }
  slots.set(query, slot)
  return slot
}

export function matchesMedia(query: string): boolean {
  return getSlot(query).mql?.matches ?? false
}

export function subscribeMedia(query: string, listener: Listener): () => void {
  const slot = getSlot(query)
  if (!slot.mql) return () => {}
  if (!slot.onChange) {
    slot.onChange = (event) => {
      for (const fn of slot.listeners) fn(event.matches)
    }
    slot.mql.addEventListener("change", slot.onChange)
  }
  slot.listeners.add(listener)
  return () => {
    slot.listeners.delete(listener)
    if (slot.listeners.size === 0 && slot.onChange && slot.mql) {
      slot.mql.removeEventListener("change", slot.onChange)
      slot.onChange = null
    }
  }
}

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"
export const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)"
export const TOUCH_HOVER_NONE_QUERY = "(hover: none)"

export const prefersReducedMotion = () => matchesMedia(REDUCED_MOTION_QUERY)
export const hasFinePointer = () => matchesMedia(FINE_POINTER_QUERY)
export const isTouchHoverNone = () => matchesMedia(TOUCH_HOVER_NONE_QUERY)

export const subscribeReducedMotion = (listener: Listener) => subscribeMedia(REDUCED_MOTION_QUERY, listener)
export const subscribeFinePointer = (listener: Listener) => subscribeMedia(FINE_POINTER_QUERY, listener)
export const subscribeTouchHoverNone = (listener: Listener) => subscribeMedia(TOUCH_HOVER_NONE_QUERY, listener)

let cachedSoftwareGpu: boolean | null = null

/** Detect software/SwiftShader WebGL renderers once so DPR stays clamped to 1x. */
export function isSoftwareGpu(gl?: WebGL2RenderingContext | WebGLRenderingContext | null): boolean {
  if (cachedSoftwareGpu !== null) return cachedSoftwareGpu
  if (!gl) return false
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info")
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? "") : String(gl.getParameter(gl.RENDERER) ?? "")
    cachedSoftwareGpu = /swiftshader|llvmpipe|software|warp|basic render/i.test(renderer)
    return cachedSoftwareGpu
  } catch {
    return false
  }
}

/** Shared DPR cap for WebGL surfaces: 1x on low-core, low-RAM, or software GPUs. */
export function getMaxDpr(defaultMax = 1.5, gl?: WebGL2RenderingContext | WebGLRenderingContext | null): number {
  if (typeof navigator === "undefined") return defaultMax
  const nav = navigator as Navigator & { deviceMemory?: number }
  const lowCores = typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4
  const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4
  return lowCores || lowMem || isSoftwareGpu(gl) ? 1 : defaultMax
}

/** Fetch and decode an image URL once into the browser cache. Skips when Data Saver is enabled. */
export function preloadAndDecodeImage(src: string | undefined): Promise<void> {
  if (!src || typeof Image === "undefined") return Promise.resolve()
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  if (connection?.saveData) return Promise.resolve()
  const existing = decodedImages.get(src)
  if (existing) return existing
  const promise = new Promise<void>((resolve) => {
    const img = new Image()
    img.decoding = "async"
    img.fetchPriority = "low"
    const done = () => resolve()
    img.onload = () => {
      if (typeof img.decode === "function") void img.decode().then(done, done)
      else done()
    }
    img.onerror = done
    img.src = src
  })
  decodedImages.set(src, promise)
  return promise
}
