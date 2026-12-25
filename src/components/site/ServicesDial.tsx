import { useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import { domains, pillarPathForSlug, type ViewMode } from "@/content/site"
import { prefersReducedMotion } from "@/lib/media"

const ORBIT_OFFSETS = [-3, -2, -1, 0, 1, 2, 3]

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
}: {
  viewMode: ViewMode
  variant?: "minimal" | "detailed"
}) {
  const navigate = useNavigate()
  const sectionRef = useRef<HTMLElement>(null)
  const dialHalfRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef(new Map<number, HTMLButtonElement>())
  const targetSlotRef = useRef(0)
  const currentSlotRef = useRef(0)
  const startTickRef = useRef<() => void>(() => {})
  const snapTimerRef = useRef<number | null>(null)
  const [renderSlot, setRenderSlot] = useState(0)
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

  // Smooth slot tween. Page scroll owns the dial so the pin is not a wheel trap.
  useEffect(() => {
    if (typeof window === "undefined") return
    const reduced = prefersReducedMotion()
    let raf = 0

    // Moves the items without React. State changes only when another sector becomes centered or the dial stops.
    const tick = () => {
      const previous = currentSlotRef.current
      const diff = targetSlotRef.current - previous
      const settled = reduced || Math.abs(diff) < 0.0015
      const current = settled ? targetSlotRef.current : previous + diff * 0.16
      currentSlotRef.current = current
      for (const [slot, el] of itemRefs.current) {
        const { opacity, transform } = orbitStyle(slot - current, radiusPx)
        el.style.opacity = opacity
        el.style.transform = transform
      }
      if (settled || Math.round(current) !== Math.round(previous)) setRenderSlot(current)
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

  function rotateBy(delta: number) {
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current)
      snapTimerRef.current = null
    }
    targetSlotRef.current = Math.round(targetSlotRef.current) + delta
    startTickRef.current()
  }

  function snapToSlot(slot: number) {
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

  return (
    <div id="dial-curtain-track" className={`dial-curtain-wrap${isCompact ? " is-compact" : ""}`}>
      <section
        ref={sectionRef}
        id="dial-services"
        className={`dial-section${isMinimal ? " is-minimal" : ""}${isCompact ? " is-compact" : ""}`}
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
                <span className="dial-center-arrow" aria-hidden="true">
                  <ArrowRight size={38} strokeWidth={1.75} />
                </span>

                <div className="dial-wheel">
                  {ORBIT_OFFSETS.map((offset) => {
                    const slot = centerSlot + offset
                    const domainIdx = mod(slot, total)
                    const domain = domains[domainIdx]
                    const { opacity, transform } = orbitStyle(slot - renderSlot, radiusPx)
                    const isCenter = offset === 0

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
                        style={{ opacity, transform }}
                        onClick={() => {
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
