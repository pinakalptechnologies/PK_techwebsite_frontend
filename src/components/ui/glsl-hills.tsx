import { useEffect, useRef } from "react"

import { getMaxDpr, prefersReducedMotion, subscribeReducedMotion } from "@/lib/media"

export type GLSLHillsProps = {
  width?: string
  height?: string
  cameraZ?: number
  planeSize?: number
  speed?: number
  className?: string
}

const VERTEX_SHADER = `
  #define GLSLIFY 1
  attribute vec3 position;
  uniform mat4 projectionMatrix;
  uniform mat4 modelViewMatrix;
  uniform float time;
  varying vec3 vPosition;

  mat4 rotateMatrixX(float radian) {
    return mat4(
      1.0, 0.0, 0.0, 0.0,
      0.0, cos(radian), -sin(radian), 0.0,
      0.0, sin(radian), cos(radian), 0.0,
      0.0, 0.0, 0.0, 1.0
    );
  }

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  vec3 fade(vec3 t) { return t*t*t*(t*(t*6.0-15.0)+10.0); }

  float cnoise(vec3 P) {
    vec3 Pi0 = floor(P);
    vec3 Pi1 = Pi0 + vec3(1.0);
    Pi0 = mod289(Pi0);
    Pi1 = mod289(Pi1);
    vec3 Pf0 = fract(P);
    vec3 Pf1 = Pf0 - vec3(1.0);
    vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
    vec4 iy = vec4(Pi0.yy, Pi1.yy);
    vec4 iz0 = Pi0.zzzz;
    vec4 iz1 = Pi1.zzzz;

    vec4 ixy = permute(permute(ix) + iy);
    vec4 ixy0 = permute(ixy + iz0);
    vec4 ixy1 = permute(ixy + iz1);

    vec4 gx0 = ixy0 * (1.0 / 7.0);
    vec4 gy0 = fract(floor(gx0) * (1.0 / 7.0)) - 0.5;
    gx0 = fract(gx0);
    vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
    vec4 sz0 = step(gz0, vec4(0.0));
    gx0 -= sz0 * (step(0.0, gx0) - 0.5);
    gy0 -= sz0 * (step(0.0, gy0) - 0.5);

    vec4 gx1 = ixy1 * (1.0 / 7.0);
    vec4 gy1 = fract(floor(gx1) * (1.0 / 7.0)) - 0.5;
    gx1 = fract(gx1);
    vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
    vec4 sz1 = step(gz1, vec4(0.0));
    gx1 -= sz1 * (step(0.0, gx1) - 0.5);
    gy1 -= sz1 * (step(0.0, gy1) - 0.5);

    vec3 g000 = vec3(gx0.x,gy0.x,gz0.x);
    vec3 g100 = vec3(gx0.y,gy0.y,gz0.y);
    vec3 g010 = vec3(gx0.z,gy0.z,gz0.z);
    vec3 g110 = vec3(gx0.w,gy0.w,gz0.w);
    vec3 g001 = vec3(gx1.x,gy1.x,gz1.x);
    vec3 g101 = vec3(gx1.y,gy1.y,gz1.y);
    vec3 g011 = vec3(gx1.z,gy1.z,gz1.z);
    vec3 g111 = vec3(gx1.w,gy1.w,gz1.w);

    vec4 norm0 = taylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
    g000 *= norm0.x;
    g010 *= norm0.y;
    g100 *= norm0.z;
    g110 *= norm0.w;
    vec4 norm1 = taylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
    g001 *= norm1.x;
    g011 *= norm1.y;
    g101 *= norm1.z;
    g111 *= norm1.w;

    float n000 = dot(g000, Pf0);
    float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
    float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
    float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
    float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
    float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
    float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
    float n111 = dot(g111, Pf1);

    vec3 fade_xyz = fade(Pf0);
    vec4 n_z = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), fade_xyz.z);
    vec2 n_yz = mix(n_z.xy, n_z.zw, fade_xyz.y);
    float n_xyz = mix(n_yz.x, n_yz.y, fade_xyz.x);
    return 2.2 * n_xyz;
  }

  void main(void) {
    vec3 updatePosition = (rotateMatrixX(radians(90.0)) * vec4(position, 1.0)).xyz;
    float sin1 = sin(radians(updatePosition.x / 128.0 * 90.0));
    vec3 noisePosition = updatePosition + vec3(0.0, 0.0, time * -30.0);
    float noise1 = cnoise(noisePosition * 0.08);
    float noise2 = cnoise(noisePosition * 0.06);
    float noise3 = cnoise(noisePosition * 0.4);
    vec3 lastPosition = updatePosition + vec3(0.0,
      noise1 * sin1 * 8.0
      + noise2 * sin1 * 8.0
      + noise3 * (abs(sin1) * 2.0 + 0.5)
      + pow(sin1, 2.0) * 40.0, 0.0);

    vPosition = lastPosition;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(lastPosition, 1.0);
  }
`

const FRAGMENT_SHADER = `
  precision highp float;
  #define GLSLIFY 1
  varying vec3 vPosition;

  void main(void) {
    float opacity = (96.0 - length(vPosition)) / 256.0 * 0.6;
    vec3 color = vec3(0.6);
    gl_FragColor = vec4(color, opacity);
  }
`

function buildPlaneGeometry(size: number, segments: number) {
  const seg = Math.max(1, Math.floor(segments))
  const grid = seg + 1
  const positions = new Float32Array(grid * grid * 3)
  const indices = new Uint32Array(seg * seg * 6)
  const half = size * 0.5

  let p = 0
  for (let iy = 0; iy < grid; iy++) {
    const y = half - (iy / seg) * size
    for (let ix = 0; ix < grid; ix++) {
      positions[p++] = (ix / seg) * size - half
      positions[p++] = y
      positions[p++] = 0
    }
  }

  let k = 0
  for (let iy = 0; iy < seg; iy++) {
    for (let ix = 0; ix < seg; ix++) {
      const a = iy * grid + ix
      const b = (iy + 1) * grid + ix
      const c = (iy + 1) * grid + ix + 1
      const d = iy * grid + ix + 1
      indices[k++] = a
      indices[k++] = b
      indices[k++] = d
      indices[k++] = b
      indices[k++] = c
      indices[k++] = d
    }
  }

  return { positions, indices }
}

function makePerspective(fovDeg: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan((fovDeg * Math.PI) / 360)
  const nf = 1 / (near - far)
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ])
}

function makeLookAt(
  ex: number, ey: number, ez: number,
  tx: number, ty: number, tz: number,
): Float32Array {
  let zx = ex - tx
  let zy = ey - ty
  let zz = ez - tz
  const zLen = Math.hypot(zx, zy, zz) || 1
  zx /= zLen
  zy /= zLen
  zz /= zLen

  // Up = (0, 1, 0), xAxis = normalize(up x zAxis)
  let xx = zz
  let xy = 0
  let xz = -zx
  const xLen = Math.hypot(xx, xy, xz) || 1
  xx /= xLen
  xy /= xLen
  xz /= xLen

  // yAxis = zAxis x xAxis
  const yx = zy * xz - zz * xy
  const yy = zz * xx - zx * xz
  const yz = zx * xy - zy * xx

  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * ex + xy * ey + xz * ez),
    -(yx * ex + yy * ey + yz * ez),
    -(zx * ex + zy * ey + zz * ez),
    1,
  ])
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type)
  if (!s) return null
  gl.shaderSource(s, src)
  gl.compileShader(s)
  return s
}

export function GLSLHills({
  width = "100%",
  height = "100%",
  cameraZ = 125,
  planeSize = 256,
  speed = 0.5,
  className,
}: GLSLHillsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "default",
    })
    if (!gl || gl.isContextLost()) return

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

    const parallelExt = gl.getExtension("KHR_parallel_shader_compile") as {
      COMPLETION_STATUS_KHR: number
    } | null

    const { positions, indices } = buildPlaneGeometry(planeSize, planeSize)
    const vao = gl.createVertexArray()
    const vbo = gl.createBuffer()
    const ibo = gl.createBuffer()

    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)

    const indexCount = indices.length
    const maxDpr = getMaxDpr(1.5, gl)
    const viewMatrix = makeLookAt(0, 16, cameraZ, 0, 28, 0)

    let locProj: WebGLUniformLocation | null = null
    let locMV: WebGLUniformLocation | null = null
    let locTime: WebGLUniformLocation | null = null
    let projMatrix = makePerspective(45, 1, 1, 10000)

    let reduced = prefersReducedMotion()
    let time = 0
    let lastNow = 0
    let raf = 0
    let checkRaf = 0
    let disposed = false
    let inView = true
    let compiled = false
    let lost = false

    const resize = () => {
      if (disposed || lost) return
      const rect = container.getBoundingClientRect()
      const cssW = Math.max(1, Math.round(rect.width || window.innerWidth))
      const cssH = Math.max(1, Math.round(rect.height || window.innerHeight))
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
      const w = Math.max(1, Math.round(cssW * dpr))
      const h = Math.max(1, Math.round(cssH * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      projMatrix = makePerspective(45, cssW / cssH, 1, 10000)
      gl.viewport(0, 0, w, h)
      if (compiled && locProj) {
        gl.useProgram(program)
        gl.uniformMatrix4fv(locProj, false, projMatrix)
      }
    }

    const render = (now: number) => {
      if (disposed || lost || !compiled) return
      const dt = lastNow ? Math.min(0.05, Math.max(0, (now - lastNow) / 1000)) : 0
      lastNow = now
      time += dt * speed
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.uniform1f(locTime, time)
      gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0)
    }

    const shouldRun = () =>
      compiled && !disposed && !lost && !reduced && inView && document.visibilityState === "visible"

    const renderLoop = (now: number) => {
      raf = 0
      if (!shouldRun()) return
      render(now)
      raf = requestAnimationFrame(renderLoop)
    }

    const syncLoop = () => {
      if (shouldRun()) {
        if (!raf) {
          lastNow = 0
          raf = requestAnimationFrame(renderLoop)
        }
      } else if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const finishLink = () => {
      if (disposed || lost) return
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
      const posLoc = gl.getAttribLocation(program, "position")
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.enableVertexAttribArray(posLoc)
      gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0)

      locProj = gl.getUniformLocation(program, "projectionMatrix")
      locMV = gl.getUniformLocation(program, "modelViewMatrix")
      locTime = gl.getUniformLocation(program, "time")

      gl.useProgram(program)
      gl.uniformMatrix4fv(locMV, false, viewMatrix)
      gl.uniformMatrix4fv(locProj, false, projMatrix)
      gl.clearColor(0, 0, 0, 0)
      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.CULL_FACE)
      gl.enable(gl.BLEND)
      // Match Three.js NormalBlending so premultipliedAlpha output satisfies rgb <= a.
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

      compiled = true
      render(performance.now())
      syncLoop()
    }

    const waitCompile = () => {
      checkRaf = 0
      if (disposed || lost) return
      if (parallelExt && !gl.getProgramParameter(program, parallelExt.COMPLETION_STATUS_KHR)) {
        checkRaf = requestAnimationFrame(waitCompile)
        return
      }
      finishLink()
    }

    const offMotion = subscribeReducedMotion((matches) => {
      reduced = matches
      syncLoop()
    })

    const onLost = (event: Event) => {
      event.preventDefault()
      lost = true
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
      if (checkRaf) {
        cancelAnimationFrame(checkRaf)
        checkRaf = 0
      }
    }

    resize()
    window.addEventListener("resize", resize)
    document.addEventListener("visibilitychange", syncLoop)
    canvas.addEventListener("webglcontextlost", onLost)

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null
    observer?.observe(container)

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((entries) => {
            inView = entries.some((entry) => entry.isIntersecting)
            syncLoop()
          })
        : null
    io?.observe(container)

    // Poll KHR_parallel_shader_compile so mounting /request never stalls on shader link.
    if (parallelExt) {
      checkRaf = requestAnimationFrame(waitCompile)
    } else {
      finishLink()
    }

    return () => {
      disposed = true
      if (raf) cancelAnimationFrame(raf)
      if (checkRaf) cancelAnimationFrame(checkRaf)
      observer?.disconnect()
      io?.disconnect()
      offMotion()
      document.removeEventListener("visibilitychange", syncLoop)
      window.removeEventListener("resize", resize)
      canvas.removeEventListener("webglcontextlost", onLost)
      gl.deleteBuffer(vbo)
      gl.deleteBuffer(ibo)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    }
  }, [cameraZ, planeSize, speed])

  return (
    <div
      ref={containerRef}
      className={className}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width,
        height,
        pointerEvents: "none",
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          width: "100%",
          height: "100%",
          zIndex: 0,
          display: "block",
        }}
      />
    </div>
  )
}
