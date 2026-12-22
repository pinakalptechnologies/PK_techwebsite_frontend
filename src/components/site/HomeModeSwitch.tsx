import { useEffect, useRef, useState, type MouseEvent } from "react"
import { Link, useLocation } from "react-router-dom"

export function HomeModeSwitch() {
  const location = useLocation()
  const isHomeRoute = location.pathname === "/" || location.pathname === "/tech"
  const [visible, setVisible] = useState(true)
  const [pendingMode, setPendingMode] = useState<"exec" | "tech" | null>(null)
  const lastYRef = useRef(0)
  const upwardDeltaRef = useRef(0)

  useEffect(() => {
    setPendingMode(null)
  }, [location.pathname])

  useEffect(() => {
    if (typeof window === "undefined" || !isHomeRoute) return

    lastYRef.current = window.scrollY
    upwardDeltaRef.current = 0

    let raf = 0
    let heroH = window.innerHeight
    const heroEl = document.querySelector<HTMLElement>(".hero-exec")

    const syncHeroHeight = () => {
      heroH = heroEl ? heroEl.getBoundingClientRect().height : window.innerHeight
    }

    const updateVisibility = () => {
      raf = 0
      const currentY = window.scrollY
      const inHero = currentY < heroH * 0.85

      const dy = currentY - lastYRef.current
      lastYRef.current = currentY

      if (inHero) {
        upwardDeltaRef.current = 0
        setVisible((prev) => (prev ? prev : true))
        return
      }

      if (dy < 0) {
        upwardDeltaRef.current += -dy
        if (upwardDeltaRef.current > 36) {
          setVisible((prev) => (prev ? prev : true))
        }
      } else if (dy > 10) {
        upwardDeltaRef.current = 0
        setVisible((prev) => (prev ? false : prev))
      }
    }

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(updateVisibility)
    }

    const onResize = () => {
      syncHeroHeight()
      schedule()
    }

    const ro =
      typeof ResizeObserver !== "undefined" && heroEl
        ? new ResizeObserver(onResize)
        : null
    if (ro && heroEl) ro.observe(heroEl)

    syncHeroHeight()
    updateVisibility()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      ro?.disconnect()
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", onResize)
    }
  }, [isHomeRoute, location.pathname])

  if (!isHomeRoute) return null

  const activeMode: "exec" | "tech" =
    pendingMode ?? (location.pathname === "/tech" ? "tech" : "exec")
  const isTech = activeMode === "tech"

  function handleSelect(event: MouseEvent<HTMLAnchorElement>, targetMode: "exec" | "tech", to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return
    }
    event.preventDefault()
    if (targetMode === activeMode && location.pathname === to) return
    setPendingMode(targetMode)
    window.dispatchEvent(new CustomEvent("pinakalp:mode-morph", { detail: { to } }))
  }

  return (
    <nav
      className={[
        "home-mode-switch",
        visible ? "is-visible" : "",
        isTech ? "is-tech" : "is-exec",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label="Homepage view mode"
    >
      <span className="mode-thumb" aria-hidden="true" />
      <Link
        to="/"
        className={!isTech ? "mode-btn is-active" : "mode-btn"}
        aria-current={location.pathname === "/" ? "page" : undefined}
        onClick={(event) => handleSelect(event, "exec", "/")}
      >
        EXEC
      </Link>
      <Link
        to="/tech"
        className={isTech ? "mode-btn is-active" : "mode-btn"}
        aria-current={location.pathname === "/tech" ? "page" : undefined}
        onClick={(event) => handleSelect(event, "tech", "/tech")}
      >
        TECH
      </Link>
    </nav>
  )
}
