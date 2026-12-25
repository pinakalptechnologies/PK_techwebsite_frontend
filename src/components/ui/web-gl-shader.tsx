"use client"

import { useEffect, useRef, useState } from "react"

import { enablePerfLite, getMaxDpr, isLowEndDevice, prefersReducedMotion, subscribeReducedMotion } from "@/lib/media"

export type RibbonFocus = "idle" | "ai" | "data" | "security"

const IDLE_DISTORTION = 0.05
const EASE_MS = 400
const MAX_DPR = 1.5

const GAIN: Record<RibbonFocus, [number, number, number]> = {
  idle: [1, 1, 1],
  ai: [0.2, 0.2, 1],
  data: [1, 0.2, 0.2],
  security: [0.2, 1, 0.2],
}

const VERTEX_SHADER = `#version 300 es
in vec3 position;
void main() {
  gl_Position = vec4(position, 1.0);
}
`

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float time;
uniform float xScale;
uniform float yScale;
uniform float distortion;
uniform vec3 gain;
out vec4 fragColor;

void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);

  float d = length(p) * distortion;

  float rx = p.x * (1.0 + d);
  float gx = p.x;
  float bx = p.x * (1.0 - d);

  float r = 0.05 / abs(p.y + sin((rx + time) * xScale) * yScale);
  float g = 0.05 / abs(p.y + sin((gx + time) * xScale) * yScale);
  float b = 0.05 / abs(p.y + sin((bx + time) * xScale) * yScale);

  fragColor = vec4(r * gain.r, g * gain.g, b * gain.b, 1.0);
}
`

let ribbonSweep = 1.0
let activeCanvas: HTMLCanvasElement | null = null
let glDriverWarm = false

function applySweepMask(canvas: HTMLCanvasElement | null, value: number) {
  if (!canvas) return
  if (value >= 0.999) {
    canvas.style.removeProperty("mask-image")
    canvas.style.removeProperty("-webkit-mask-image")
    return
  }
  const edgePct = (-0.18 + 1.36 * value) * 100
  const mask = `linear-gradient(to right, #000 ${(edgePct - 16).toFixed(2)}%, transparent ${(edgePct + 4).toFixed(2)}%)`
  canvas.style.maskImage = mask
  canvas.style.setProperty("-webkit-mask-image", mask)
}

export function setRibbonSweep(value: number) {
  ribbonSweep = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 1))
  applySweepMask(activeCanvas, ribbonSweep)
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function easeOut(amount: number) {
  const t = clamp01(amount)
  return 1 - (1 - t) * (1 - t) * (1 - t)
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

export function WebGLShader({
  focus,
  tighten,
}: {
  focus: RibbonFocus
  tighten: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [glReady, setGlReady] = useState(false)
  const focusRef = useRef(focus)
  const tightenRef = useRef(tighten)
  focusRef.current = focus
  tightenRef.current = tighten

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    activeCanvas = canvas
    applySweepMask(canvas, ribbonSweep)

    let cancelledInit = false
    let initRaf = 0
    let cleanupGl: (() => void) | null = null

    const boot = () => {
      if (cancelledInit) return
      const gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "default",
      })
      if (!gl || gl.isContextLost()) return
      glDriverWarm = true

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
      const program = gl.createProgram()
      if (!vs || !fs || !program) {
        if (vs) gl.deleteShader(vs)
        if (fs) gl.deleteShader(fs)
        if (program) gl.deleteProgram(program)
        return
      }

      gl.attachShader(program, vs)
      gl.attachShader(program, fs)
      gl.linkProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program)
        return
      }

      const vao = gl.createVertexArray()
      const vbo = gl.createBuffer()
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([
          -1, -1, 0, 1, -1, 0, -1, 1, 0,
          1, -1, 0, -1, 1, 0, 1, 1, 0,
        ]),
        gl.STATIC_DRAW,
      )
      const posLoc = gl.getAttribLocation(program, "position")
      gl.enableVertexAttribArray(posLoc)
      gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0)

      gl.useProgram(program)
      const locRes = gl.getUniformLocation(program, "resolution")
      const locTime = gl.getUniformLocation(program, "time")
      const locXScale = gl.getUniformLocation(program, "xScale")
      const locYScale = gl.getUniformLocation(program, "yScale")
      const locDistortion = gl.getUniformLocation(program, "distortion")
      const locGain = gl.getUniformLocation(program, "gain")
      gl.uniform1f(locXScale, 1.0)
      gl.uniform1f(locYScale, 0.5)
      gl.clearColor(0, 0, 0, 1)

      const maxDpr = getMaxDpr(MAX_DPR, gl)

      let reduced = prefersReducedMotion()
      let time = 0
      let lastNow = 0
      let gain: [number, number, number] = [1, 1, 1]
      let gainFrom: [number, number, number] = [1, 1, 1]
      let gainTo: [number, number, number] = [1, 1, 1]
      let gainStart = 0
      let dist = IDLE_DISTORTION
      let distFrom = IDLE_DISTORTION
      let distTo = IDLE_DISTORTION
      let distStart = 0
      let appliedFocus: RibbonFocus = "idle"
      let appliedTighten = false
      let raf = 0
      let disposed = false
      let inView = true
      let lost = false

      const handleResize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
        const parent = canvas.parentElement
        const cssW = parent?.clientWidth || window.innerWidth
        const cssH = parent?.clientHeight || window.innerHeight
        const width = Math.max(1, Math.round(cssW * dpr))
        const height = Math.max(1, Math.round(cssH * dpr))
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width
          canvas.height = height
        }
        gl.viewport(0, 0, width, height)
        gl.uniform2f(locRes, width, height)
      }

      const draw = (now: number) => {
        if (disposed || lost) return
        const dt = lastNow ? Math.min(0.05, Math.max(0, (now - lastNow) / 1000)) : 1 / 60
        lastNow = now
        // Preserve original 60fps pace (+0.01 per 16.67ms frame) regardless of monitor refresh rate.
        time += dt * 0.6

        const nextFocus = focusRef.current
        const nextTighten = tightenRef.current
        const nextGain = GAIN[nextFocus]
        const nextDist = nextTighten ? 0 : IDLE_DISTORTION

        if (reduced) {
          gain = [nextGain[0], nextGain[1], nextGain[2]]
          dist = nextDist
        } else {
          if (nextFocus !== appliedFocus) {
            gainFrom = [gain[0], gain[1], gain[2]]
            gainTo = [nextGain[0], nextGain[1], nextGain[2]]
            gainStart = now
            appliedFocus = nextFocus
          }
          if (nextTighten !== appliedTighten) {
            distFrom = dist
            distTo = nextDist
            distStart = now
            appliedTighten = nextTighten
          }
          const gainT = easeOut((now - gainStart) / EASE_MS)
          const distT = easeOut((now - distStart) / EASE_MS)
          gain = [
            gainFrom[0] + (gainTo[0] - gainFrom[0]) * gainT,
            gainFrom[1] + (gainTo[1] - gainFrom[1]) * gainT,
            gainFrom[2] + (gainTo[2] - gainFrom[2]) * gainT,
          ]
          dist = distFrom + (distTo - distFrom) * distT
        }

        gl.uniform1f(locTime, time)
        gl.uniform1f(locDistortion, dist)
        gl.uniform3f(locGain, gain[0], gain[1], gain[2])
        gl.drawArrays(gl.TRIANGLES, 0, 6)
      }

      const shouldRun = () =>
        !disposed && !lost && inView && document.visibilityState === "visible"

      const animate = (now: number) => {
        raf = 0
        if (!shouldRun()) return
        draw(now)
        raf = requestAnimationFrame(animate)
      }

      const syncLoop = () => {
        if (shouldRun()) {
          if (!raf) {
            lastNow = 0
            raf = requestAnimationFrame(animate)
          }
        } else if (raf) {
          cancelAnimationFrame(raf)
          raf = 0
        }
      }

      const offMotion = subscribeReducedMotion((matches) => {
        reduced = matches
      })

      const onLost = (event: Event) => {
        event.preventDefault()
        lost = true
        if (raf) {
          cancelAnimationFrame(raf)
          raf = 0
        }
      }

      const observer =
        typeof IntersectionObserver !== "undefined"
          ? new IntersectionObserver((entries) => {
              inView = entries.some((entry) => entry.isIntersecting)
              syncLoop()
            })
          : null
      observer?.observe(canvas)

      const resizeObserver =
        canvas.parentElement && typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(handleResize)
          : null
      if (resizeObserver && canvas.parentElement) {
        resizeObserver.observe(canvas.parentElement)
      }

      handleResize()
      draw(performance.now())
      if (isLowEndDevice(gl)) enablePerfLite()
      setGlReady(true)
      syncLoop()
      window.addEventListener("resize", handleResize)
      document.addEventListener("visibilitychange", syncLoop)
      canvas.addEventListener("webglcontextlost", onLost)

      cleanupGl = () => {
        disposed = true
        if (raf) cancelAnimationFrame(raf)
        observer?.disconnect()
        resizeObserver?.disconnect()
        window.removeEventListener("resize", handleResize)
        document.removeEventListener("visibilitychange", syncLoop)
        offMotion()
        canvas.removeEventListener("webglcontextlost", onLost)
        gl.deleteBuffer(vbo)
        gl.deleteVertexArray(vao)
        gl.deleteProgram(program)
      }
    }

    // Yield one paint frame on the very first cold WebGL2 init so the hero headline paints before driver spin-up.
    // On return visits (driver already warm), boot synchronously for zero delay.
    if (glDriverWarm) {
      boot()
    } else {
      initRaf = window.requestAnimationFrame(boot)
    }

    return () => {
      cancelledInit = true
      if (initRaf) window.cancelAnimationFrame(initRaf)
      if (activeCanvas === canvas) activeCanvas = null
      cleanupGl?.()
    }
  }, [])

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
      <div className={glReady ? "hero-ribbon-poster is-ready" : "hero-ribbon-poster"} />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />
    </div>
  )
}
