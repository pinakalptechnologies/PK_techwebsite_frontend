export const SITE_URL = "https://pinakalptechnologies.com"

export const SERVICE_PILLS = [
  "Core Business Software",
  "AI & Agents",
  "Scrapers & Data",
  "Security & Cloud",
  "Surveillance / CV",
  "Web / E-Commerce",
  "Custom / Other",
] as const

export const CONTACT_METHODS = ["WhatsApp", "Phone Call", "Email"] as const

export type ViewMode = "executive" | "technical"

export type ExecutivePillar = {
  number: string
  slug: string
  title: string
  executiveSummary: string
  technicalSummary: string
  tags: string[]
  domainCount: number
  serviceCount: number
}

export const executivePillars: ExecutivePillar[] = [
  {
    number: "01",
    slug: "enterprise-core",
    title: "Software",
    executiveSummary:
      "Replace fragmented spreadsheets and off-the-shelf seat taxes with custom ERPs, CRMs, B2B commerce portals, and vertical operating systems engineered around your exact margins and approvals.",
    technicalSummary:
      "Multi-tenant RBAC, transactional PostgreSQL ledgers, FastAPI/Node service boundaries, GST/payment reconciliation webhooks, and zero-downtime browser portals.",
    tags: ["ERP", "CRM / WMS", "B2B Commerce", "Vertical Systems"],
    domainCount: 3,
    serviceCount: 29,
  },
  {
    number: "02",
    slug: "applied-ai-vision",
    title: "AI",
    executiveSummary:
      "Deploy private AI search over company documents, WhatsApp and voice support agents, automated OCR, and browser-based CCTV/PPE analytics that cut manual overhead without exposing internal data.",
    technicalSummary:
      "Hybrid vector + BM25 RAG, MCP tool connectors, open-weight self-hosted LLMs, low-latency RTSP/WebRTC video pipelines, and deterministic eval/guardrail gates.",
    tags: ["Private RAG", "Voice & MCP", "Cloud VMS", "PPE & ANPR"],
    domainCount: 2,
    serviceCount: 21,
  },
  {
    number: "03",
    slug: "data-scrapers-automation",
    title: "Data",
    executiveSummary:
      "Turn messy competitor catalogs, regulatory portals, and disconnected internal tools into reliable live feeds, clean executive BI dashboards, and automated back-office workflows.",
    technicalSummary:
      "Distributed headless browser grids, residential proxy rotation, Change Data Capture ETL/ELT, S3-compatible object clusters, and idempotent REST/GraphQL/gRPC orchestrators.",
    tags: ["Crawlers", "ETL / CDC", "REST / gRPC", "Cloud RPA"],
    domainCount: 3,
    serviceCount: 26,
  },
  {
    number: "04",
    slug: "security-cloud-web3",
    title: "Security",
    executiveSummary:
      "Harden applications, AI endpoints, and cloud networks while shipping high-speed web platforms, programmatic SEO/GEO growth engines, and tamper-proof cryptographic audit systems.",
    technicalSummary:
      "WAF/SIEM/SOAR defense, prompt firewalls, Terraform IaC, Kubernetes, WireGuard/Tailscale mesh, Core Web Vitals SSR/PWA platforms, and verifiable on-chain indexers.",
    tags: ["WAF / SIEM", "Prompt Firewall", "K8s & IaC", "SEO / Web3"],
    domainCount: 5,
    serviceCount: 39,
  },
]

export type NavDomain = {
  id: string
  shortTitle: string
  pillarSlug: ExecutivePillar["slug"]
  pillar: ExecutivePillar["title"]
  serviceCount: number
}

export const NAV_DOMAINS: NavDomain[] = [
  { id: "core-business-software", shortTitle: "Core Business Software", pillarSlug: "enterprise-core", pillar: "Software", serviceCount: 15 },
  { id: "ecommerce-fintech", shortTitle: "E-Commerce & FinTech", pillarSlug: "enterprise-core", pillar: "Software", serviceCount: 8 },
  { id: "industry-verticals", shortTitle: "Vertical Systems", pillarSlug: "enterprise-core", pillar: "Software", serviceCount: 6 },
  { id: "ai-llm-agents", shortTitle: "AI, LLMs & Agents", pillarSlug: "applied-ai-vision", pillar: "AI", serviceCount: 12 },
  { id: "surveillance-cv", shortTitle: "Vision & Surveillance", pillarSlug: "applied-ai-vision", pillar: "AI", serviceCount: 9 },
  { id: "scrapers-extraction", shortTitle: "Scrapers & Extraction", pillarSlug: "data-scrapers-automation", pillar: "Data", serviceCount: 10 },
  { id: "databases-data", shortTitle: "Databases & Data Eng.", pillarSlug: "data-scrapers-automation", pillar: "Data", serviceCount: 9 },
  { id: "apis-automation", shortTitle: "APIs & Automation", pillarSlug: "data-scrapers-automation", pillar: "Data", serviceCount: 7 },
  { id: "security-ai-defense", shortTitle: "Security & AI Defense", pillarSlug: "security-cloud-web3", pillar: "Security", serviceCount: 14 },
  { id: "cloud-devops-networking", shortTitle: "Cloud & DevOps", pillarSlug: "security-cloud-web3", pillar: "Security", serviceCount: 7 },
  { id: "web-platforms-comms", shortTitle: "Web & Browser Tools", pillarSlug: "security-cloud-web3", pillar: "Security", serviceCount: 7 },
  { id: "marketing-seo-growth", shortTitle: "Marketing & SEO Tech", pillarSlug: "security-cloud-web3", pillar: "Security", serviceCount: 7 },
  { id: "blockchain-web3", shortTitle: "Blockchain & Web3", pillarSlug: "security-cloud-web3", pillar: "Security", serviceCount: 4 },
]

export function serviceSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

const PILLAR_PATHS: Record<string, string> = {
  "enterprise-core": "/software",
  "applied-ai-vision": "/ai",
  "data-scrapers-automation": "/data",
  "security-cloud-web3": "/security",
  software: "/software",
  ai: "/ai",
  data: "/data",
  security: "/security",
}

export function pillarPathForSlug(pillarSlug: string): string {
  return PILLAR_PATHS[pillarSlug] ?? "/software"
}

const knownServices: Record<string, (typeof SERVICE_PILLS)[number]> = {
  software: "Core Business Software",
  ai: "AI & Agents",
  data: "Scrapers & Data",
  security: "Security & Cloud",
  "core business systems": "Core Business Software",
  "core business software": "Core Business Software",
  "enterprise core & erp": "Core Business Software",
  "industry-specific vertical systems": "Core Business Software",
  "ai, llms & autonomous agents": "AI & Agents",
  "ai, llm models & agentic systems": "AI & Agents",
  "applied ai & computer vision": "AI & Agents",
  "scrapers, apis & data pipelines": "Scrapers & Data",
  "scrapers, crawlers & data extraction": "Scrapers & Data",
  "apis, integrations & workflow automation": "Scrapers & Data",
  "databases, storage & data engineering": "Scrapers & Data",
  "data, scrapers & automation": "Scrapers & Data",
  "security, cloud & computer vision": "Security & Cloud",
  "security, firewalls & ai defense": "Security & Cloud",
  "cloud infrastructure, devops & networking": "Security & Cloud",
  "security, cloud & web3": "Security & Cloud",
  "surveillance, computer vision & cloud monitoring": "Surveillance / CV",
  "web platforms, commerce & verticals": "Web / E-Commerce",
  "web platforms, browser tools & communications": "Web / E-Commerce",
  "e-commerce, marketplaces & fintech": "Web / E-Commerce",
  "marketing, seo & growth tech": "Web / E-Commerce",
  "blockchain, web3 & cryptographic services": "Web / E-Commerce",
}

export function pillFor(value: string): (typeof SERVICE_PILLS)[number] {
  const text = value.trim().toLowerCase()
  const known = knownServices[text]
  if (known) return known
  const exact = SERVICE_PILLS.find((pill) => pill.toLowerCase() === text)
  if (exact) return exact
  if (
    text.includes("surveillance") ||
    text.includes("cctv") ||
    text.includes("computer vision") ||
    text.includes("vms") ||
    text.includes("anpr") ||
    text.includes("ppe")
  ) {
    return "Surveillance / CV"
  }
  if (
    text.includes("scraper") ||
    text.includes("crawler") ||
    text.includes("pipeline") ||
    text.includes("api") ||
    text.includes("database") ||
    text.includes("etl") ||
    text.includes("rpa")
  ) {
    return "Scrapers & Data"
  }
  if (
    text.includes("security") ||
    text.includes("firewall") ||
    text.includes("cloud") ||
    text.includes("devops") ||
    text.includes("waf") ||
    text.includes("siem") ||
    text.includes("kubernetes")
  ) {
    return "Security & Cloud"
  }
  if (text.includes("ai") || text.includes("llm") || text.includes("agent") || text.includes("rag") || text.includes("ocr")) {
    return "AI & Agents"
  }
  if (
    text.includes("web") ||
    text.includes("commerce") ||
    text.includes("fintech") ||
    text.includes("browser") ||
    text.includes("web3") ||
    text.includes("blockchain") ||
    text.includes("marketing") ||
    text.includes("seo") ||
    text.includes("pwa")
  ) {
    return "Web / E-Commerce"
  }
  if (
    text.includes("erp") ||
    text.includes("business") ||
    text.includes("crm") ||
    text.includes("vertical") ||
    text.includes("hrms") ||
    text.includes("wms") ||
    text.includes("scm") ||
    text.includes("saas")
  ) {
    return "Core Business Software"
  }
  return "Custom / Other"
}

export type ClientLogoSlot = {
  id: string
  name: string
  /** Without a file, the tile shows the name as text. */
  logoSrc?: string
  /** Resting-state file for logos whose detail disappears in a plain silhouette. */
  monoSrc?: string
  logoHeight?: number
  /** The first color is the hover color. Sharda Darshan leads with a lighter blue than its logo, and Sai Daya Steel is a placeholder. */
  pixelColors: string[]
}

export {
  TESTIMONIALS,
  TESTIMONIAL_PLACEHOLDERS,
  type Testimonial,
} from "./testimonials"

export const CLIENT_LOGOS: ClientLogoSlot[] = [
  { id: "client-01", name: "Shrusti", logoSrc: "/clients/shrusti.webp", monoSrc: "/clients/shrusti-mono.webp", logoHeight: 34, pixelColors: ["#d41102", "#f1e308"] },
  { id: "client-02", name: "Future Easy", pixelColors: ["#f97316", "#ffc4a6", "#fcf3d1"] },
  { id: "client-03", name: "Sharda Darshan", pixelColors: ["#3b82f6", "#30579c", "#b5af93"] },
  { id: "client-04", name: "Ved Rise Ventures", logoSrc: "/clients/ved-rise.webp", logoHeight: 46, pixelColors: ["#f6c456", "#dba338", "#fbe086"] },
  { id: "client-05", name: "Aj Eventz", logoSrc: "/clients/aj-eventz.webp", logoHeight: 48, pixelColors: ["#fa64ac", "#6cd9d2", "#fff37c", "#813e7e"] },
  { id: "client-06", name: "APR Accessories", logoSrc: "/clients/apr.webp", logoHeight: 48, pixelColors: ["#21c1ff", "#3482d6", "#3f59b0"] },
  { id: "client-07", name: "Ikon Pest Control", logoSrc: "/clients/ikon.webp", monoSrc: "/clients/ikon-mono.webp", logoHeight: 46, pixelColors: ["#f7cd40", "#f4d156", "#a1a2a4"] },
  { id: "client-08", name: "GiftAura", logoSrc: "/clients/giftaura.webp", logoHeight: 52, pixelColors: ["#c2a462", "#a4905c"] },
  { id: "client-09", name: "Ashtarik Technology", logoSrc: "/clients/ashtarik.webp", logoHeight: 30, pixelColors: ["#16d088", "#33ad7d", "#e3eaee"] },
  { id: "client-10", name: "Shriviz47", pixelColors: ["#ea840c", "#e96109", "#edab28"] },
  { id: "client-11", name: "Sai Daya Steel", pixelColors: ["#cbd5e1", "#94a3b8", "#64748b"] },
  { id: "client-12", name: "hatt india", logoSrc: "/clients/hatt.webp", logoHeight: 36, pixelColors: ["#3ac9f3", "#0286c1", "#a5e8f9"] },
]

export type FeaturedProjectCard = {
  number: string
  id: string
  title: string
  summary: string
  tags: string[]
  to: string
  visual: "steel-ops" | "ai-assistant" | "market-intel"
  videoSrc: string | null
}

export const FEATURED_PROJECTS: FeaturedProjectCard[] = [
  {
    number: "01",
    id: "featured-steel-ops",
    title: "ERP",
    summary:
      "Unified raw-material tracking, plant floor approvals, ready-stock inventory, and dispatch billing into one shared browser system—ending hidden material leakage across factories.",
    tags: ["Custom Operations System", "Multi-Plant Inventory", "Executive Visibility"],
    to: "/work#steel-erp",
    visual: "steel-ops",
    videoSrc: null,
  },
  {
    number: "02",
    id: "featured-elfoxis",
    title: "Elfoxis",
    summary: "Elfoxis website.",
    tags: ["Website"],
    to: "/work#elfoxis",
    visual: "ai-assistant",
    videoSrc: null,
  },
  {
    number: "03",
    id: "featured-vedrise-crm",
    title: "Vedrise CRM",
    summary: "Vedrise CRM.",
    tags: ["CRM"],
    to: "/work#vedrise-crm",
    visual: "market-intel",
    videoSrc: null,
  },
]

export type FounderFaq = {
  question: string
  answer: string
}

export const FOUNDER_FAQS: FounderFaq[] = [
  {
    question: "How does a project start?",
    answer:
      "With a discovery conversation about your workflows, bottlenecks, and integrations. We then write a blueprint covering system structure, user roles, and delivery phases, specific to how your operation runs.",
  },
  {
    question: "Who owns the code and accounts?",
    answer:
      "You do, from day one. Source code, databases, domains, and cloud accounts are created in your company's name. Servers, AI usage, and third-party services are billed directly to your accounts, with no markup.",
  },
  {
    question: "Why build custom software instead of buying a tool?",
    answer:
      "Off-the-shelf tools ask your team to fit their templates and charge more for every user you add. Custom software follows your own approval chains, brings scattered tools into one system, and changes only when you decide.",
  },
  {
    question: "How long does delivery take?",
    answer:
      "Every engagement runs in four stages: Architecture Blueprint, Core Systems Build, Hardening and Review, and Production Handover. Focused automations and portals ship in weeks. Larger platforms ship in phases, each checked in real operation before the next begins.",
  },
  {
    question: "Do you support the system after launch?",
    answer:
      "Yes. After handover, you can choose a support retainer covering security updates, automated backups, uptime monitoring, scraper or model upkeep, and agreed response times.",
  },
  {
    question: "Which platforms do you build for?",
    answer:
      "Web browsers, installable progressive web apps, cloud backends, APIs, network infrastructure, and browser extensions. We do not build native Android, iOS, or Windows desktop apps.",
  },
]
