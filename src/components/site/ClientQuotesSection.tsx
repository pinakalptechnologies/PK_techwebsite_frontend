import { useEffect, useRef } from "react"

import { TestimonialsMarquee3D } from "@/components/ui/3d-testimonials"
import { TESTIMONIALS, TESTIMONIAL_PLACEHOLDERS } from "@/content/siteCore"
import { prefersReducedMotion } from "@/lib/media"

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function easeOutCubic(t: number) {
  const x = 1 - clamp01(t)
  return 1 - x * x * x
}

export function ClientQuotesSection({
  id = "client-quotes",
  className = "",
  blurInOnce = false,
}: {
  id?: string
  className?: string
  blurInOnce?: boolean
}) {
  const sectionRef = useRef<HTMLElement>(null)
  const hasPlayedRef = useRef(false)

  // Shared single source of truth across both / and /about:
  // Editing TESTIMONIALS or TESTIMONIAL_PLACEHOLDERS in src/content/site.ts updates both pages.
  const isPlaceholder = TESTIMONIALS.length === 0
  const displayItems = isPlaceholder ? TESTIMONIAL_PLACEHOLDERS : TESTIMONIALS
  const titleId = `${id}-title`

  useEffect(() => {
    if (!blurInOnce || typeof window === "undefined") return
    const section = sectionRef.current
    if (!section || hasPlayedRef.current) return

    const smallViewport = window.innerWidth < 480 || window.innerHeight < 520
    if (prefersReducedMotion() || smallViewport) {
      hasPlayedRef.current = true
      return
    }

    const items = Array.from(section.querySelectorAll<HTMLElement>("[data-quote-stagger]")).map((el) => ({
      el,
      start: Number.parseFloat(el.dataset.quoteStagger || "0") || 0,
    }))
    if (items.length === 0) return

    const clearStyles = () => {
      for (const { el } of items) {
        el.style.removeProperty("opacity")
        el.style.removeProperty("transform")
        el.style.removeProperty("will-change")
      }
    }

    // Single ease-out curve + compositor-only opacity/translate (no parent filter:blur over marquee cards).
    const applyProgress = (progress: number) => {
      if (progress >= 0.999) {
        clearStyles()
        return
      }
      for (const { el, start } of items) {
        const span = 0.68
        const local = clamp01((progress - start) / span)
        const eased = easeOutCubic(local)
        if (eased >= 0.999) {
          el.style.removeProperty("opacity")
          el.style.removeProperty("transform")
          el.style.removeProperty("will-change")
        } else {
          el.style.opacity = eased.toFixed(3)
          el.style.transform = `translate3d(0, ${((1 - eased) * 20).toFixed(1)}px, 0)`
          el.style.willChange = "opacity, transform"
        }
      }
    }

    let raf = 0
    const playOnce = () => {
      if (hasPlayedRef.current) return
      hasPlayedRef.current = true
      const startTime = performance.now()
      const duration = 750

      const stepFrame = (now: number) => {
        raf = 0
        const t = clamp01((now - startTime) / duration)
        applyProgress(t)
        if (t < 1) {
          raf = window.requestAnimationFrame(stepFrame)
        } else {
          clearStyles()
        }
      }

      raf = window.requestAnimationFrame(stepFrame)
    }

    applyProgress(0)

    const rect = section.getBoundingClientRect()
    if (rect.top < (window.innerHeight || 900) * 0.95 && rect.bottom > 0) {
      playOnce()
      return () => {
        if (raf) window.cancelAnimationFrame(raf)
        clearStyles()
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          playOnce()
        }
      },
      { threshold: 0.02, rootMargin: "0px 0px -32px 0px" },
    )

    observer.observe(section)

    return () => {
      observer.disconnect()
      if (raf) window.cancelAnimationFrame(raf)
      if (hasPlayedRef.current) clearStyles()
    }
  }, [blurInOnce])

  return (
    <section
      ref={sectionRef}
      id={id}
      className={className ? `about-section ${className}` : "about-section"}
      aria-labelledby={titleId}
    >
      <div className="about-section-head">
        <p className="about-eyebrow mono-tag" data-quote-stagger={blurInOnce ? "0" : undefined}>
          {isPlaceholder ? "CLIENT NOTES · PLACEHOLDER LAYOUT" : "CLIENT NOTES"}
        </p>
        <h2
          id={titleId}
          className="about-section-title"
          data-quote-stagger={blurInOnce ? "0.1" : undefined}
        >
          From teams running our systems.
        </h2>
        <p
          className="about-section-lede"
          data-quote-stagger={blurInOnce ? "0.18" : undefined}
        >
          {isPlaceholder
            ? "Layout preview using neutral placeholder slots until approved client quotes and photos are added."
            : "Hover any column to pause and read notes from organizations operating Pinakalp systems."}
        </p>
      </div>
      <div data-quote-stagger={blurInOnce ? "0.26" : undefined}>
        <TestimonialsMarquee3D items={displayItems} isPlaceholder={isPlaceholder} />
      </div>
    </section>
  )
}
