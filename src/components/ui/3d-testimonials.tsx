import React, { type ComponentPropsWithoutRef, type CSSProperties } from "react"
import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"

import type { Testimonial } from "@/content/siteCore"
import { cn } from "@/lib/utils"

interface MarqueeProps extends ComponentPropsWithoutRef<"div"> {
  className?: string
  reverse?: boolean
  pauseOnHover?: boolean
  children: React.ReactNode
  vertical?: boolean
  repeat?: number
  ariaLabel?: string
  ariaLive?: "off" | "polite" | "assertive"
  ariaRole?: string
}

export function Marquee({
  className,
  reverse = false,
  pauseOnHover = false,
  children,
  vertical = false,
  repeat = 2,
  ariaLabel,
  ariaLive = "off",
  ariaRole = "marquee",
  ...props
}: MarqueeProps) {
  const repeatedContent = React.useMemo(
    () =>
      Array.from({ length: repeat }, (_, i) => (
        <div
          key={i}
          className={cn(
            "pk-marquee-track",
            vertical ? "is-vertical" : "is-horizontal",
            reverse && "is-reverse",
          )}
        >
          {children}
        </div>
      )),
    [repeat, children, vertical, reverse],
  )

  return (
    <div
      {...props}
      data-slot="marquee"
      className={cn(
        "pk-marquee",
        vertical ? "is-vertical" : "is-horizontal",
        pauseOnHover && "pause-on-hover",
        className,
      )}
      aria-label={ariaLabel}
      aria-live={ariaLive}
      role={ariaRole}
    >
      {repeatedContent}
    </div>
  )
}

const PILLAR_ROUTES: Record<NonNullable<Testimonial["pillar"]>, string> = {
  software: "/software",
  ai: "/ai",
  data: "/data",
  security: "/security",
}

function getInitials(name: string, index: number): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((token) => token && !/^\d+$/.test(token))
  if (parts.length === 0) return String(index + 1).padStart(2, "0")
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function MarqueeTestimonialCard({
  item,
  index,
  isPlaceholder,
}: {
  item: Testimonial
  index: number
  isPlaceholder: boolean
}) {
  const targetHref =
    !isPlaceholder && item.projectId
      ? `/work#${item.projectId}`
      : !isPlaceholder && item.pillar
        ? PILLAR_ROUTES[item.pillar]
        : null
  const label = !isPlaceholder && item.projectId ? "Case study" : item.pillar

  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)
  const showAvatar = Boolean(item.avatarSrc && failedSrc !== item.avatarSrc)

  return (
    <figure className={cn("pk-tcard", isPlaceholder && "is-placeholder")}>
      <div className="pk-tcard-head">
        <div className="pk-tcard-avatar" aria-hidden={showAvatar ? undefined : true}>
          {showAvatar ? (
            <img
              src={item.avatarSrc}
              alt={item.authorName}
              loading="lazy"
              decoding="async"
              onError={() => setFailedSrc(item.avatarSrc ?? null)}
            />
          ) : (
            <span>{isPlaceholder ? String(index + 1).padStart(2, "0") : getInitials(item.authorName, index)}</span>
          )}
        </div>
        <figcaption className="pk-tcard-meta">
          <span className="pk-tcard-name">{item.authorName}</span>
          <span className="pk-tcard-role mono-tag">
            {item.handle && !isPlaceholder ? item.handle : `${item.role} · ${item.company}`}
          </span>
        </figcaption>
      </div>
      <blockquote className="pk-tcard-quote">&ldquo;{item.quote}&rdquo;</blockquote>
      {targetHref && label ? (
        <Link className="pk-tcard-link" to={targetHref}>
          <span>{label}</span>
          <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      ) : item.pillar ? (
        <span className="pk-tcard-tag mono-tag">{item.pillar.toUpperCase()}</span>
      ) : null}
    </figure>
  )
}

const MARQUEE_COLUMNS: ReadonlyArray<{
  id: string
  reverse: boolean
  duration: string
  delay: string
  offset: number
  hideClass?: string
}> = [
  { id: "col-1", reverse: false, duration: "38s", delay: "-6s", offset: 0 },
  { id: "col-2", reverse: true, duration: "46s", delay: "-18s", offset: 3 },
  { id: "col-3", reverse: false, duration: "42s", delay: "-11s", offset: 6, hideClass: "pk-mcol-md" },
  { id: "col-4", reverse: true, duration: "50s", delay: "-27s", offset: 8, hideClass: "pk-mcol-lg" },
]

export function TestimonialsMarquee3D({
  items,
  isPlaceholder = false,
}: {
  items: Testimonial[]
  isPlaceholder?: boolean
}) {
  const stageRef = React.useRef<HTMLDivElement>(null)
  const [inView, setInView] = React.useState(false)
  const [expanded, setExpanded] = React.useState(false)

  // Precompute indexed card lists once per items change instead of rotate() + indexOf() per render.
  const columnCards = React.useMemo(() => {
    const len = items.length
    if (len === 0) return []
    const indexed = items.map((item, idx) => ({ item, idx }))
    return MARQUEE_COLUMNS.map((col) => {
      const shift = ((col.offset % len) + len) % len
      return Array.from({ length: len }, (_, k) => indexed[(shift + k) % len])
    })
  }, [items])

  React.useEffect(() => {
    const el = stageRef.current
    if (!el || typeof IntersectionObserver === "undefined") {
      setExpanded(true)
      setInView(true)
      return
    }
    let idleId = 0
    let idleTimer = 0
    const expandNow = () => setExpanded(true)
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(expandNow, { timeout: 2200 })
    } else {
      idleTimer = window.setTimeout(expandNow, 900)
    }

    const expandIo = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setExpanded(true)
          expandIo.disconnect()
        }
      },
      { rootMargin: "800px 0px" },
    )
    expandIo.observe(el)

    const io = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "400px 0px" },
    )
    io.observe(el)
    return () => {
      if (idleId && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId)
      if (idleTimer) window.clearTimeout(idleTimer)
      expandIo.disconnect()
      io.disconnect()
    }
  }, [])

  if (items.length === 0) return null

  return (
    <div
      ref={stageRef}
      className={cn("pk-marquee-stage", (!inView || !expanded) && "is-paused")}
      aria-label="Client testimonials showcase"
    >
      {expanded ? (
        <div className="pk-marquee-plane">
          {MARQUEE_COLUMNS.map((col, colIndex) => (
            <Marquee
              key={col.id}
              vertical
              pauseOnHover
              reverse={col.reverse}
              repeat={2}
              className={cn("pk-marquee-col", col.hideClass)}
              style={
                {
                  ["--pk-duration" as string]: col.duration,
                  ["--pk-delay" as string]: col.delay,
                } as CSSProperties
              }
              ariaLabel={isPlaceholder ? "Placeholder testimonial column" : "Client testimonial column"}
            >
              {columnCards[colIndex].map(({ item, idx }) => (
                <MarqueeTestimonialCard
                  key={`${col.id}-${item.id}`}
                  item={item}
                  index={idx}
                  isPlaceholder={isPlaceholder}
                />
              ))}
            </Marquee>
          ))}
        </div>
      ) : (
        <div className="pk-marquee-plane pk-marquee-ssr-seed">
          <div className="pk-marquee is-vertical pk-marquee-col">
            <div className="pk-marquee-track is-vertical">
              {items.map((item, idx) => (
                <MarqueeTestimonialCard
                  key={`seed-${item.id}`}
                  item={item}
                  index={idx}
                  isPlaceholder={isPlaceholder}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Non-rotated edge vignette masks blending seamlessly into obsidian ground */}
      <div className="pk-marquee-fade pk-marquee-fade-top" aria-hidden="true" />
      <div className="pk-marquee-fade pk-marquee-fade-bottom" aria-hidden="true" />
      <div className="pk-marquee-fade pk-marquee-fade-left" aria-hidden="true" />
      <div className="pk-marquee-fade pk-marquee-fade-right" aria-hidden="true" />
    </div>
  )
}
