import { memo, useEffect, useRef, useState } from "react"

import type { ClientLogoSlot } from "@/content/siteCore"
import { prefersReducedMotion } from "@/lib/media"

const TYPE_INTERVAL_MS = 22

/** Isolated typed intro so per-character ticks never re-render the logo tiles or heading dial. */
const TypedIntro = memo(function TypedIntro({ intro }: { intro: string }) {
  const introRef = useRef<HTMLParagraphElement>(null)
  const [typedCount, setTypedCount] = useState(0)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    if (prefersReducedMotion()) {
      setTypedCount(intro.length)
      setStarted(true)
      return
    }
    const el = introRef.current
    if (!el || typeof IntersectionObserver === "undefined") {
      setTypedCount(intro.length)
      setStarted(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          setStarted(true)
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [intro])

  useEffect(() => {
    if (!started || typedCount >= intro.length) return
    const timer = window.setTimeout(() => {
      setTypedCount((count) => Math.min(intro.length, count + 1))
    }, TYPE_INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [started, typedCount, intro.length])

  const isTyping = started && typedCount < intro.length

  return (
    <p ref={introRef} className="logo-wall-intro">
      <span className="logo-wall-intro-ghost" aria-hidden="true">{intro}</span>
      <span className="sr-only">{intro}</span>
      <span className="logo-wall-intro-live" aria-hidden="true">
        {intro.slice(0, typedCount)}
        {isTyping ? <span className="logo-wall-caret" /> : null}
      </span>
    </p>
  )
})

/** "Trusted by" wall: monochrome logos in a hairline grid matching the Visionaries layout. */
export function PixelLogoGrid({ logos, intro }: { logos: ClientLogoSlot[]; intro: string }) {
  const [active, setActive] = useState<ClientLogoSlot | null>(null)
  const next = active ? active.name : "150+ clients"
  const [face, setFace] = useState({ current: next, previous: null as string | null, tick: 0 })

  useEffect(() => {
    setFace((prev) => (prev.current === next ? prev : { current: next, previous: prev.current, tick: prev.tick + 1 }))
  }, [next])

  return (
    <div className="logo-wall">
      <TypedIntro intro={intro} />
      <h2 id="trusted-by-title" className="logo-wall-label" aria-live="polite">
        <span className="logo-wall-label-line">
          <span>Trusted by</span>
          <span className="logo-wall-dial">
            {face.previous ? <span key={`out-${face.tick}`} className="logo-wall-dial-text is-out" aria-hidden="true">{face.previous}</span> : null}
            <span key={`in-${face.tick}`} className={face.tick ? "logo-wall-dial-text is-in" : "logo-wall-dial-text"}>{face.current}</span>
          </span>
        </span>
      </h2>
      <ul className="logo-wall-grid">
        {logos.map((logo) => (
          <li
            key={logo.id}
            className="logo-wall-tile"
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setActive(logo)
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setActive(null)
            }}
          >
            {logo.logoSrc ? (
              <img
                src={logo.monoSrc ?? logo.logoSrc}
                alt={logo.name}
                loading="eager"
                decoding="async"
              />
            ) : (
              <span className="logo-wall-name">{logo.name}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
