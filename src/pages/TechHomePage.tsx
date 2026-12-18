import { ArrowLeft, ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"

import { SeoHead } from "@/components/site/SeoHead"

export function TechHomePage() {
  return (
    <>
      <SeoHead
        title="Pinakalp Technical Mode — Architecture Overview"
        description="Technical architecture mode for Pinakalp systems engineering across PostgreSQL, FastAPI, applied AI, scrapers, and zero-trust cloud infrastructure."
        path="/tech"
      />
      <main className="tech-placeholder-main">
        <section className="tech-placeholder-stage" aria-label="Technical home preview">
          <div className="tech-placeholder-card">
            <span className="mono-tag tech-kicker">TECH HOME // ARCHITECTURE MODE</span>
            <h1>Technical Systems View</h1>
            <p>
              Dedicated architecture-first homepage view for CTOs and engineering leads—covering stack boundaries,
              APIs, security posture, and telemetry. Use the EXEC | TECH switcher below to return to the Client
              Executive Home or explore all 115 capabilities directly.
            </p>
            <div className="tech-placeholder-actions">
              <Link className="service-request" to="/">
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back to Executive Home</span>
              </Link>
              <Link className="twin-pill" to="/services">
                <span className="twin-pill-label">Explore Systems Directory</span>
                <span className="twin-pill-circle" aria-hidden="true">
                  <ArrowUpRight size={15} />
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
