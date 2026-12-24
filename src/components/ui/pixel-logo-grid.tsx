import { useEffect, useState, type CSSProperties } from "react"

import type { ClientLogoSlot } from "@/content/site"

/** "Trusted by" wall: monochrome logos in a ruled grid. Hovering a tile names the client and hatches that tile. */
export function PixelLogoGrid({ logos, intro }: { logos: ClientLogoSlot[]; intro: string }) {
  const [active, setActive] = useState<ClientLogoSlot | null>(null)
  const next = active ? active.name : "150+ clients"
  const [face, setFace] = useState({ current: next, previous: null as string | null, tick: 0 })

  useEffect(() => {
    setFace((prev) => (prev.current === next ? prev : { current: next, previous: prev.current, tick: prev.tick + 1 }))
  }, [next])

  return (
    <div className="logo-wall">
      <p className="logo-wall-intro" data-sgr-stagger="0">{intro}</p>
      <h2 id="trusted-by-title" className="logo-wall-label" data-sgr-stagger="0.3" aria-live="polite">
        <span className="logo-wall-label-line">
          Trusted by{" "}
          <span className="logo-wall-dial">
            {face.previous ? <span key={`out-${face.tick}`} className="logo-wall-dial-text is-out" aria-hidden="true">{face.previous}</span> : null}
            <span key={`in-${face.tick}`} className={face.tick ? "logo-wall-dial-text is-in" : "logo-wall-dial-text"}>{face.current}</span>
          </span>
        </span>
      </h2>
      <ul className="logo-wall-grid">
        {logos.map((logo, index) => (
          <li
            key={logo.id}
            className="logo-wall-tile"
            data-sgr-stagger={(0.6 + index * 0.08).toFixed(2)}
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
                loading="lazy"
                decoding="async"
                style={{ "--logo-h": `${logo.logoHeight ?? 40}px` } as CSSProperties}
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
