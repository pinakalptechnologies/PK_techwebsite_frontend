import { useState } from "react"
import { Link } from "react-router-dom"

import { SeoHead } from "@/components/site/SeoHead"
import { SITE_URL, TESTIMONIALS, caseStudies, type ViewMode } from "@/content/site"

function wrapLines(text: string, maxChars = 24): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ""
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= maxChars) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

export function WorkPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("executive")

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Work", item: `${SITE_URL}/work` },
      ],
    },
    ...caseStudies.map((study) => ({
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: study.title,
      description: study.problem,
      url: `${SITE_URL}/work#${study.id}`,
      author: { "@type": "Organization", name: "Pinakalp", url: SITE_URL },
      about: study.modules,
    })),
  ]

  return (
    <>
      <SeoHead
        title="Work — Engineering Case Studies | Pinakalp"
        description="Engineering post-mortems across custom ERP, AI prompt guardrails, and distributed data extraction."
        path="/work"
        schemas={schemas}
      />
      <main className="sheet">
        <header className="sheet-head">
          <div className="work-head">
            <div>
              <p className="mono-tag">Proof of Execution</p>
              <h1>Work</h1>
              <p className="lede">
                Production case studies across Software, AI, Data, and Security engineering.
              </p>
            </div>
            <div className="view-toggle" role="group" aria-label="Perspective toggle">
              <button
                type="button"
                className={viewMode === "executive" ? "is-on" : ""}
                aria-pressed={viewMode === "executive"}
                onClick={() => setViewMode("executive")}
              >
                Executive
              </button>
              <button
                type="button"
                className={viewMode === "technical" ? "is-on" : ""}
                aria-pressed={viewMode === "technical"}
                onClick={() => setViewMode("technical")}
              >
                Technical
              </button>
            </div>
          </div>
        </header>

        {caseStudies.map((study) => {
          const layers =
            viewMode === "executive" ? study.executiveArchitecture : study.technicalArchitecture
          const matchingQuote = TESTIMONIALS.find((item) => item.projectId === study.id)
          return (
            <article key={study.id} id={study.id} className="showcase obsidian-surface">
              {study.id === "ai-guardrails-ops" ? <span id="ai-agents" className="sr-only" aria-hidden="true" /> : null}
              {study.id === "distributed-data-fleet" ? <span id="market-etl" className="sr-only" aria-hidden="true" /> : null}
              <p className="mono-tag">{study.tag}</p>
              <h2>{study.title}</h2>
              <h3>Operational problem</h3>
              <p>{study.problem}</p>
              <h3>{viewMode === "executive" ? "Operational flow" : "System architecture"}</h3>
              <div className="proof-visual proof-visual-desktop" aria-hidden="true">
                <svg className="proof-svg-frame" viewBox="0 0 920 172" fill="none">
                  <line x1="120" y1="86" x2="800" y2="86" stroke="rgba(252,252,252,0.16)" strokeWidth="1.5" />
                  <line
                    className="proof-pulse"
                    x1="120"
                    y1="86"
                    x2="800"
                    y2="86"
                    stroke="rgba(255,255,255,0.72)"
                    strokeWidth="2"
                  />
                  {layers.map(([title, detail], idx) => {
                    const x = 18 + idx * 230
                    const lines = wrapLines(detail, 24)
                    return (
                      <g key={title} transform={`translate(${x}, 18)`}>
                        <rect
                          width="202"
                          height="136"
                          rx="14"
                          fill="#090D16"
                          stroke="rgba(255,255,255,0.16)"
                        />
                        <text
                          x="16"
                          y="28"
                          fill="rgba(255,255,255,0.62)"
                          fontSize="11.5"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {`0${idx + 1} / LAYER`}
                        </text>
                        <text
                          x="16"
                          y="52"
                          fill="#fcfcfc"
                          fontSize="14.5"
                          fontWeight="600"
                          fontFamily="Inter, sans-serif"
                        >
                          {title}
                        </text>
                        <text
                          x="16"
                          y="76"
                          fill="rgba(252,252,252,0.72)"
                          fontSize="11.5"
                          fontFamily="Inter, sans-serif"
                        >
                          {lines.map((line, lineIdx) => (
                            <tspan key={line} x="16" dy={lineIdx === 0 ? "0" : "15"}>
                              {line}
                            </tspan>
                          ))}
                        </text>
                      </g>
                    )
                  })}
                </svg>
              </div>
              <ol className="proof-visual-mobile" aria-label={viewMode === "executive" ? "Operational flow layers" : "System architecture layers"}>
                {layers.map(([title, detail], idx) => (
                  <li key={title}>
                    <span className="mono-tag">{`0${idx + 1} / LAYER`}</span>
                    <strong>{title}</strong>
                    <p>{detail}</p>
                  </li>
                ))}
              </ol>
              <h3>Core modules</h3>
              <ul className="service-tags light-tags">
                {study.modules.map((item) => (
                  <li key={item} className="mono-tag">
                    {item}
                  </li>
                ))}
              </ul>
              <h3>{viewMode === "executive" ? "Business outcome" : "Technical execution"}</h3>
              <p className="outcome">{study.headlineMetric}</p>
              <p>{viewMode === "executive" ? study.executiveOutcome : study.technicalOutcome}</p>
              {matchingQuote ? (
                <blockquote className="work-testimonial">
                  <p className="work-testimonial-quote">&ldquo;{matchingQuote.quote}&rdquo;</p>
                  <footer className="work-testimonial-meta">
                    <span className="work-testimonial-author">{matchingQuote.authorName}</span>
                    <span className="mono-tag">
                      {matchingQuote.role} · {matchingQuote.company}
                    </span>
                  </footer>
                </blockquote>
              ) : null}
              <div className="service-actions" style={{ marginLeft: 0, marginBottom: 0 }}>
                <Link className="service-request" to={`/request?service=${encodeURIComponent(study.title)}`}>
                  Scope a similar build
                </Link>
              </div>
            </article>
          )
        })}

        <article id="elfoxis" className="showcase obsidian-surface work-anchor-card">
          <p className="mono-tag">Featured Project 02 · Website</p>
          <h2>Elfoxis</h2>
          <p>Custom web platform engineered for Elfoxis.</p>
          <div className="service-actions" style={{ marginLeft: 0, marginBottom: 0 }}>
            <Link className="service-request" to="/request?service=Elfoxis%20Website">
              Scope a similar build
            </Link>
          </div>
        </article>

        <article id="vedrise-crm" className="showcase obsidian-surface work-anchor-card">
          <p className="mono-tag">Featured Project 03 · CRM</p>
          <h2>Vedrise CRM</h2>
          <p>Custom CRM system engineered for Vedrise Ventures.</p>
          <div className="service-actions" style={{ marginLeft: 0, marginBottom: 0 }}>
            <Link className="service-request" to="/request?service=Vedrise%20CRM">
              Scope a similar build
            </Link>
          </div>
        </article>
      </main>
    </>
  )
}
