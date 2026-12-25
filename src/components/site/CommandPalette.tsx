import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { ArrowUpRight, Search } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { pillarPathForSlug, serviceSlug } from "@/content/siteCore"
import { prefersReducedMotion } from "@/lib/media"

type SearchEntry = {
  kind: "Domain" | "Service"
  title: string
  subtitle: string
  targetPath: string
  domainId: string
  domainName: string
}

let cachedSearchIndex: SearchEntry[] | null = null
let loadingIndexPromise: Promise<SearchEntry[]> | null = null

function loadSearchIndex(): Promise<SearchEntry[]> {
  if (cachedSearchIndex) return Promise.resolve(cachedSearchIndex)
  if (!loadingIndexPromise) {
    loadingIndexPromise = import("@/content/site").then(({ domains }) => {
      cachedSearchIndex = domains.flatMap((domain) => {
        const pillarPath = pillarPathForSlug(domain.pillarSlug)
        return [
          {
            kind: "Domain",
            title: domain.name,
            subtitle: `${domain.pillar} · ${domain.services.length} services`,
            targetPath: `${pillarPath}#${domain.id}`,
            domainId: domain.id,
            domainName: domain.name,
          },
          ...domain.services.map((service) => ({
            kind: "Service" as const,
            title: service.name,
            subtitle: `${domain.name} — ${service.detail}`,
            targetPath: `${pillarPath}#${serviceSlug(service.name)}`,
            domainId: domain.id,
            domainName: domain.name,
          })),
        ]
      })
      return cachedSearchIndex
    })
  }
  return loadingIndexPromise
}

function filterEntries(index: SearchEntry[], query: string): SearchEntry[] {
  const q = query.trim().toLowerCase()
  if (!q || index.length === 0) return []
  return index
    .filter(
      (entry) =>
        entry.title.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        entry.domainName.toLowerCase().includes(q),
    )
    .slice(0, 14)
}

type AnchorRect = {
  top: number
  right: number
  width: number
  maxListHeight: number
}

function measureAnchor(): AnchorRect {
  if (typeof window === "undefined") {
    return { top: 10, right: 24, width: 380, maxListHeight: 420 }
  }
  const trigger = document.getElementById("nav-search-trigger")
  const rect = trigger?.getBoundingClientRect()
  if (!rect || (rect.width === 0 && rect.height === 0)) {
    const top = 12
    return {
      top,
      right: 16,
      width: Math.min(420, window.innerWidth - 32),
      maxListHeight: Math.max(180, Math.min(420, window.innerHeight - top - 72)),
    }
  }
  const navSectors = document.querySelector(".nav-sectors")
  const sectorsRight = navSectors?.getBoundingClientRect().right ?? 0
  const available = rect.right - (sectorsRight + 18)
  const width = Math.round(Math.min(420, Math.max(220, available)))
  const top = Math.round(rect.top)
  return {
    top,
    right: Math.max(12, Math.round(window.innerWidth - rect.right)),
    width,
    maxListHeight: Math.max(180, Math.min(420, window.innerHeight - top - 72)),
  }
}

const CLOSE_MS = 300

export function CommandPalette() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState<"closed" | "mounting" | "open" | "closing">("closed")
  const [anchor, setAnchor] = useState<AnchorRect>(measureAnchor)
  const [query, setQuery] = useState("")
  const [cursor, setCursor] = useState(0)
  const [resultsHeight, setResultsHeight] = useState(0)
  const [searchIndex, setSearchIndex] = useState<SearchEntry[]>(() => cachedSearchIndex ?? [])
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const closeTimerRef = useRef<number | null>(null)
  const openRafRef = useRef<number>(0)

  const clearTimers = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (openRafRef.current) {
      window.cancelAnimationFrame(openRafRef.current)
      openRafRef.current = 0
    }
  }

  const openPalette = useCallback(() => {
    clearTimers()
    void loadSearchIndex().then((index) => setSearchIndex(index))
    setAnchor(measureAnchor())
    if (prefersReducedMotion()) {
      setPhase("open")
      return
    }
    setPhase("mounting")
    openRafRef.current = window.requestAnimationFrame(() => {
      openRafRef.current = window.requestAnimationFrame(() => {
        openRafRef.current = 0
        setPhase("open")
      })
    })
  }, [])

  const closePalette = useCallback(() => {
    setPhase((current) => {
      if (current === "closed" || current === "closing") return current
      if (prefersReducedMotion()) {
        clearTimers()
        setQuery("")
        setCursor(0)
        return "closed"
      }
      clearTimers()
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null
        setPhase("closed")
        setQuery("")
        setCursor(0)
      }, CLOSE_MS)
      return "closing"
    })
  }, [])

  useEffect(() => {
    if (typeof document === "undefined") return
    if (phase !== "closed") {
      document.body.dataset.searchOpen = "true"
    } else {
      delete document.body.dataset.searchOpen
    }
    return () => {
      delete document.body.dataset.searchOpen
    }
  }, [phase])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setPhase((current) => {
          if (current === "open" || current === "mounting") {
            window.setTimeout(closePalette, 0)
            return current
          }
          window.setTimeout(openPalette, 0)
          return current
        })
      } else if (event.key === "Escape") {
        closePalette()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("pinakalp:open-search", openPalette)
    return () => {
      clearTimers()
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("pinakalp:open-search", openPalette)
    }
  }, [openPalette, closePalette])

  useEffect(() => {
    if (phase !== "open") return
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus())
    const onResize = () => setAnchor(measureAnchor())
    window.addEventListener("resize", onResize, { passive: true })
    window.addEventListener("scroll", onResize, { passive: true })
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("scroll", onResize)
    }
  }, [phase])

  useEffect(() => {
    if (typeof window === "undefined" || cachedSearchIndex) return
    const load = () => void loadSearchIndex().then((index) => setSearchIndex(index))
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 3000 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = window.setTimeout(load, 1200)
    return () => window.clearTimeout(timer)
  }, [])

  const hasQuery = query.trim().length > 0
  const matches = useMemo(() => filterEntries(searchIndex, query), [searchIndex, query])
  const isExpanded = phase === "open"
  const showResults = isExpanded && hasQuery

  // Measure the natural height of the filtered list so growing AND shrinking animate smoothly.
  useLayoutEffect(() => {
    if (!showResults) {
      setResultsHeight(0)
      return
    }
    const list = listRef.current
    if (!list) return
    const next = Math.min(list.scrollHeight, anchor.maxListHeight)
    setResultsHeight((prev) => (prev === next ? prev : next))
  }, [showResults, matches, anchor.maxListHeight])

  function selectEntry(entry: SearchEntry) {
    closePalette()
    navigate(entry.targetPath)
  }

  if (phase === "closed") return null

  return (
    <div
      className={isExpanded ? "cmdk-backdrop is-open" : "cmdk-backdrop"}
      role="dialog"
      aria-modal="true"
      aria-label="Search engineering capabilities"
      onClick={closePalette}
    >
      <div
        className={[
          "cmdk-panel",
          isExpanded ? "is-open" : "",
          showResults ? "has-query" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={
          {
            top: `${anchor.top}px`,
            right: `${anchor.right}px`,
            "--cmdk-w": `${anchor.width}px`,
            "--cmdk-list-max": `${anchor.maxListHeight}px`,
          } as CSSProperties
        }
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cmdk-input-row">
          <Search aria-hidden="true" size={15} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            placeholder="Search domains & services..."
            aria-label="Search services"
            onChange={(event) => {
              setQuery(event.target.value)
              setCursor(0)
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault()
                setCursor((current) => Math.min(current + 1, Math.max(matches.length - 1, 0)))
              } else if (event.key === "ArrowUp") {
                event.preventDefault()
                setCursor((current) => Math.max(current - 1, 0))
              } else if (event.key === "Enter") {
                const entry = matches[cursor]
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

        <div
          className={showResults ? "cmdk-results-wrap is-open" : "cmdk-results-wrap"}
          style={{ height: `${resultsHeight}px` }}
        >
          <ul ref={listRef} className="cmdk-list" role="listbox">
              {hasQuery && matches.length === 0 ? (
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
                      <span className="cmdk-kind mono-tag">{entry.kind}</span>
                      <strong>{entry.title}</strong>
                      <p>{entry.subtitle}</p>
                    </button>
                  </li>
                ))
              )}
            </ul>
        </div>
      </div>
    </div>
  )
}
