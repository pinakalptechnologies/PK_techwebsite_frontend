import { useMemo, useState, type FormEvent } from "react"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { SeoHead } from "@/components/site/SeoHead"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  CONTACT_METHODS,
  PASS_THROUGH_NOTICE,
  SERVICE_PILLS,
  SITE_URL,
  pillFor,
} from "@/content/site"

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

export function RequestPage() {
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
  const [message, setMessage] = useState("")
  const [contact, setContact] = useState("")
  const [website, setWebsite] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  function toggleService(value: string) {
    setSelected((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    )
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
          message,
          services,
          budget_range: "",
          preferred_contact: contact,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          source_page: typeof window !== "undefined" ? window.location.pathname : "/request",
          utm_source: utmSource,
          website_url: website,
        }),
      })
      if (!response.ok) {
        throw new Error(errorText(await response.json().catch(() => null)))
      }
      if (typeof window !== "undefined") {
        window.dataLayer?.push({
          event: "pinakalp_request_submitted",
          services_count: services.length,
        })
      }
      setName("")
      setCompany("")
      setPhone("")
      setEmail("")
      setSelected(initialPill ? [initialPill] : [])
      setMessage("")
      setContact("")
      setWebsite("")
      toast.success("Request saved")
    } catch (err) {
      const text = err instanceof Error ? err.message : "Could not save that request"
      setError(text)
      toast.error(text)
    } finally {
      setSaving(false)
    }
  }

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
        <header className="sheet-head request-split-head">
          <p className="mono-tag">Open-Ended Scoping · Custom Engineering</p>
          <h1>Send a request</h1>
          <p className="lede">
            No rigid dropdowns or locked packages. Share what you need built and we route an architecture brief
            directly to our team.
          </p>
        </header>

        <div className="request-split">
          <aside className="request-company-panel obsidian-surface" aria-label="Pinakalp company details">
            <div className="request-company-top">
              <span className="mono-tag request-studio-kicker">PINAKALP // TECHNOLOGIES</span>
              <h2>Precise execution of imagination.</h2>
              <p>
                Browser, cloud, AI, scraper, security, and Web3 software engineered cleanly around custom operational
                requirements.
              </p>
            </div>

            <dl className="request-company-facts">
              <div>
                <dt className="mono-tag">DIRECT DESK</dt>
                <dd>pinakalptechnologies.com · Intake routed via live engineering desk</dd>
              </div>
              <div>
                <dt className="mono-tag">CUSTOM SCOPING</dt>
                <dd>Architecture-first proposals shaped to workflow, scale &amp; security scope</dd>
              </div>
              <div>
                <dt className="mono-tag">PASS-THROUGH BILLING</dt>
                <dd>{PASS_THROUGH_NOTICE}</dd>
              </div>
              <div>
                <dt className="mono-tag">CHANNELS &amp; SURFACE</dt>
                <dd>WhatsApp · Phone Call · Email · Browser &amp; cloud systems only</dd>
              </div>
            </dl>

            <div className="request-company-foot">
              <Link className="request-catalog-link" to="/services">
                <span>Browse 13 domains &amp; 115 services</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </aside>

          <section className="request-client-panel" aria-label="Client project brief">
            <div className="request-client-head">
              <h2>Project &amp; contact brief</h2>
              <p>
                Required: Name, Phone / WhatsApp, and Project Description. Company, Email, and quick pills are
                optional.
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

              <div className="request-field">
                <Label htmlFor="message">Describe the work *</Label>
                <textarea
                  id="message"
                  placeholder="Share goals, workflows, integrations, target launch window, or existing bottlenecks..."
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  required
                  rows={4}
                  className="request-textarea"
                />
              </div>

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
          </section>
        </div>
      </main>
    </>
  )
}
