import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
} from "react"
import { ArrowRight, Check, Copy } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"

import { SeoHead } from "@/components/site/SeoHead"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  CONTACT_METHODS,
  SERVICE_PILLS,
  SITE_URL,
  pillFor,
} from "@/content/siteCore"
import {
  clearReceipt,
  extractFirstName,
  readReceipt,
  saveReceipt,
  type RequestReceipt,
} from "@/lib/requestReceipt"

// Lean WebGL2 terrain shader lives in this chunk (no Three.js dependency).
const LazyGLSLHills = lazy<ComponentType<{ className?: string }>>(() =>
  import("@/components/ui/glsl-hills")
    .then((module) => ({ default: module.GLSLHills }))
    .catch(() => ({ default: () => null })),
)

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[]
  }
}

function errorText(body: unknown) {
  if (!body || typeof body !== "object" || !("detail" in body)) return "Could not save that request"
  const detail = (body as { detail: unknown }).detail
  if (typeof detail === "string") return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item) => (item && typeof item === "object" && "msg" in item ? String(item.msg) : ""))
      .filter(Boolean)
      .join(" ")
      .replace(/^Value error,\s*/i, "")
  }
  return "Could not save that request"
}

export function RequestPage({ Hills = LazyGLSLHills }: { Hills?: ComponentType<{ className?: string }> }) {
  const [params] = useSearchParams()
  const serviceQuery = params.get("service") ?? ""
  const utmSource = params.get("utm_source") ?? ""
  const initialPill = useMemo(() => (serviceQuery ? pillFor(serviceQuery) : ""), [serviceQuery])
  const [name, setName] = useState("")
  const [company, setCompany] = useState("")
  const [code, setCode] = useState("+91")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [selected, setSelected] = useState<string[]>(() => (serviceQuery ? [pillFor(serviceQuery)] : []))
  const [contact, setContact] = useState("")
  const [website, setWebsite] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  // Initialized to null so SSR HTML and initial client hydration match exactly.
  const [receipt, setReceipt] = useState<RequestReceipt | null>(null)
  const [instantSeal, setInstantSeal] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState("")
  const dossierHeadingRef = useRef<HTMLHeadingElement>(null)
  const copyTimerRef = useRef<number | null>(null)
  const focusTimerRef = useRef<number | null>(null)

  useIsomorphicLayoutEffect(() => {
    const stored = readReceipt()
    if (stored) {
      setReceipt(stored)
      setInstantSeal(true)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current)
    }
  }, [])

  function toggleService(value: string) {
    setSelected((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    )
  }

  async function onCopyReference() {
    if (!receipt?.clientId) return
    setCopyError("")
    try {
      await navigator.clipboard.writeText(receipt.clientId)
      setCopied(true)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null
        setCopied(false)
      }, 1800)
    } catch {
      setCopyError("Could not copy reference ID")
    }
  }

  function onResetRequest() {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current)
      focusTimerRef.current = null
    }
    clearReceipt()
    setCopied(false)
    setCopyError("")
    setInstantSeal(false)
    setReceipt(null)
    setError("")
    setName("")
    setCompany("")
    setPhone("")
    setEmail("")
    setSelected(initialPill ? [initialPill] : [])
    setContact("")
    setWebsite("")
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const fullPhone = `${code.trim()} ${phone.trim()}`.trim()
    const totalDigits = fullPhone.replace(/\D/g, "")
    if (!phone.trim() || totalDigits.length < 8) {
      setError("Enter a valid phone / WhatsApp number (minimum 8 digits)")
      return
    }
    setSaving(true)
    setError("")
    const services = [...selected]
    if (serviceQuery && !services.includes(serviceQuery)) services.push(serviceQuery)
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          company_name: company,
          phone: fullPhone,
          email,
          message: "",
          services,
          budget_range: "",
          preferred_contact: contact,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          source_page: typeof window !== "undefined" ? window.location.pathname : "/request",
          utm_source: utmSource,
          website_url: website,
        }),
      })
      const body: unknown = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(errorText(body))
      }
      const clientId =
        body && typeof body === "object" && "client_id" in body && typeof body.client_id === "string"
          ? body.client_id.trim()
          : ""
      const nextReceipt: RequestReceipt = {
        firstName: extractFirstName(name),
        clientId,
        preferredContact: contact || "phone / WhatsApp",
        servicesCount: services.length,
        submittedAt: new Date().toISOString(),
      }
      if (typeof window !== "undefined") {
        window.dataLayer?.push({
          event: "pinakalp_request_submitted",
          services_count: services.length,
        })
      }
      // Persist only real submissions (honeypot returns 200 without client_id).
      if (clientId) {
        saveReceipt(nextReceipt)
      }
      setInstantSeal(false)
      setReceipt(nextReceipt)
      if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current)
      focusTimerRef.current = window.setTimeout(() => {
        focusTimerRef.current = null
        dossierHeadingRef.current?.focus({ preventScroll: true })
      }, 520)
    } catch (err) {
      const text = err instanceof Error ? err.message : "Could not save that request"
      setError(text)
    } finally {
      setSaving(false)
    }
  }

  const isSealed = receipt !== null
  const headline = receipt?.firstName
    ? `We appreciate your commitment, ${receipt.firstName}.`
    : "We appreciate your commitment."
  const contactLabel = receipt?.preferredContact || "phone / WhatsApp"

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Send a request", item: `${SITE_URL}/request` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      name: "Pinakalp",
      url: `${SITE_URL}/request`,
      description:
        "Open-ended custom engineering project scoping for web software, AI, scrapers, security, cloud, and Web3 systems.",
      areaServed: ["IN", "Worldwide"],
    },
  ]

  return (
    <>
      <SeoHead
        title="Start a Project — Open Scoping | Pinakalp"
        description="Scope custom web software, AI agents, scrapers, security, or cloud infrastructure with Pinakalp. Open-ended brief routed directly to our engineering team."
        path="/request"
        schemas={schemas}
      />
      <main className="sheet request-sheet">
        <Suspense fallback={null}>
          <Hills className="request-hills-bg" />
        </Suspense>
        <div className="request-hero-inner">
          <div
            className={[
              "request-head-collapse",
              isSealed ? "is-collapsed" : "",
              instantSeal ? "is-instant" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-hidden={isSealed}
          >
            <div className="request-collapse-inner">
              <header className="sheet-head request-split-head">
                <h1>Send a request</h1>
              </header>
            </div>
          </div>

          <div className={isSealed ? "request-split is-sealed" : "request-split"}>
            <section
              className="request-client-panel liquid-glass"
              aria-label={isSealed ? "Request confirmation" : "Client project brief"}
            >
              <div
                className={[
                  "request-form-collapse",
                  isSealed ? "is-collapsed" : "",
                  instantSeal ? "is-instant" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-hidden={isSealed}
                inert={isSealed}
              >
                <div className="request-collapse-inner">
                  <div className="request-client-head">
                    <h2>Project &amp; contact brief</h2>
                    <p>
                      Required: Name and Phone / WhatsApp. Company, Email, and quick pills are optional.
                    </p>
                  </div>

                  <form className="request-form" onSubmit={onSubmit}>
                    <div className="honeypot" aria-hidden="true">
                      <label htmlFor="website_url">Website</label>
                      <input
                        id="website_url"
                        name="website_url"
                        tabIndex={-1}
                        autoComplete="off"
                        value={website}
                        onChange={(event) => setWebsite(event.target.value)}
                      />
                    </div>

                    <div className="request-underline-grid">
                      <div className="request-field">
                        <Label htmlFor="name">Full name *</Label>
                        <Input
                          id="name"
                          placeholder="Your name"
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          required
                        />
                      </div>
                      <div className="request-field">
                        <Label htmlFor="company">Company / brand name (optional)</Label>
                        <Input
                          id="company"
                          placeholder="Company or venture"
                          value={company}
                          onChange={(event) => setCompany(event.target.value)}
                        />
                      </div>
                    </div>

                    <div className="request-underline-grid">
                      <div className="request-field">
                        <Label htmlFor="phone">Phone / WhatsApp *</Label>
                        <div className="phone-row">
                          <Input
                            id="code"
                            aria-label="Country code"
                            value={code}
                            onChange={(event) => setCode(event.target.value)}
                            inputMode="tel"
                            required
                          />
                          <Input
                            id="phone"
                            type="tel"
                            placeholder="98765 43210"
                            value={phone}
                            onChange={(event) => setPhone(event.target.value)}
                            inputMode="tel"
                            required
                          />
                        </div>
                      </div>
                      <div className="request-field">
                        <Label htmlFor="email">Company / contact email (optional)</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="you@company.com"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                        />
                      </div>
                    </div>

                    <fieldset className="choice-set">
                      <legend>Domains involved (optional)</legend>
                      <div className="choice-row">
                        {SERVICE_PILLS.map((pill) => (
                          <button
                            key={pill}
                            type="button"
                            className={selected.includes(pill) ? "choice is-on" : "choice"}
                            aria-pressed={selected.includes(pill)}
                            onClick={() => toggleService(pill)}
                          >
                            {pill}
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    <fieldset className="choice-set">
                      <legend>Preferred contact (optional)</legend>
                      <div className="choice-row">
                        {CONTACT_METHODS.map((item) => (
                          <button
                            key={item}
                            type="button"
                            className={contact === item ? "choice is-on" : "choice"}
                            aria-pressed={contact === item}
                            onClick={() => setContact((current) => (current === item ? "" : item))}
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    {error ? <p className="sheet-error">{error}</p> : null}
                    <button type="submit" className="twin-pill twin-pill-submit" disabled={saving}>
                      <span className="twin-pill-label">{saving ? "Saving..." : "Send"}</span>
                      <span className="twin-pill-circle" aria-hidden="true">
                        <ArrowRight size={15} />
                      </span>
                    </button>
                  </form>
                </div>
              </div>

              <div
                className={[
                  "request-dossier-collapse",
                  isSealed ? "is-open" : "",
                  instantSeal ? "is-instant" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-hidden={!isSealed}
                aria-live="polite"
                inert={!isSealed}
              >
                <div className="request-collapse-inner">
                  {receipt ? (
                    <div className="request-dossier">
                      <div className="request-seal-wrap" aria-hidden="true">
                        <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
                          <circle
                            className="request-seal-ring"
                            cx="28"
                            cy="28"
                            r="25"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                          />
                          <path
                            className="request-seal-check"
                            d="M18.5 28.5L25 35L38 21.5"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>

                      <div className="request-dossier-meta">
                        <span className="request-dossier-kicker">BRIEF SEALED</span>
                        {receipt.clientId ? (
                          <span className="request-ref-badge">{receipt.clientId}</span>
                        ) : null}
                      </div>

                      <h1
                        ref={dossierHeadingRef}
                        tabIndex={-1}
                        className="request-dossier-title"
                      >
                        {headline}
                      </h1>
                      <p className="request-dossier-sub">
                        Your project brief is in our queue and ready for direct engineering review.
                      </p>

                      <ol className="request-steps" aria-label="What happens next">
                        <li className="request-step">
                          <span className="request-step-num">01</span>
                          <span className="request-step-title">Brief received</span>
                          <span className="request-step-detail">
                            {receipt.clientId ? `Logged under ${receipt.clientId}` : "Logged securely"}
                          </span>
                        </li>
                        <li className="request-step">
                          <span className="request-step-num">02</span>
                          <span className="request-step-title">Engineering review</span>
                          <span className="request-step-detail">Scope &amp; architecture check</span>
                        </li>
                        <li className="request-step">
                          <span className="request-step-num">03</span>
                          <span className="request-step-title">Direct outreach</span>
                          <span className="request-step-detail">Via {contactLabel}</span>
                        </li>
                      </ol>

                      <div className="request-dossier-actions">
                        <Link className="twin-pill" to="/">
                          <span className="twin-pill-label">Back to home</span>
                          <span className="twin-pill-circle" aria-hidden="true">
                            <ArrowRight size={15} />
                          </span>
                        </Link>
                        {receipt.clientId ? (
                          <button
                            type="button"
                            className="request-secondary-pill"
                            onClick={onCopyReference}
                          >
                            {copied ? (
                              <>
                                <Check size={14} aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={14} aria-hidden="true" />
                                <span>Copy reference ID</span>
                              </>
                            )}
                          </button>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        className="request-reset-link"
                        onClick={onResetRequest}
                      >
                        Send another request
                      </button>
                      {copyError ? <p className="sheet-error" role="alert">{copyError}</p> : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </>
  )
}
