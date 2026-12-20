import { useEffect, useRef } from "react"

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

const VERT_SRC = `
precision highp float;

attribute vec4 aVertex; // x: worldX, y: static worldY, z: base zOffset, w: 1.0 = line/crest, 0.0 = skirt bottom

uniform float uTime;
uniform float uSpeed;
uniform float uZNear;
uniform float uZSpan;
uniform float uWidth;
uniform float uHeight;
uniform float uFovPx;
uniform float uCamY;
uniform float uHorizonY;
uniform float uIsLine;

varying float vDepthAlpha;
varying float vSkirtV;
varying float vIsLine;

float smoothstepCustom(float e0, float e1, float x) {
  float t = clamp((x - e0) / (e1 - e0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

void main() {
  // Pure rigid Z translation — static pre-generated peaks never morph or move sideways
  float travel = uTime * uSpeed;
  float wrapped = mod(aVertex.z - travel, uZSpan);
  float z = uZNear + wrapped;
  float depthT = wrapped / uZSpan;

  float farFade = 1.0 - smoothstepCustom(0.48, 0.98, depthT);
  float nearFade = smoothstepCustom(0.0, 0.11, depthT);
  vDepthAlpha = farFade * nearFade;
  vSkirtV = aVertex.w;
  vIsLine = uIsLine;

  float invZ = uFovPx / z;
  float sx = uWidth * 0.5 + aVertex.x * invZ;
  float syTop = uHorizonY - (aVertex.y - uCamY) * invZ;
  // Occlusion skirt drops cleanly straight down below the contour line to hide distant lines
  float sy = uIsLine > 0.5 ? syTop : mix(uHeight + 4.0, syTop, aVertex.w);

  float ndcX = (sx / uWidth) * 2.0 - 1.0;
  float ndcY = 1.0 - (sy / uHeight) * 2.0;

  gl_Position = vec4(ndcX, ndcY, 0.0, 1.0);
}
`

const FRAG_SRC = `
precision mediump float;

varying float vDepthAlpha;
varying float vSkirtV;
varying float vIsLine;

void main() {
  if (vIsLine > 0.5) {
    // Crisp, razor-thin monochrome ash contour line (unbroken across center valley)
    float alpha = 0.30 * vDepthAlpha;
    gl_FragColor = vec4(0.80, 0.81, 0.84, alpha);
  } else {
    // Pure flat obsidian occlusion veil behind each line (no visible triangles or facets)
    float skirtAlpha = mix(0.88, 0.14, vSkirtV) * vDepthAlpha;
    gl_FragColor = vec4(0.031, 0.031, 0.033, skirtAlpha);
  }
}
`

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, src)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function buildStaticBuffers(seed: number) {
  const rng = mulberry32(seed)
  // Keep exact same maximum canyon wall height & angle as before
  const valleyWidth = 6.4 + rng() * 1.1
  const hillHeight = 3.05 + rng() * 0.55
  const roughness = 0.72 + rng() * 0.16
  // Keep exact confirmed forward speed range
  const speed = 1.55 + rng() * 0.65

  // More lines (58 -> 96) and ~25% more corners (132 -> 166)
  const ROWS = 96
  const SEGS = 166
  const Z_NEAR = 3.4
  const Z_FAR = 38.0
  const Z_SPAN = Z_FAR - Z_NEAR
  const Z_STEP = Z_SPAN / ROWS
  const X_HALF = 21.0

  // Periodic noise along Z so pre-generated terrain slab loops seamlessly forever
  const GRID_X = 72
  const GRID_Z = 36
  const noiseTable = new Float32Array(GRID_X * GRID_Z)
  for (let i = 0; i < noiseTable.length; i++) noiseTable[i] = rng()

  const samplePeriodicNoise = (x: number, zNorm: number): number => {
    const fx = ((x % GRID_X) + GRID_X) % GRID_X
    const fz = (((zNorm % 1) + 1) % 1) * GRID_Z
    const ix = Math.floor(fx)
    const iz = Math.floor(fz)
    const tx = fx - ix
    const tz = fz - iz
    const sx = tx * tx * (3 - 2 * tx)
    const sz = tz * tz * (3 - 2 * tz)

    const x0 = ix % GRID_X
    const x1 = (ix + 1) % GRID_X
    const z0 = iz % GRID_Z
    const z1 = (iz + 1) % GRID_Z

    const a = noiseTable[z0 * GRID_X + x0]
    const b = noiseTable[z0 * GRID_X + x1]
    const c = noiseTable[z1 * GRID_X + x0]
    const d = noiseTable[z1 * GRID_X + x1]

    const top = a + (b - a) * sx
    const bot = c + (d - c) * sx
    return top + (bot - top) * sz
  }

  // +25% horizontal ridge frequency for 25% more corners while keeping exact peak angle/height
  const sampleRidge = (wx: number, zNorm: number): number => {
    let sum = 0
    let amp = 0.56
    let freqX = 0.30
    let freqZ = 1
    let norm = 0
    for (let oct = 0; oct < 3; oct++) {
      const n = samplePeriodicNoise(wx * freqX + oct * 17.3 + 100, zNorm * freqZ + oct * 0.31)
      const r = Math.pow(1 - Math.abs(n * 2 - 1), 1.45)
      sum += (n * 0.42 + r * 0.58) * amp
      norm += amp
      freqX *= 2.02
      freqZ *= 2
      amp *= 0.46 * (0.9 + 0.16 * roughness)
    }
    return sum / norm
  }

  const lineVertsPerRow = SEGS + 1
  const skirtVertsPerRow = (SEGS + 1) * 2
  const lineData = new Float32Array(ROWS * lineVertsPerRow * 4)
  const skirtData = new Float32Array(ROWS * skirtVertsPerRow * 4)

  let lPtr = 0
  let sPtr = 0

  for (let r = 0; r < ROWS; r++) {
    const zNorm = r / ROWS
    const zOffset = zNorm * Z_SPAN

    for (let i = 0; i <= SEGS; i++) {
      const wx = ((i / SEGS) * 2 - 1) * X_HALF
      const nx = Math.abs(wx) / valleyWidth
      const centerMask = 1 - smoothstep(0.0, 0.45, nx)
      const flankMask = smoothstep(0.08, 0.85, nx)

      // Exact same U-shaped canyon bowl and max wall angle
      const bowl = Math.pow(Math.min(1.65, nx * 0.66), 1.52) * hillHeight
      const ridge = sampleRidge(wx, zNorm)
      const macro = samplePeriodicNoise(wx * 0.095 + 50, zNorm)

      const mountain = (ridge * 0.78 + macro * 0.28 - 0.34) * (1.75 + 1.85 * flankMask) * roughness
      const floorRipple = (ridge * 0.55 - 0.22) * 0.18 * centerMask
      const shoulder = smoothstep(0.78, 1.45, nx) * 0.55 * macro
      const wy = Math.max(-0.2, bowl + mountain * (0.16 + 0.88 * flankMask) + floorRipple + shoulder)

      // Continuous joined contour line vertex (no center gaps)
      lineData[lPtr++] = wx
      lineData[lPtr++] = wy
      lineData[lPtr++] = zOffset
      lineData[lPtr++] = 1.0

      // Occlusion veil skirt vertex pair (bottom then crest)
      skirtData[sPtr++] = wx
      skirtData[sPtr++] = wy
      skirtData[sPtr++] = zOffset
      skirtData[sPtr++] = 0.0

      skirtData[sPtr++] = wx
      skirtData[sPtr++] = wy
      skirtData[sPtr++] = zOffset
      skirtData[sPtr++] = 1.0
    }
  }

  return {
    lineData,
    skirtData,
    lineVertsPerRow,
    skirtVertsPerRow,
    ROWS,
    Z_NEAR,
    Z_SPAN,
    Z_STEP,
    speed,
  }
}

export function ValleyTerrainBg() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    })
    if (!gl) return

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC)
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC)
    if (!vert || !frag) {
      if (vert) gl.deleteShader(vert)
      if (frag) gl.deleteShader(frag)
      return
    }

    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vert)
    gl.attachShader(program, frag)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program)
      gl.deleteShader(vert)
      gl.deleteShader(frag)
      return
    }

    // Bake all static canyon lines once into GPU memory (zero per-frame CPU mesh work -> 120fps)
    const seed = Math.floor(Math.random() * 1_000_000) + 13
    const { lineData, skirtData, lineVertsPerRow, skirtVertsPerRow, ROWS, Z_NEAR, Z_SPAN, Z_STEP, speed } =
      buildStaticBuffers(seed)

    const lineBuffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, lineData, gl.STATIC_DRAW)

    const skirtBuffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, skirtBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, skirtData, gl.STATIC_DRAW)

    gl.useProgram(program)
    const aVertex = gl.getAttribLocation(program, "aVertex")
    gl.enableVertexAttribArray(aVertex)

    const uTime = gl.getUniformLocation(program, "uTime")
    const uSpeed = gl.getUniformLocation(program, "uSpeed")
    const uZNear = gl.getUniformLocation(program, "uZNear")
    const uZSpan = gl.getUniformLocation(program, "uZSpan")
    const uWidth = gl.getUniformLocation(program, "uWidth")
    const uHeight = gl.getUniformLocation(program, "uHeight")
    const uFovPx = gl.getUniformLocation(program, "uFovPx")
    const uCamY = gl.getUniformLocation(program, "uCamY")
    const uHorizonY = gl.getUniformLocation(program, "uHorizonY")
    const uIsLine = gl.getUniformLocation(program, "uIsLine")

    gl.uniform1f(uSpeed, speed)
    gl.uniform1f(uZNear, Z_NEAR)
    gl.uniform1f(uZSpan, Z_SPAN)
    gl.uniform1f(uCamY, 2.45)

    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0.031, 0.031, 0.033, 1.0)

    function resize() {
      if (!canvas || !gl) return
      const parent = canvas.parentElement
      const rect = parent ? parent.getBoundingClientRect() : null
      const w = Math.max(1, Math.round(rect ? rect.width : window.innerWidth))
      const h = Math.max(1, Math.round(rect ? rect.height : window.innerHeight))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform1f(uWidth, w)
      gl.uniform1f(uHeight, h)
      gl.uniform1f(uFovPx, Math.min(w, h * 1.65) * 0.72)
      gl.uniform1f(uHorizonY, h * 0.565)
    }

    resize()
    const observer =
      typeof ResizeObserver !== "undefined" && canvas.parentElement
        ? new ResizeObserver(() => resize())
        : null
    if (observer && canvas.parentElement) observer.observe(canvas.parentElement)
    window.addEventListener("resize", resize)

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const started = performance.now()
    let rafId = 0
    let disposed = false

    function render(now: number) {
      if (disposed || !gl) return
      const elapsed = reducedMotion ? 0 : (now - started) * 0.001
      const travel = elapsed * speed

      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(uTime, elapsed)

      // Exact O(ROWS) back-to-front draw order with zero sorting or allocations
      const modTravel = travel % Z_SPAN
      const startRow =
        modTravel === 0
          ? ROWS - 1
          : ((Math.floor(travel / Z_STEP) % ROWS) + ROWS) % ROWS

      for (let k = 0; k < ROWS; k++) {
        const r = (startRow - k + ROWS) % ROWS

        // 1. Flat dark obsidian occlusion skirt behind this line
        gl.bindBuffer(gl.ARRAY_BUFFER, skirtBuffer)
        gl.vertexAttribPointer(aVertex, 4, gl.FLOAT, false, 0, 0)
        gl.uniform1f(uIsLine, 0.0)
        gl.drawArrays(gl.TRIANGLE_STRIP, r * skirtVertsPerRow, skirtVertsPerRow)

        // 2. Razor-thin uninterrupted contour line joined seamlessly across the middle
        gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer)
        gl.vertexAttribPointer(aVertex, 4, gl.FLOAT, false, 0, 0)
        gl.uniform1f(uIsLine, 1.0)
        gl.drawArrays(gl.LINE_STRIP, r * lineVertsPerRow, lineVertsPerRow)
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render)
      }
    }

    rafId = window.requestAnimationFrame(render)

    return () => {
      disposed = true
      window.cancelAnimationFrame(rafId)
      observer?.disconnect()
      window.removeEventListener("resize", resize)
      gl.deleteBuffer(lineBuffer)
      gl.deleteBuffer(skirtBuffer)
      gl.deleteProgram(program)
      gl.deleteShader(vert)
      gl.deleteShader(frag)
    }
  }, [])

  return <canvas ref={canvasRef} className="request-valley-bg" aria-hidden="true" />
}
