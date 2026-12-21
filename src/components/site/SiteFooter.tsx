import { ArrowLeft } from "lucide-react"
import { Link } from "react-router-dom"

const FOOTER_SECTORS = [
  { label: "Software", to: "/software" },
  { label: "AI", to: "/ai" },
  { label: "Data", to: "/data" },
  { label: "Security", to: "/security" },
]

const FOOTER_SERVICES = [
  { label: "Core Business Software", to: "/software#core-business-software" },
  { label: "AI, LLMs & Agents", to: "/ai#ai-llm-agents" },
  { label: "Scrapers & Extraction", to: "/data#scrapers-extraction" },
  { label: "Security & AI Defense", to: "/security#security-ai-defense" },
  { label: "E-Commerce & FinTech", to: "/software#ecommerce-fintech" },
  { label: "Cloud & DevOps", to: "/security#cloud-devops-networking" },
  { label: "Web & Browser Tools", to: "/security#web-platforms-comms" },
]

export function SiteFooter() {
  return (
    <footer className="site-footer site-footer-monumental">
      <div className="footer-upper-grid">
        <div className="footer-col" data-focus-pull="">
          <span className="footer-col-label mono-tag">SECTORS</span>
          <ul>
            {FOOTER_SECTORS.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col" data-focus-pull="">
          <span className="footer-col-label mono-tag">SERVICES</span>
          <ul>
            {FOOTER_SERVICES.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col" data-focus-pull="">
          <span className="footer-col-label mono-tag">STUDIO</span>
          <ul>
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <Link to="/tech">Tech Mode</Link>
            </li>
            <li>
              <Link to="/services">Services</Link>
            </li>
            <li>
              <Link to="/work">Work</Link>
            </li>
            <li>
              <Link to="/about">About</Link>
            </li>
            <li>
              <Link to="/request">Request</Link>
            </li>
          </ul>
        </div>

        <div className="footer-col footer-col-cta" data-focus-pull="">
          <span className="footer-col-label-lg">INTERESTED IN WORKING TOGETHER?</span>
          <a className="footer-email-link" href="mailto:contact@pinakalptechnologies.com">
            contact@pinakalptechnologies.com
          </a>
          <Link className="footer-begin-link" to="/request">
            <span>LET&apos;S BEGIN</span>
            <ArrowLeft size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="footer-monument">
        <p className="footer-rights mono-tag">© 2026 PINAKALP · ALL RIGHTS RESERVED</p>
        <div className="footer-wordmark-wrap" aria-hidden="true">
          <span className="footer-monument-wordmark">PINAKALP</span>
          <div className="footer-horizon-refract">
            <div className="edge-flare-layer edge-flare-l1" />
            <div className="edge-flare-layer edge-flare-l2" />
            <div className="edge-flare-layer edge-flare-l3" />
            <div className="edge-flare-layer edge-flare-l4" />
          </div>
        </div>
      </div>
    </footer>
  )
}
