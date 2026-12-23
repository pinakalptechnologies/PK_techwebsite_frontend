import { useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import { domains, pillarPathForSlug, type ViewMode } from "@/content/site"

const ORBIT_OFFSETS = [-3, -2, -1, 0, 1, 2, 3]
const MORPH_OFFSETS = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]

type DialPhase = "origin" | "morphing" | "orbit"

type InvertDelta = {
  dx: number
  dy: number
  scale: number
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m
}

function orbitStyle(rel: number, radius: number) {
  const angleDeg = rel * 8.6
  const rad = (angleDeg * Math.PI) / 180
  const tx = (Math.cos(rad) - 1) * radius
  const ty = Math.sin(rad) * radius
  const scale = Math.max(0.86, 1 - Math.abs(rel) * 0.045)
  const opacity = Math.abs(rel) > 2.6 ? 0 : Math.max(0, 1 - Math.abs(rel) * 0.34)
  return {
    tx,
    ty,
    opacity: opacity.toFixed(3),
    transform: `translate3d(${tx.toFixed(1)}px, calc(-50% + ${ty.toFixed(1)}px), 0) rotate(${(angleDeg * 0.9).toFixed(2)}deg) scale(${scale.toFixed(3)})`,
  }
}

export function ServicesDial({
  viewMode,
  variant = "detailed",
  suppressMorph = false,
}: {
  viewMode: ViewMode
  variant?: "minimal" | "detailed"
  suppressMorph?: boolean
}) {
  const navigate = useNavigate()
  const sectionRef = useRef<HTMLElement>(null)
  const dialHalfRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef(new Map<number, HTMLButtonElement>())
  const targetSlotRef = useRef(0)
  const currentSlotRef = useRef(0)
  const startTickRef = useRef<() => void>(() => {})
  const snapTimerRef = useRef<number | null>(null)
  const morphTimersRef = useRef<number[]>([])
  const hasPlayedMorphRef = useRef(false)
  const waveTimerRef = useRef<number | null>(null)
  const [renderSlot, setRenderSlot] = useState(0)
  const [arrowWave, setArrowWave] = useState(false)
  const [dialPhase, setDialPhase] = useState<DialPhase>("orbit")
  const [invertMap, setInvertMap] = useState<Record<string, InvertDelta>>({})
  const [isCompact, setIsCompact] = useState(false)
  const [radiusPx, setRadiusPx] = useState(490)
  const railRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    const mq = window.matchMedia("(max-width: 1023px), (max-height: 679px)")
    const sync = () => {
      setIsCompact(mq.matches)
      const nextR = Math.round(Math.min(490, window.innerWidth * 0.38, window.innerHeight * 0.56))
      setRadiusPx(Math.max(240, nextR))
    }
    sync()
    mq.addEventListener("change", sync)
    window.addEventListener("resize", sync, { passive: true })
    return () => {
      mq.removeEventListener("change", sync)
      window.removeEventListener("resize", sync)
    }
  }, [])

  const total = domains.length
  const activeIdx = mod(Math.round(renderSlot), total)
  const activeDomain = domains[activeIdx]
  const activeDomainHref = `${pillarPathForSlug(activeDomain.pillarSlug)}#${activeDomain.id}`

  useEffect(() => {
    setArrowWave(false)
    if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current)
    waveTimerRef.current = window.setTimeout(() => {
      setArrowWave(true)
      waveTimerRef.current = null
    }, 1000)
    return () => {
      if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current)
    }
  }, [activeIdx])

  function clearMorphTimers() {
    for (const t of morphTimersRef.current) window.clearTimeout(t)
    morphTimersRef.current = []
  }

  function settleOrbitImmediately() {
    clearMorphTimers()
    setDialPhase("orbit")
    setInvertMap({})
  }

  // Table -> Circular Dial FLIP morph when scrolling down from the 4-column sector matrix
  useEffect(() => {
    if (typeof window === "undefined" || suppressMorph || isCompact) return
    const sec = sectionRef.current
    const track = document.getElementById("dial-curtain-track")
    if (!sec || !track) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) return

    const playMorphFromMatrix = () => {
      if (hasPlayedMorphRef.current) return
      const matrixNodes = Array.from(document.querySelectorAll<HTMLElement>("[data-matrix-domain]"))
      if (matrixNodes.length === 0) return

      const dialEl = dialHalfRef.current
      if (!dialEl) return
      const dialRect = dialEl.getBoundingClientRect()
      const anchorX = dialRect.left + 112
      const anchorY = dialRect.top + dialRect.height / 2

      // Measure each sector row inside the 4-column table to compute its exact FLIP invert delta
      const nextInvert: Record<string, InvertDelta> = {}
      const cSlot = Math.round(currentSlotRef.current)
      for (const offset of MORPH_OFFSETS) {
        const slot = cSlot + offset
        const domain = domains[mod(slot, total)]
        const matrixEl = document.querySelector<HTMLElement>(`[data-matrix-domain="${domain.id}"]`)
        if (!matrixEl) continue
        const mRect = matrixEl.getBoundingClientRect()
        const rel = slot - currentSlotRef.current
        const angleDeg = rel * 8.6
        const rad = (angleDeg * Math.PI) / 180
        const radius = 490
        const orbitX = anchorX + (Math.cos(rad) - 1) * radius
        const orbitY = anchorY + Math.sin(rad) * radius

        const srcX = mRect.left + 12
        const srcY = Math.max(dialRect.top + 8, Math.min(dialRect.bottom - 12, mRect.top + mRect.height / 2))
        nextInvert[domain.id] = {
          dx: srcX - orbitX,
          dy: srcY - orbitY,
          scale: 0.42,
        }
      }

      if (Object.keys(nextInvert).length === 0) return
      hasPlayedMorphRef.current = true
      clearMorphTimers()
      setInvertMap(nextInvert)
      setDialPhase("origin")

      const t1 = window.setTimeout(() => {
        setDialPhase("morphing")
        const t2 = window.setTimeout(() => {
          setDialPhase("orbit")
          setInvertMap({})
        }, 1040)
        morphTimersRef.current.push(t2)
      }, 34)
      morphTimersRef.current.push(t1)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            playMorphFromMatrix()
          } else if (entry.boundingClientRect.top > window.innerHeight * 0.85) {
            // Re-arm cleanly if user scrolls all the way back above OUR SERVICES into the table
            hasPlayedMorphRef.current = false
            settleOrbitImmediately()
          }
        }
      },
      { threshold: 0.12 },
    )

    observer.observe(track)
    return () => {
      observer.disconnect()
      clearMorphTimers()
    }
  }, [suppressMorph, isCompact, total])

  // Smooth slot tween. Page scroll owns the dial so the pin is not a wheel trap.
  useEffect(() => {
    if (typeof window === "undefined") return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0

    // Moves the items without React. State changes only when another sector becomes centered or the dial stops.
    const tick = () => {
      const previous = currentSlotRef.current
      const diff = targetSlotRef.current - previous
      const settled = reduced || Math.abs(diff) < 0.0015
      const current = settled ? targetSlotRef.current : previous + diff * 0.16
      currentSlotRef.current = current
      const inOrbit = sectionRef.current?.classList.contains("is-orbit")
      if (inOrbit) {
        for (const [slot, el] of itemRefs.current) {
          const { opacity, transform } = orbitStyle(slot - current, radiusPx)
          el.style.opacity = opacity
          el.style.transform = transform
        }
      }
      if (settled || !inOrbit || Math.round(current) !== Math.round(previous)) setRenderSlot(current)
      raf = settled ? 0 : requestAnimationFrame(tick)
    }

    const startTick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    startTickRef.current = startTick
    // A resize restarts this effect, so pick up a spin that was in progress.
    if (targetSlotRef.current !== currentSlotRef.current) startTick()
    return () => {
      if (raf) cancelAnimationFrame(raf)
    }
  }, [isCompact, radiusPx])

  useEffect(() => {
    if (!isCompact || !railRef.current) return
    const activeBtn = railRef.current.querySelector<HTMLElement>(`[data-rail-idx="${activeIdx}"]`)
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" })
    }
  }, [isCompact, activeIdx])

  // Left half rotates the dial and holds the page. Right half scrolls the page and leaves the dial still.
  useEffect(() => {
    if (typeof window === "undefined" || isCompact) return
    const dialEl = dialHalfRef.current
    if (!dialEl) return
    let lastStep = 0
    let accum = 0

    const onLeftWheel = (event: WheelEvent) => {
      event.preventDefault()
      event.stopPropagation()
      settleOrbitImmediately()
      const now = performance.now()
      accum += event.deltaY
      if (now - lastStep < 150) return
      if (Math.abs(accum) < 6) return
      const dir = accum > 0 ? 1 : -1
      accum = 0
      lastStep = now
      targetSlotRef.current = Math.round(targetSlotRef.current) + dir
      startTickRef.current()
    }

    dialEl.addEventListener("wheel", onLeftWheel, { passive: false })
    return () => {
      dialEl.removeEventListener("wheel", onLeftWheel)
    }
  }, [isCompact])

  useEffect(() => {
    if (!isCompact || !railRef.current) return
    const activeBtn = railRef.current.querySelector<HTMLElement>(`[data-rail-idx="${activeIdx}"]`)
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" })
    }
  }, [isCompact, activeIdx])

  function rotateBy(delta: number) {
    settleOrbitImmediately()
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current)
      snapTimerRef.current = null
    }
    targetSlotRef.current = Math.round(targetSlotRef.current) + delta
    startTickRef.current()
  }

  function snapToSlot(slot: number) {
    settleOrbitImmediately()
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current)
      snapTimerRef.current = null
    }
    targetSlotRef.current = slot
    startTickRef.current()
  }

  const isMinimal = variant === "minimal"
  const centerSlot = Math.round(renderSlot)
  const activeNum = String(activeIdx + 1).padStart(2, "0")
  const previewNames = activeDomain.services.slice(0, 4).map((item) => item.name)
  const offsets = dialPhase === "orbit" ? ORBIT_OFFSETS : MORPH_OFFSETS

  return (
    <div id="dial-curtain-track" className={`dial-curtain-wrap${isCompact ? " is-compact" : ""}`}>
      <section
        ref={sectionRef}
        id="dial-services"
        className={`dial-section is-${dialPhase}${isMinimal ? " is-minimal" : ""}${isCompact ? " is-compact" : ""}`}
        aria-label="Our services orbital directory"
      >
        <div className="dial-inner">
          <div className="dial-header">
            <h2>OUR SERVICES</h2>
          </div>

          {isCompact ? (
            <div className="dial-mobile-layout">
              <div
                ref={railRef}
                className="dial-mobile-rail"
                role="tablist"
                aria-label="Service domains selector"
              >
                {domains.map((domain, idx) => {
                  const selected = idx === activeIdx
                  return (
                    <button
                      key={domain.id}
                      type="button"
                      role="tab"
                      data-rail-idx={idx}
                      aria-selected={selected}
                      className={selected ? "dial-rail-pill is-active" : "dial-rail-pill"}
                      onClick={() => snapToSlot(idx)}
                    >
                      <span className="mono-tag dial-rail-num">{String(idx + 1).padStart(2, "0")}</span>
                      <span>{domain.shortTitle}</span>
                    </button>
                  )
                })}
              </div>

              <div className="dial-controls dial-mobile-controls">
                <button
                  type="button"
                  className="dial-step-btn"
                  aria-label="Previous service domain"
                  onClick={() => rotateBy(-1)}
                >
                  <ArrowUp size={15} />
                </button>
                <span className="mono-tag dial-count">
                  {activeNum} / {String(total).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  className="dial-step-btn"
                  aria-label="Next service domain"
                  onClick={() => rotateBy(1)}
                >
                  <ArrowDown size={15} />
                </button>
              </div>

              <div className="dial-mobile-card obsidian-surface">
                <p className="dial-sector-tag mono-tag">
                  {activeNum} · {activeDomain.pillar.toUpperCase()} · {activeDomain.services.length} SERVICES
                </p>
                <h3>{activeDomain.name}</h3>
                <p className="dial-detail-desc">
                  {viewMode === "executive" ? activeDomain.definition : activeDomain.technicalNotes}
                </p>
                <p className="dial-prereq mono-tag">
                  Includes: {previewNames.join(" · ")}
                </p>
                <div className="dial-actions">
                  <Link className="dial-window-cta" to={activeDomainHref}>
                    <span className="dial-window-label">OPEN SERVICES</span>
                    <span className="dial-window-circle" aria-hidden="true">
                      <ArrowUpRight size={15} />
                    </span>
                  </Link>
                  <Link
                    className="dial-scope-link"
                    to={`/request?service=${encodeURIComponent(activeDomain.name)}`}
                  >
                    Scope this domain
                  </Link>
                </div>
              </div>
            </div>
          ) : (
          <div className="dial-split">
            {/* Left Zone: intercepts wheel events to rotate smoothly through all 13 sectors */}
            <div className="dial-left-col">
              <div
                ref={dialHalfRef}
                className="dial-left"
                role="listbox"
                aria-label="Service domains semicircle selector"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" || event.key === "ArrowRight") {
                    event.preventDefault()
                    rotateBy(1)
                  } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
                    event.preventDefault()
                    rotateBy(-1)
                  } else if (event.key === "Enter") {
                    event.preventDefault()
                    navigate(activeDomainHref)
                  }
                }}
              >
                <span className={`dial-center-arrow${arrowWave ? " is-wave" : ""}`} aria-hidden="true">
                  <ArrowRight size={38} strokeWidth={1.75} />
                  <svg className="dial-arrow-wave" viewBox="0 0 72 16" width="72" height="16" aria-hidden="true">
                    <path
                      pathLength="72"
                      d="M0 8 C6 8 6 2 12 2 S18 8 24 8 S30 14 36 14 S42 8 48 8 S54 2 60 2 S66 8 72 8"
                    />
                  </svg>
                </span>

                <div className="dial-wheel">
                  {offsets.map((offset) => {
                    const slot = centerSlot + offset
                    const domainIdx = mod(slot, total)
                    const domain = domains[domainIdx]
                    const { tx, ty, opacity, transform } = orbitStyle(slot - renderSlot, radiusPx)
                    const isCenter = dialPhase !== "origin" && offset === 0
                    const inv = invertMap[domain.id]

                    const style =
                      dialPhase === "origin" && inv
                        ? {
                            opacity: 0.78,
                            transform: `translate3d(${(tx + inv.dx).toFixed(1)}px, calc(-50% + ${(ty + inv.dy).toFixed(1)}px), 0) rotate(0deg) scale(${inv.scale})`,
                            transitionDelay: "0ms",
                          }
                        : {
                            opacity,
                            transform,
                            transitionDelay: dialPhase === "morphing" ? `${(domainIdx % 6) * 24}ms` : "0ms",
                          }

                    return (
                      <button
                        key={slot}
                        ref={(el) => {
                          if (el) itemRefs.current.set(slot, el)
                          else itemRefs.current.delete(slot)
                        }}
                        type="button"
                        role="option"
                        aria-selected={isCenter}
                        className={isCenter ? "dial-item is-center" : "dial-item"}
                        style={style}
                        onClick={() => {
                          if (dialPhase !== "orbit") {
                            snapToSlot(slot)
                            return
                          }
                          if (isCenter) {
                            navigate(`${pillarPathForSlug(domain.pillarSlug)}#${domain.id}`)
                          } else {
                            snapToSlot(slot)
                          }
                        }}
                      >
                        <span className="dial-item-name">{domain.shortTitle}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="dial-controls">
                <button
                  type="button"
                  className="dial-step-btn"
                  aria-label="Previous service domain"
                  onClick={() => rotateBy(-1)}
                >
                  <ArrowUp size={14} />
                </button>
                <span className="mono-tag dial-count">
                  {activeNum} / {String(total).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  className="dial-step-btn"
                  aria-label="Next service domain"
                  onClick={() => rotateBy(1)}
                >
                  <ArrowDown size={14} />
                </button>
              </div>
            </div>

            {/* Right Zone: fixed-height CSS Grid rows ensure 0px shift across all 13 services */}
            <div className="dial-right">
              {isMinimal ? (
                <div className="dial-detail-minimal">
                  <p className="dial-sector-tag mono-tag">
                    {activeNum} · {activeDomain.pillar.toUpperCase()}
                  </p>
                  <h3>{activeDomain.shortTitle}</h3>
                  <p className="dial-detail-desc">{activeDomain.plainSummary}</p>

                  <div className="dial-actions-minimal">
                    <Link className="twin-pill" to={activeDomainHref}>
                      <span className="twin-pill-label">Explore</span>
                      <span className="twin-pill-circle dial-minimal-arrow" aria-hidden="true">
                        <ArrowUpRight size={15} />
                      </span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="dial-detail-editorial">
                  <p className="dial-sector-tag mono-tag">
                    {activeNum} · {activeDomain.pillar} · {activeDomain.services.length} services
                  </p>
                  <h3>{activeDomain.name}</h3>
                  <p className="dial-detail-desc">
                    {viewMode === "executive" ? activeDomain.definition : activeDomain.technicalNotes}
                  </p>
                  <p className="dial-prereq mono-tag">
                    Includes: {previewNames.join(" · ")}
                  </p>

                  <div className="dial-actions">
                    <Link className="dial-window-cta" to={activeDomainHref}>
                      <span className="dial-window-label">OPEN SERVICES</span>
                      <span className="dial-window-circle" aria-hidden="true">
                        <ArrowUpRight size={15} />
                      </span>
                    </Link>
                    <Link
                      className="dial-scope-link"
                      to={`/request?service=${encodeURIComponent(activeDomain.name)}`}
                    >
                      Scope this domain
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
          )}
        </div>
      </section>
    </div>
  )
}
