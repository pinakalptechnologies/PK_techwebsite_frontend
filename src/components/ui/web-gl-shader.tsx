"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

export type RibbonFocus = "idle" | "ai" | "data" | "security"

const IDLE_DISTORTION = 0.05
const EASE_MS = 400

const GAIN: Record<RibbonFocus, [number, number, number]> = {
  idle: [1, 1, 1],
  ai: [0.2, 0.2, 1],
  data: [1, 0.2, 0.2],
  security: [0.2, 1, 0.2],
}

type ShaderUniforms = {
  resolution: { value: [number, number] }
  time: { value: number }
  xScale: { value: number }
  yScale: { value: number }
  distortion: { value: number }
  gain: { value: THREE.Vector3 }
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function easeOut(amount: number) {
  const t = clamp01(amount)
  return 1 - (1 - t) * (1 - t) * (1 - t)
}

export function WebGLShader({
  focus,
  tighten,
}: {
  focus: RibbonFocus
  tighten: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const focusRef = useRef(focus)
  const tightenRef = useRef(tighten)
  focusRef.current = focus
  tightenRef.current = tighten

  const sceneRef = useRef<{
    scene: THREE.Scene | null
    camera: THREE.OrthographicCamera | null
    renderer: THREE.WebGLRenderer | null
    mesh: THREE.Mesh | null
    uniforms: ShaderUniforms | null
    animationId: number | null
  }>({
    scene: null,
    camera: null,
    renderer: null,
    mesh: null,
    uniforms: null,
    animationId: null,
  })

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    const { current: refs } = sceneRef

    const vertexShader = `
      in vec3 position;
      void main() {
        gl_Position = vec4(position, 1.0);
      }
    `

    const fragmentShader = `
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

    const initScene = () => {
      refs.scene = new THREE.Scene()
      refs.renderer = new THREE.WebGLRenderer({ canvas })
      refs.renderer.setPixelRatio(window.devicePixelRatio)
      refs.renderer.setClearColor(new THREE.Color(0x000000))

      refs.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, -1)

      refs.uniforms = {
        resolution: { value: [window.innerWidth, window.innerHeight] },
        time: { value: 0.0 },
        xScale: { value: 1.0 },
        yScale: { value: 0.5 },
        distortion: { value: IDLE_DISTORTION },
        gain: { value: new THREE.Vector3(1, 1, 1) },
      }

      const position = [
        -1.0, -1.0, 0.0, 1.0, -1.0, 0.0, -1.0, 1.0, 0.0, 1.0, -1.0, 0.0, -1.0, 1.0,
        0.0, 1.0, 1.0, 0.0,
      ]

      const positions = new THREE.BufferAttribute(new Float32Array(position), 3)
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute("position", positions)

      const material = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader,
        fragmentShader,
        uniforms: refs.uniforms,
        side: THREE.DoubleSide,
      })

      refs.mesh = new THREE.Mesh(geometry, material)
      refs.mesh.frustumCulled = false
      refs.scene.add(refs.mesh)

      handleResize()
    }

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    let reduced = reducedQuery.matches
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

    const onMotion = () => {
      reduced = reducedQuery.matches
    }

    const animate = (now: number) => {
      const uniforms = refs.uniforms
      if (uniforms) {
        uniforms.time.value += 0.01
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

        uniforms.gain.value.set(gain[0], gain[1], gain[2])
        uniforms.distortion.value = dist
      }

      if (refs.renderer && refs.scene && refs.camera) {
        refs.renderer.render(refs.scene, refs.camera)
      }
      refs.animationId = requestAnimationFrame(animate)
    }

    const handleResize = () => {
      if (!refs.renderer || !refs.uniforms) return
      const width = window.innerWidth
      const height = window.innerHeight
      refs.renderer.setSize(width, height, false)
      refs.uniforms.resolution.value = [width, height]
    }

    initScene()
    refs.animationId = requestAnimationFrame(animate)
    window.addEventListener("resize", handleResize)
    reducedQuery.addEventListener("change", onMotion)

    return () => {
      if (refs.animationId) cancelAnimationFrame(refs.animationId)
      window.removeEventListener("resize", handleResize)
      reducedQuery.removeEventListener("change", onMotion)
      if (refs.mesh) {
        refs.scene?.remove(refs.mesh)
        refs.mesh.geometry.dispose()
        if (refs.mesh.material instanceof THREE.Material) {
          refs.mesh.material.dispose()
        }
      }
      refs.renderer?.dispose()
    }
  }, [])

  return <canvas ref={canvasRef} className="fixed top-0 left-0 w-full h-full block" />
}
