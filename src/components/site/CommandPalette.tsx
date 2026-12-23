import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowUpRight, Search } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { domains, pillarPathForSlug, serviceSlug } from "@/content/site"

type SearchEntry = {
  kind: "Domain" | "Service"
  title: string
  subtitle: string
  targetPath: string
  domainId: string
  domainName: string
  badge: string
}

const searchIndex: SearchEntry[] = domains.flatMap((domain) => {
  const pillarPath = pillarPathForSlug(domain.pillarSlug)
  return [
    {
      kind: "Domain",
      title: domain.name,
      subtitle: `${domain.pillar} · ${domain.services.length} services`,
      targetPath: `${pillarPath}#${domain.id}`,
      domainId: domain.id,
      domainName: domain.name,
      badge: `${domain.services.length} services`,
    },
    ...domain.services.map((service) => ({
      kind: "Service" as const,
      title: service.name,
      subtitle: `${domain.name} — ${service.detail}`,
      targetPath: `${pillarPath}#${serviceSlug(service.name)}`,
      domainId: domain.id,
      domainName: domain.name,
      badge: domain.shortTitle,
    })),
  ]
})

function filterEntries(query: string): SearchEntry[] {
  const q = query.trim().toLowerCase()
  if (!q) return searchIndex.slice(0, 14)
  return searchIndex
    .filter(
      (entry) =>
        entry.title.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        entry.domainName.toLowerCase().includes(q),
    )
    .slice(0, 20)
}

function computePanelOriginOffset(): { dx: number; dy: number } {
  if (typeof window === "undefined") return { dx: 260, dy: -180 }
  const trigger = document.getElementById("nav-search-trigger")
  if (!trigger) return { dx: 260, dy: -180 }
  const rect = trigger.getBoundingClientRect()
  const triggerCenterX = rect.left + rect.width / 2
  const triggerCenterY = rect.top + rect.height / 2
  const panelCenterX = window.innerWidth / 2
  const panelCenterY = window.innerHeight * 0.1 + 190
  return {
    dx: Math.round(triggerCenterX - panelCenterX),
    dy: Math.round(triggerCenterY - panelCenterY),
  }
}

export function CommandPalette() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [originOffset, setOriginOffset] = useState({ dx: 260, dy: -180 })
  const [query, setQuery] = useState("")
  const [filterQuery, setFilterQuery] = useState("")
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  function closePalette() {
    setOpen(false)
    setQuery("")
    setCursor(0)
  }

  useEffect(() => {
    function openFromTrigger() {
      setOriginOffset(computePanelOriginOffset())
      setOpen(true)
    }

    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOriginOffset(computePanelOriginOffset())
        setOpen((current) => {
          if (current) {
            setQuery("")
            setCursor(0)
          }
          return !current
        })
      } else if (event.key === "Escape") {
        closePalette()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("pinakalp:open-search", openFromTrigger)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("pinakalp:open-search", openFromTrigger)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const id = window.requestAnimationFrame(() => inputRef.current?.focus())
    return () => window.cancelAnimationFrame(id)
  }, [open])

  // The input stays instant; only the list waits for a pause in typing.
  useEffect(() => {
    const id = window.setTimeout(() => setFilterQuery(query), query.trim() ? 120 : 0)
    return () => window.clearTimeout(id)
  }, [query])

  const appliedQuery = query.trim() ? filterQuery : ""
  const matches = useMemo(() => filterEntries(appliedQuery), [appliedQuery])

  function selectEntry(entry: SearchEntry) {
    closePalette()
    navigate(entry.targetPath)
  }

  if (!open) return null

  return (
    <div
      className="cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search engineering capabilities"
      onClick={closePalette}
    >
      <div
        className="cmdk-panel"
        style={
          {
            "--cmdk-dx": `${originOffset.dx}px`,
            "--cmdk-dy": `${originOffset.dy}px`,
          } as React.CSSProperties
        }
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cmdk-input-row">
          <Search aria-hidden="true" size={16} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            placeholder="Search 13 domains and 115 services (ERP, RAG, WAF, Scraper, Cloud)..."
            aria-label="Search services"
            onChange={(event) => {
              setQuery(event.target.value)
              setCursor(0)
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault()
                setFilterQuery(query)
                setCursor((current) => Math.min(current + 1, Math.max(filterEntries(query).length - 1, 0)))
              } else if (event.key === "ArrowUp") {
                event.preventDefault()
                setCursor((current) => Math.max(current - 1, 0))
              } else if (event.key === "Enter") {
                // Enter can beat the debounce, so match what was typed and not the list still on screen.
                const entry = filterEntries(query)[cursor]
                if (!entry) return
                event.preventDefault()
                selectEntry(entry)
              }
            }}
          />
          <button type="button" className="cmdk-esc" onClick={closePalette}>
            ESC
          </button>
        </div>

        <ul className="cmdk-list" role="listbox">
          {matches.length === 0 ? (
            <li className="cmdk-empty">
              <span>No exact match in the 115-service catalog.</span>
              <button
                type="button"
                className="cmdk-custom-btn"
                onClick={() => {
                  const text = query.trim()
                  closePalette()
                  navigate(text ? `/request?service=${encodeURIComponent(text)}` : "/request")
                }}
              >
                Scope custom request
                <ArrowUpRight size={14} />
              </button>
            </li>
          ) : (
            matches.map((entry, index) => (
              <li key={`${entry.domainId}-${entry.kind}-${entry.title}`}>
                <button
                  type="button"
                  role="option"
                  aria-selected={index === cursor}
                  className={index === cursor ? "cmdk-item is-active" : "cmdk-item"}
                  onMouseEnter={() => setCursor(index)}
                  onClick={() => selectEntry(entry)}
                >
                  <div>
                    <span className="cmdk-kind mono-tag">{entry.kind}</span>
                    <strong>{entry.title}</strong>
                    <p>{entry.subtitle}</p>
                  </div>
                  <span className="cmdk-floor mono-tag">{entry.badge}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}
