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

    const updateVisibility = () => {
      const currentY = window.scrollY
      const heroEl = document.querySelector<HTMLElement>(".hero-exec")
      const heroH = heroEl ? heroEl.getBoundingClientRect().height : window.innerHeight
      const inHero = currentY < heroH * 0.85

      const dy = currentY - lastYRef.current
      lastYRef.current = currentY

      if (inHero) {
        upwardDeltaRef.current = 0
        setVisible(true)
        return
      }

      if (dy < 0) {
        upwardDeltaRef.current += -dy
        if (upwardDeltaRef.current > 36) {
          setVisible(true)
        }
      } else if (dy > 10) {
        upwardDeltaRef.current = 0
        setVisible(false)
      }
    }

    updateVisibility()
    window.addEventListener("scroll", updateVisibility, { passive: true })
    window.addEventListener("resize", updateVisibility, { passive: true })
    return () => {
      window.removeEventListener("scroll", updateVisibility)
      window.removeEventListener("resize", updateVisibility)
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
