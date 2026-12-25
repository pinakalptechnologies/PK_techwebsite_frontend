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

/** Detect low-core, low-RAM, or software WebGL devices once. */
export function isLowEndDevice(gl?: WebGL2RenderingContext | WebGLRenderingContext | null): boolean {
  if (typeof navigator === "undefined") return false
  const nav = navigator as Navigator & { deviceMemory?: number }
  const lowCores = typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4
  const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4
  return lowCores || lowMem || isSoftwareGpu(gl)
}

/** Shared DPR cap for WebGL surfaces: 1x on low-core, low-RAM, or software GPUs. */
export function getMaxDpr(defaultMax = 1.5, gl?: WebGL2RenderingContext | WebGLRenderingContext | null): number {
  return isLowEndDevice(gl) ? 1 : defaultMax
}

let perfLiteEnabled = false
let frameGuardStarted = false

export function isPerfLite(): boolean {
  return perfLiteEnabled
}

export function enablePerfLite(): void {
  if (perfLiteEnabled || typeof document === "undefined") return
  perfLiteEnabled = true
  const root = document.documentElement
  root.classList.add("perf-lite")
  root.classList.remove("supports-svg-backdrop")
}

/** Enable html.perf-lite immediately on weak hardware, or if 6 consecutive active frames exceed 25ms. */
export function initPerfLiteGuard(): () => void {
  if (typeof window === "undefined" || perfLiteEnabled) return () => {}
  if (isLowEndDevice()) {
    enablePerfLite()
    return () => {}
  }
  if (frameGuardStarted) return () => {}
  frameGuardStarted = true

  let raf = 0
  let last = 0
  let slowStreak = 0
  let activeUntil = 0
  let disposed = false

  const stopSampling = () => {
    if (raf) {
      window.cancelAnimationFrame(raf)
      raf = 0
    }
    last = 0
    slowStreak = 0
  }

  const tick = (now: number) => {
    raf = 0
    if (disposed || perfLiteEnabled) return
    if (last > 0) {
      const dt = now - last
      if (dt > 25 && dt < 250) {
        slowStreak++
        if (slowStreak >= 6) {
          enablePerfLite()
          cleanup()
          return
        }
      } else if (dt <= 25) {
        slowStreak = 0
      }
    }
    last = now
    if (now < activeUntil) {
      raf = window.requestAnimationFrame(tick)
    } else {
      last = 0
      slowStreak = 0
    }
  }

  const bump = () => {
    if (disposed || perfLiteEnabled || document.visibilityState !== "visible") return
    activeUntil = performance.now() + 900
    if (!raf) {
      last = 0
      raf = window.requestAnimationFrame(tick)
    }
  }

  const onVis = () => {
    if (document.visibilityState !== "visible") stopSampling()
  }

  const cleanup = () => {
    disposed = true
    stopSampling()
    frameGuardStarted = false
    window.removeEventListener("scroll", bump)
    window.removeEventListener("wheel", bump)
    window.removeEventListener("pointermove", bump)
    document.removeEventListener("visibilitychange", onVis)
  }

  window.addEventListener("scroll", bump, { passive: true })
  window.addEventListener("wheel", bump, { passive: true })
  window.addEventListener("pointermove", bump, { passive: true })
  document.addEventListener("visibilitychange", onVis)
  return cleanup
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
