import { useEffect, useRef, useState } from "react"

type TopologyNode = {
  id: string
  code: string
  title: string
  domain: string
  latency: string
  spikeLatency: string
  throughput: string
  spikeThroughput: string
  surface: string
  detail: string
  tierClass: string
  anchor: { x: number; y: number }
}

const TOPOLOGY_NODES: TopologyNode[] = [
  {
    id: "ingest",
    code: "01 / INGEST",
    title: "Scrapers & APIs",
    domain: "Crawlers · Webhooks · Gateways",
    latency: "18 ms p99",
    spikeLatency: "6 ms p99",
    throughput: "14.2k req/s",
    spikeThroughput: "64.8k req/s",
    surface: "Headless grids + REST/gRPC",
    detail: "Rotating proxy extraction, schema validation, and idempotent event ingestion.",
    tierClass: "arch-node-t1",
    anchor: { x: 0.14, y: 0.62 },
  },
  {
    id: "core",
    code: "02 / CORE",
    title: "ERP & Ledgers",
    domain: "Core Business · B2B Commerce",
    latency: "11 ms p99",
    spikeLatency: "4 ms p99",
    throughput: "8.4k tx/s",
    spikeThroughput: "39.1k tx/s",
    surface: "PostgreSQL + RBAC",
    detail: "Row-locked inventory, multi-plant approvals, GST billing, and audit trails.",
    tierClass: "arch-node-t2",
    anchor: { x: 0.38, y: 0.38 },
  },
  {
    id: "reason",
    code: "03 / REASON",
    title: "AI & Agents",
    domain: "Private RAG · Voice · MCP",
    latency: "142 ms p99",
    spikeLatency: "44 ms p99",
    throughput: "2.1k tok/s",
    spikeThroughput: "11.4k tok/s",
    surface: "Vector search + Tool gates",
    detail: "Human-approved autonomous workflows over internal docs, OCR, and CRM state.",
    tierClass: "arch-node-t3",
    anchor: { x: 0.62, y: 0.66 },
  },
  {
    id: "defend",
    code: "04 / DEFEND",
    title: "Cloud & Security",
    domain: "WAF · SIEM · Prompt Firewall",
    latency: "4 ms p99",
    spikeLatency: "1.4 ms p99",
    throughput: "99.99% SLA",
    spikeThroughput: "100% SHIELD",
    surface: "Zero-Trust + IaC",
    detail: "Inline PII redaction, DDoS rate limits, Kubernetes failover, and pass-through infra.",
    tierClass: "arch-node-t4",
    anchor: { x: 0.86, y: 0.42 },
  },
]

const TICKER_DOMAINS = ["ERP", "AI Agents", "Scrapers", "Cloud", "Security"]

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  alpha: number
  phase: number
}

type BurstPacket = {
  x: number
  y: number
  vx: number
  vy: number
  tx: number
  ty: number
  life: number
  maxLife: number
}

type Shockwave = {
  x: number
  y: number
  r: number
  maxR: number
  alpha: number
}

export function HeroArchitecture() {
  const stageRef = useRef<HTMLDivElement>(null)
  const backRef = useRef<HTMLDivElement>(null)
  const rigRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const pointerRef = useRef({
    x: 0.5,
    y: 0.5,
    px: -999,
    py: -999,
    active: false,
  })
  const burstsRef = useRef<{ packets: BurstPacket[]; waves: Shockwave[] }>({
    packets: [],
    waves: [],
  })

  const [selectedId, setSelectedId] = useState<string>("core")
  const [burstNodeIdx, setBurstNodeIdx] = useState<number | null>(null)
  const [telemetrySpike, setTelemetrySpike] = useState(false)

  const cascadeTimersRef = useRef<number[]>([])

  const activeNode = TOPOLOGY_NODES.find((node) => node.id === selectedId) ?? TOPOLOGY_NODES[1]
  const activeIndex = TOPOLOGY_NODES.findIndex((node) => node.id === selectedId)

  useEffect(() => {
    return () => {
      for (const id of cascadeTimersRef.current) {
        window.clearTimeout(id)
      }
    }
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let width = stage.clientWidth || 1000
    let height = stage.clientHeight || 520
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5)

    const resize = () => {
      width = stage.clientWidth || 1000
      height = stage.clientHeight || 520
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    // Initialize 48 GPU-friendly ambient flow particles
    const particles: Particle[] = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 73) % 100) * 0.01 * width,
      y: ((i * 41 + 17) % 100) * 0.01 * height,
      vx: 0.42 + (i % 5) * 0.12,
      vy: Math.sin(i) * 0.14,
      r: i % 4 === 0 ? 2.1 : 1.4,
      alpha: 0.28 + (i % 5) * 0.09,
      phase: i * 0.45,
    }))

    let parallaxX = 0
    let parallaxY = 0
    let parallaxVx = 0
    let parallaxVy = 0
    let raf = 0

    const drawFrame = (now: number) => {
      ctx.clearRect(0, 0, width, height)

      // Smooth damped spring parallax for back perspective grid + foreground rig
      const goalX = pointerRef.current.active ? (pointerRef.current.x - 0.5) * 2 : 0
      const goalY = pointerRef.current.active ? (pointerRef.current.y - 0.5) * 2 : 0

      if (!reduced) {
        parallaxVx = parallaxVx * 0.8 + (goalX - parallaxX) * 0.08
        parallaxVy = parallaxVy * 0.8 + (goalY - parallaxY) * 0.08
        parallaxX += parallaxVx
        parallaxY += parallaxVy

        if (backRef.current) {
          backRef.current.style.transform = `translate3d(${(-parallaxX * 14).toFixed(2)}px, ${(-parallaxY * 10).toFixed(2)}px, 0)`
        }
        if (rigRef.current) {
          rigRef.current.style.transform = `perspective(1200px) rotateY(${(parallaxX * 3.4).toFixed(2)}deg) rotateX(${(-parallaxY * 2.8).toFixed(2)}deg) translate3d(${(parallaxX * 6).toFixed(2)}px, ${(parallaxY * 5).toFixed(2)}px, 0)`
        }
      }

      const mx = pointerRef.current.px
      const my = pointerRef.current.py
      const mActive = pointerRef.current.active && !reduced

      // Update & draw mid-ground flow particles reacting around pointer
      for (const p of particles) {
        if (!reduced) {
          p.x += p.vx
          p.y += p.vy + Math.sin(now * 0.0014 + p.phase) * 0.18

          if (p.x > width + 18) p.x = -18
          if (p.y < -12) p.y = height + 12
          if (p.y > height + 12) p.y = -12

          if (mActive) {
            const dx = p.x - mx
            const dy = p.y - my
            const dist = Math.hypot(dx, dy)
            const bendRadius = 135
            if (dist > 1 && dist < bendRadius) {
              const force = Math.pow(1 - dist / bendRadius, 1.4)
              // Radial repulsion + gentle orbital swirl around mouse cursor
              p.x += (dx / dist) * force * 4.4 - (dy / dist) * force * 2.2
              p.y += (dy / dist) * force * 4.4 + (dx / dist) * force * 2.2
            }
          }
        }

        ctx.fillStyle = `rgba(157, 134, 255, ${p.alpha.toFixed(2)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Faint magnetic cursor lens halo inside hero mid-ground
      if (mActive) {
        const g = ctx.createRadialGradient(mx, my, 4, mx, my, 128)
        g.addColorStop(0, "rgba(157, 134, 255, 0.18)")
        g.addColorStop(0.55, "rgba(94, 106, 210, 0.08)")
        g.addColorStop(1, "rgba(94, 106, 210, 0)")
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(mx, my, 128, 0, Math.PI * 2)
        ctx.fill()
      }

      // Draw & advance click shockwaves
      const waves = burstsRef.current.waves
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i]
        w.r += 9.5
        w.alpha *= 0.93
        if (w.r >= w.maxR || w.alpha < 0.02) {
          waves.splice(i, 1)
          continue
        }
        ctx.strokeStyle = `rgba(183, 164, 255, ${w.alpha.toFixed(3)})`
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2)
        ctx.stroke()
      }

      // Draw & advance routed burst data packets
      const packets = burstsRef.current.packets
      for (let i = packets.length - 1; i >= 0; i--) {
        const pk = packets[i]
        pk.life += 1
        pk.x += (pk.tx - pk.x) * 0.09 + pk.vx * 0.45
        pk.y += (pk.ty - pk.y) * 0.09 + pk.vy * 0.45
        pk.vx *= 0.9
        pk.vy *= 0.9

        const t = 1 - pk.life / pk.maxLife
        if (t <= 0) {
          packets.splice(i, 1)
          continue
        }
        ctx.fillStyle = `rgba(196, 181, 255, ${(t * 0.95).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(pk.x, pk.y, 2.4, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!reduced || waves.length > 0 || packets.length > 0) {
        raf = requestAnimationFrame(drawFrame)
      }
    }

    raf = requestAnimationFrame(drawFrame)
    window.addEventListener("resize", resize)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener("resize", resize)
    }
  }, [])

  function triggerBurstAt(clientX: number, clientY: number) {
    const stage = stageRef.current
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const w = rect.width || 1000
    const h = rect.height || 520

    // Spawn radial shockwave ring
    burstsRef.current.waves.push({
      x,
      y,
      r: 8,
      maxR: Math.max(w, h) * 0.55,
      alpha: 0.72,
    })

    // Dispatch routed burst packets cascading from click coordinate to each node
    for (const node of TOPOLOGY_NODES) {
      const tx = node.anchor.x * w
      const ty = node.anchor.y * h
      for (let k = 0; k < 4; k++) {
        const angle = (k / 4) * Math.PI * 2 + Math.random() * 0.8
        burstsRef.current.packets.push({
          x,
          y,
          vx: Math.cos(angle) * 6,
          vy: Math.sin(angle) * 6,
          tx,
          ty,
          life: 0,
          maxLife: 38 + k * 5,
        })
      }
    }

    // Cascade telemetry spike sequentially through 01 -> 04
    for (const id of cascadeTimersRef.current) {
      window.clearTimeout(id)
    }
    cascadeTimersRef.current = []

    setTelemetrySpike(true)
    TOPOLOGY_NODES.forEach((_, idx) => {
      const id = window.setTimeout(() => setBurstNodeIdx(idx), idx * 95)
      cascadeTimersRef.current.push(id)
    })

    const clearCascade = window.setTimeout(() => setBurstNodeIdx(null), 520)
    const clearSpike = window.setTimeout(() => setTelemetrySpike(false), 980)
    cascadeTimersRef.current.push(clearCascade, clearSpike)
  }

  return (
    <div
      ref={stageRef}
      className="arch-stage"
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return
        const rect = event.currentTarget.getBoundingClientRect()
        const relX = (event.clientX - rect.left) / (rect.width || 1)
        const relY = (event.clientY - rect.top) / (rect.height || 1)
        pointerRef.current = {
          x: Math.max(0, Math.min(1, relX)),
          y: Math.max(0, Math.min(1, relY)),
          px: event.clientX - rect.left,
          py: event.clientY - rect.top,
          active: true,
        }
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false
      }}
      onClick={(event) => {
        triggerBurstAt(event.clientX, event.clientY)
      }}
    >
      {/* Layer 1: Receding 2.5D perspective architectural floor grid */}
      <div ref={backRef} className="arch-layer-back" aria-hidden="true">
        <div className="arch-perspective-grid" />
        <div className="arch-horizon-glow" />
      </div>

      {/* Layer 2: Live 2D canvas flow + magnetic pointer deflection + click shockwaves */}
      <canvas ref={canvasRef} className="arch-field-canvas" aria-hidden="true" />

      {/* Layer 3: Foreground 2.5D parallax rig with interlocking display typography & depth nodes */}
      <div ref={rigRef} className="arch-rig">
        <div className="arch-stage-top">
          <div className="arch-keywords">
            <span className="arch-kicker mono-tag">
              PINAKALP // 2.5D RUNTIME TOPOLOGY · CLICK ANYWHERE TO PULSE
            </span>
            <p className="arch-headline" aria-hidden="true">
              <span>CUSTOM SYSTEMS.</span>
              <span>APPLIED AI.</span>
            </p>
          </div>

          <div className="arch-ticker" aria-label="Active engineering domains">
            <span className="arch-ticker-label mono-tag">DOMAINS</span>
            <div className="arch-ticker-window">
              <ul className="arch-ticker-track">
                {[...TICKER_DOMAINS, ...TICKER_DOMAINS].map((item, idx) => (
                  <li key={`${item}-${idx}`} className="mono-tag">
                    <span>●</span> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="arch-constellation" role="group" aria-label="Interactive 4-node system topology">
          <svg className="arch-constellation-svg" viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M 140 148 C 235 148, 285 68, 380 68 C 475 68, 525 156, 620 156 C 715 156, 765 78, 860 78"
              className="arch-link-base"
            />
            <path
              d="M 140 148 C 235 148, 285 68, 380 68 C 475 68, 525 156, 620 156 C 715 156, 765 78, 860 78"
              className={telemetrySpike ? "arch-link-packet is-spiking" : "arch-link-packet"}
            />
          </svg>

          <div className="arch-nodes-constellation">
            {TOPOLOGY_NODES.map((node, index) => {
              const isSelected = node.id === selectedId
              const isUpstream = index <= activeIndex
              const isBursting = burstNodeIdx === index
              return (
                <button
                  key={node.id}
                  type="button"
                  className={[
                    "arch-node",
                    node.tierClass,
                    isSelected ? "is-active" : "",
                    isUpstream ? "is-lit" : "",
                    isBursting ? "is-bursting" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-pressed={isSelected}
                  onClick={(event) => {
                    event.stopPropagation()
                    setSelectedId(node.id)
                    triggerBurstAt(event.clientX, event.clientY)
                  }}
                >
                  <span className="arch-node-code mono-tag">{node.code}</span>
                  <strong>{node.title}</strong>
                  <span className="arch-node-domain">{node.domain}</span>
                  <span className="arch-node-metric mono-tag">
                    {telemetrySpike ? node.spikeLatency : node.latency} ·{" "}
                    {telemetrySpike ? node.spikeThroughput : node.throughput}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div
          className={telemetrySpike ? "arch-telemetry is-spiking" : "arch-telemetry"}
          aria-live="polite"
        >
          <div className="arch-telemetry-main">
            <span className="arch-pulse-dot" aria-hidden="true" />
            <span className="mono-tag">{activeNode.code}</span>
            <p>{activeNode.detail}</p>
          </div>
          <div className="arch-telemetry-stats mono-tag">
            {telemetrySpike ? <span className="arch-burst-chip">BURST // CASCADE</span> : null}
            <span>{telemetrySpike ? activeNode.spikeLatency : activeNode.latency}</span>
            <span>•</span>
            <span>{telemetrySpike ? activeNode.spikeThroughput : activeNode.throughput}</span>
            <span>•</span>
            <span>{activeNode.surface}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
