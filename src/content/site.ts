export const SITE_URL = "https://pinakalptechnologies.com"

export const PASS_THROUGH_NOTICE =
  "100% direct pass-through billing: cloud servers, GPU compute, third-party LLM/API tokens, residential proxies, domains, SSL, hardware, and external compliance audits stay registered on the client's own accounts with zero Pinakalp markup."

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

export const LEAD_STATUSES = [
  "New",
  "Contacted",
  "Call Booked",
  "Proposal Sent",
  "Won",
  "Lost",
] as const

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

export type ServiceItem = {
  name: string
  detail: string
}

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

export type Domain = {
  id: string
  name: string
  shortTitle: string
  pillarSlug: ExecutivePillar["slug"]
  pillar: ExecutivePillar["title"]
  deliveryChannel: string
  plainSummary: string
  definition: string
  technicalNotes: string
  prerequisites: string[]
  services: ServiceItem[]
}

export const domains: Domain[] = [
  {
    id: "core-business-software",
    name: "Core Business Software",
    shortTitle: "Core Business Software",
    pillarSlug: "enterprise-core",
    pillar: "Software",
    deliveryChannel: "Browser web apps, REST/GraphQL APIs, peripheral hooks",
    plainSummary: "Custom business platforms unifying finance, inventory, HR, and daily team workflows.",
    definition:
      "Custom internal and customer-facing business systems built in the browser to unify finance, manufacturing, HR, inventory, and client operations without per-seat SaaS lock-in.",
    technicalNotes:
      "Event-logged PostgreSQL schemas, strict RBAC/ABAC permissions, barcode/biometric webhook bridges, and GST/VAT tax calculation engines.",
    prerequisites: [
      "Domains & SSL",
      "Cloud or local servers",
      "Databases & backups/DR",
      "CDN, APIs & IAM",
      "CI/CD & monitoring",
      "Peripheral hardware (scanners, printers, biometrics)",
      "Data migration & security audits",
    ],
    services: [
      { name: "ERP", detail: "Enterprise Resource Planning for finance, manufacturing, and multi-branch operations" },
      { name: "CRM", detail: "Customer Relationship Management and sales pipeline systems" },
      { name: "HRMS / HRIS", detail: "Payroll, attendance, shift rostering, leave, and performance portals" },
      { name: "WMS", detail: "Warehouse Management and barcode/QR bin-tracking systems" },
      { name: "SCM", detail: "Supply Chain, procurement, vendor bidding, and purchase order platforms" },
      { name: "IMS", detail: "Inventory, stock ledger, and fixed-asset management systems" },
      { name: "MES", detail: "Manufacturing Execution, shop-floor production, and wastage-tracking dashboards" },
      { name: "PMS", detail: "Project, task, sprint, and team resource allocation tools" },
      { name: "DMS", detail: "Document Management, version control, and web-based e-signature workflows" },
      { name: "Accounting & Billing", detail: "Automated invoicing, GST/VAT tax compliance, and ledger portals" },
      { name: "ITSM & Helpdesk", detail: "Support ticketing, SLA tracking, and internal IT request portals" },
      { name: "LMS", detail: "Learning Management Systems, employee onboarding, and certification portals" },
      { name: "Client & Vendor Portals", detail: "Self-service dashboards for order tracking, quotes, and statements" },
      { name: "Booking & Dispatch", detail: "Appointment scheduling, field-service routing, and fleet dispatch software" },
      { name: "Multi-Tenant SaaS Products", detail: "Subscription-billed web applications built for external resale" },
    ],
  },
  {
    id: "ecommerce-fintech",
    name: "E-Commerce, Marketplaces & FinTech",
    shortTitle: "E-Commerce & FinTech",
    pillarSlug: "enterprise-core",
    pillar: "Software",
    deliveryChannel: "Headless storefronts, checkout routers, escrow & ledger web apps",
    plainSummary: "High-converting online stores, multi-seller marketplaces, billing engines, and payment tools.",
    definition:
      "High-conversion headless B2B/B2C storefronts, multi-vendor split-payout marketplaces, subscription metering, KYC/AML risk scoring, and automated bank reconciliation systems.",
    technicalNotes:
      "Double-entry financial ledgers, idempotent payment-gateway webhooks, tiered wholesale pricing rules, and exchange/lending risk engines.",
    prerequisites: [
      "Domains, SSL & CDN",
      "Servers, databases & APIs",
      "Payment gateway & banking fees",
      "HSMs, DDoS & fraud protection",
      "PCI/security audits & compliance counsel",
    ],
    services: [
      { name: "Headless Storefronts & B2B Portals", detail: "Custom web shops with tiered wholesale pricing and credit limits" },
      { name: "Multi-Vendor Marketplaces", detail: "Platforms with vendor onboarding, split payouts, escrow, and commission engines" },
      { name: "Subscription & Metering Engines", detail: "Recurring billing, seat management, usage tracking, and dunning automation" },
      { name: "Payment Reconciliation Systems", detail: "Multi-gateway checkout routers and automated bank-statement matching" },
      { name: "Dynamic Pricing & Loyalty Engines", detail: "Rule-based discounting, referral wallets, and coupon management APIs" },
      { name: "Fraud Detection & KYC/AML", detail: "Real-time transaction risk scoring and automated identity-verification pipelines" },
      { name: "Algorithmic Trading & Portfolio Tools", detail: "Exchange API bots, backtesting servers, and live risk dashboards" },
      { name: "Lending & Collection Portals", detail: "Loan origination, automated credit scoring, EMI schedules, and recovery tracking" },
    ],
  },
  {
    id: "industry-verticals",
    name: "Industry-Specific Vertical Systems",
    shortTitle: "Vertical Systems",
    pillarSlug: "enterprise-core",
    pillar: "Software",
    deliveryChannel: "Browser-first vertical web suites, peripheral hardware bridges",
    plainSummary: "Tailored software built specifically for healthcare, logistics, legal, retail, and property.",
    definition:
      "Purpose-built browser operating systems tailored to regulated and field-heavy industries—spanning real estate, telehealth, logistics TMS, legal lifecycle, Cloud POS, and online assessment.",
    technicalNotes:
      "Encrypted clinical/legal audit logs, WebRTC telehealth rooms, geospatial route/parcel tracking, thermal/POS web hardware hooks, and proctoring telemetry.",
    prerequisites: [
      "Domains, SSL & encrypted storage",
      "Servers, databases & APIs",
      "Industry peripherals (POS, sensors, medical/logistics gear)",
      "Regulatory compliance & security audits",
    ],
    services: [
      { name: "Real Estate & Construction", detail: "Property listing portals, compliance trackers, broker CRMs, and tenant/lease billing" },
      { name: "Healthcare & Telemedicine", detail: "Web EHR/EMR systems, browser telehealth clinics, lab report portals, and claims automation" },
      { name: "Logistics & Freight", detail: "Transport Management Systems, route optimization APIs, freight bidding, and live parcel tracking" },
      { name: "Legal & Regulatory Tech", detail: "Contract lifecycle management, case-file portals, and automated compliance trackers" },
      { name: "Hospitality & Food Tech", detail: "Browser-based Cloud POS, table/room booking engines, kitchen displays, and channel managers" },
      { name: "Education & Assessment", detail: "Online exam engines, browser-based AI proctoring, automated grading, and student portals" },
    ],
  },
  {
    id: "ai-llm-agents",
    name: "AI, LLM Models & Agentic Systems",
    shortTitle: "AI, LLMs & Agents",
    pillarSlug: "applied-ai-vision",
    pillar: "AI",
    deliveryChannel: "Web widgets, WhatsApp/Slack/VoIP APIs, GPU/cloud inference",
    plainSummary: "Private company AI assistants, document readers, and automated customer support agents.",
    definition:
      "Production AI systems connecting private company knowledge, OCR extraction, voice channels, and tool-using agents to internal software with human-in-the-loop governance and cost evals.",
    technicalNotes:
      "Vector + keyword retrieval, MCP servers for safe read/write tool calls, self-hosted vLLM/Ollama endpoints, and automated prompt regression suites.",
    prerequisites: [
      "AI/LLM & third-party APIs",
      "Cloud or local GPU servers",
      "Vector databases & storage",
      "Data pipelines & bandwidth",
      "Telecom & VoIP minutes",
      "Guardrails & evaluation tools",
      "Compliance & audit logs",
    ],
    services: [
      { name: "RAG Knowledge Bases", detail: "Private AI search over company PDFs, spreadsheets, and databases" },
      { name: "Autonomous AI Agents", detail: "Multi-step agents executing sales, support, HR, or ops workflows" },
      { name: "Omnichannel AI Chatbots", detail: "Web widgets, WhatsApp Cloud API, Slack, Discord, and Telegram bots" },
      { name: "Real-Time AI Voice Agents", detail: "Inbound/outbound phone support, lead qualification, and IVR replacement" },
      { name: "Self-Hosted LLM APIs", detail: "Private deployment and fine-tuning of open-weight language models" },
      { name: "Document Intelligence & OCR", detail: "Automated extraction from invoices, receipts, KYC docs, and contracts" },
      { name: "AI Evaluation & Observability Suites", detail: "Prompt regression testing, drift tracking, and token-cost monitoring" },
      { name: "Recommendation & Matching Engines", detail: "Personalized product, job, or candidate ranking APIs" },
      { name: "Predictive ML Pipelines", detail: "Demand forecasting, churn prediction, dynamic pricing, and anomaly detection" },
      { name: "Generative Media Pipelines", detail: "Automated API workflows for bulk marketing copy, images, audio, and video" },
      { name: "MCP Servers & AI Tooling", detail: "Custom connectors allowing LLMs to safely read and write internal business systems" },
      { name: "AI Governance & Approval Dashboards", detail: "Human-in-the-loop review gates and audit logs for regulated AI workflows" },
    ],
  },
  {
    id: "surveillance-cv",
    name: "Surveillance, Computer Vision & Cloud Monitoring",
    shortTitle: "Vision & Surveillance",
    pillarSlug: "applied-ai-vision",
    pillar: "AI",
    deliveryChannel: "Browser VMS consoles, RTSP/edge GPU streams, IoT telemetry APIs",
    plainSummary: "Smart camera monitoring, safety alerts, gate recognition, and live site dashboards.",
    definition:
      "Browser-accessible video management, industrial PPE/QC vision, ANPR gate automation, and GPS/IoT telemetry dashboards built for live multi-site monitoring without desktop client installs.",
    technicalNotes:
      "RTSP-to-HLS/WebRTC stream ingestion, edge/cloud inference pipelines, geofenced spatial indexes, and encrypted archival object buckets.",
    prerequisites: [
      "Cameras, optics & access hardware",
      "IoT/GPS sensors & SIM plans",
      "Edge/NVR & GPU servers",
      "Local networking, UPS & failover internet",
      "Streaming bandwidth & archival storage",
      "Encryption & field maintenance",
    ],
    services: [
      { name: "Cloud VMS", detail: "Browser-based Video Management Systems ingesting live RTSP/IP camera streams" },
      { name: "AI CCTV Analytics", detail: "Automated intrusion, perimeter breach, fire/smoke, and loitering alert systems" },
      { name: "ANPR / LPR Systems", detail: "Automatic License Plate Recognition for parking, tolls, and factory gates" },
      { name: "Retail & Crowd Analytics", detail: "Footfall counters, heatmaps, dwell-time trackers, and queue alerts" },
      { name: "Industrial PPE & Safety Vision", detail: "Live camera checks for helmets, vests, and restricted-zone violations" },
      { name: "Automated Visual QC", detail: "Cloud/edge camera pipelines detecting manufacturing defects on assembly lines" },
      { name: "Facial Recognition Portals", detail: "Web-based access logs and touchless employee attendance verification" },
      { name: "Fleet, GPS & IoT Telemetry", detail: "Live map dashboards, sensor ingestion APIs, and geofencing alert engines" },
      { name: "Cloud Audit & Activity Monitoring", detail: "Browser-level user session tracking, access logs, and insider-threat alerts" },
    ],
  },
  {
    id: "scrapers-extraction",
    name: "Scrapers, Crawlers & Data Extraction",
    shortTitle: "Scrapers & Extraction",
    pillarSlug: "data-scrapers-automation",
    pillar: "Data",
    deliveryChannel: "Headless worker fleets, proxy routers, webhook/API/CSV feeds",
    plainSummary: "Automated market trackers delivering clean competitor pricing, leads, and news feeds.",
    definition:
      "Resilient web data extraction systems delivering deduplicated pricing, lead, tender, financial, and change-detection feeds via API, webhook, or scheduled export.",
    technicalNotes:
      "Queue-backed Playwright/HTTP workers, residential/ISP proxy pool rotation, TLS/fingerprint management, and schema-validated PostgreSQL sinks.",
    prerequisites: [
      "Servers & headless browser grids",
      "Residential/ISP proxies",
      "Anti-bot & CAPTCHA APIs",
      "Job queues & schedulers",
      "Databases, egress bandwidth & monitoring",
      "Legal & compliance reviews",
    ],
    services: [
      { name: "Distributed Web Scrapers", detail: "High-volume headless browser and HTTP crawlers" },
      { name: "Anti-Bot & Proxy Infrastructure", detail: "Rotating residential/ISP proxy managers and session-handling layers" },
      { name: "Competitor Price & Stock Monitors", detail: "Real-time e-commerce catalog, MAP, and discount trackers" },
      { name: "B2B Lead Generation Scrapers", detail: "Automated extraction from business directories, maps, registries, and public listings" },
      { name: "Market & Aggregator Feeds", detail: "Real estate, travel, job board, freight, and commodity data consolidators" },
      { name: "Regulatory, Tender & RFP Monitors", detail: "Scheduled scraping of government portals, grants, and public bids" },
      { name: "Financial & News Intelligence", detail: "Earnings filings, press release, and market-moving event scrapers" },
      { name: "Social Listening & Review Scrapers", detail: "Brand mention, review aggregation, and sentiment pipelines" },
      { name: "Website Change Detection Systems", detail: "Automated alerts when target web pages, pricing tables, or terms change" },
      { name: "Dataset-as-a-Service", detail: "Cleaned, deduplicated recurring data feeds delivered via API, webhook, or CSV" },
    ],
  },
  {
    id: "databases-data",
    name: "Databases, Storage & Data Engineering",
    shortTitle: "Databases & Data Eng.",
    pillarSlug: "data-scrapers-automation",
    pillar: "Data",
    deliveryChannel: "SQL/NoSQL clusters, vector stores, ETL pipelines, BI portals",
    plainSummary: "Reliable data storage, clean executive reporting dashboards, and safe cloud migrations.",
    definition:
      "High-availability database architectures, zero-downtime cloud migrations, S3-compatible private storage, CDC pipelines, and executive BI dashboards engineered for speed and recoverability.",
    technicalNotes:
      "Partitioned PostgreSQL, pgvector/hybrid search, Debezium/CDC streaming, encrypted point-in-time recovery, and deterministic MDM deduplication.",
    prerequisites: [
      "Cloud or local database & storage servers",
      "Data warehouses & search clusters",
      "ETL & streaming infrastructure",
      "Backups, DR & private networking",
      "BI licenses, migration & tuning",
    ],
    services: [
      { name: "Custom Database Architecture", detail: "High-availability SQL/NoSQL schema design, sharding, and multi-region replication" },
      { name: "Vector & Hybrid Search Infrastructure", detail: "Dedicated embedding stores for semantic and full-text search" },
      { name: "Data Warehouses & Lakehouses", detail: "Centralized analytical databases for multi-source reporting" },
      { name: "Automated ETL / ELT Pipelines", detail: "Scheduled and real-time Change Data Capture pipelines moving data between tools" },
      { name: "Private Object Storage Clusters", detail: "Self-hosted S3-compatible file, media, and archival storage servers" },
      { name: "Database Tuning & Migration", detail: "Zero-downtime cloud migrations, indexing optimization, and query refactoring" },
      { name: "Backup & Disaster Recovery", detail: "Automated encrypted snapshots, off-site replication, and point-in-time recovery" },
      { name: "Master Data Management", detail: "Automated record deduplication, schema validation, and data-cleaning engines" },
      { name: "Business Intelligence & Reporting", detail: "Live executive KPI dashboards, drill-down charts, and scheduled PDF/Excel reports" },
    ],
  },
  {
    id: "apis-automation",
    name: "APIs, Integrations & Workflow Automation",
    shortTitle: "APIs & Automation",
    pillarSlug: "data-scrapers-automation",
    pillar: "Data",
    deliveryChannel: "REST/GraphQL/gRPC backends, API gateways, webhook & RPA workers",
    plainSummary: "Custom software bridges that connect your separate tools and automate repetitive tasks.",
    definition:
      "Custom high-throughput APIs, legacy database wrappers, server-hosted cloud RPA, and idempotent middleware connecting ERPs, CRMs, payment gateways, and messaging channels.",
    technicalNotes:
      "Async FastAPI/Node/Go workers, Redis/RabbitMQ queues, mTLS VPN bridges over legacy on-prem systems, and metered developer API portals.",
    prerequisites: [
      "Servers & containers",
      "API gateways & portals",
      "Third-party APIs & connectors",
      "Message queues & caching",
      "RPA runners, VPN tunnels & SSL/mTLS",
    ],
    services: [
      { name: "Custom Backend APIs", detail: "High-throughput REST, GraphQL, gRPC, and real-time WebSocket services" },
      { name: "API Gateways & Monetization", detail: "Rate limiting, API key provisioning, developer portals, and usage billing" },
      { name: "iPaaS & Webhook Orchestrators", detail: "Custom middleware connecting ERPs, CRMs, shipping carriers, and accounting tools" },
      { name: "Cloud RPA", detail: "Server-hosted browser automation replacing repetitive copy-paste back-office work" },
      { name: "Legacy System Wrappers", detail: "Modern web APIs and dashboards layered over old on-premise databases" },
      { name: "Unified Notification Engines", detail: "Centralized routing across transactional email, SMS, WhatsApp, and webhooks" },
      { name: "Distributed Job & Batch Systems", detail: "Background queues for heavy report generation, video processing, and bulk imports" },
    ],
  },
  {
    id: "security-ai-defense",
    name: "Security, Firewalls & AI Defense",
    shortTitle: "Security & AI Defense",
    pillarSlug: "security-cloud-web3",
    pillar: "Security",
    deliveryChannel: "Reverse-proxy firewalls, cloud gateways, DevSecOps & SIEM",
    plainSummary: "Round-the-clock protection for your websites, company data, and AI systems.",
    definition:
      "End-to-end application, cloud, and LLM defense covering WAF/DDoS filtering, Zero-Trust IAM, SIEM/SOAR triage, DevSecOps scanning, and real-time prompt-injection firewalls.",
    technicalNotes:
      "Identity-aware reverse proxies, automated secret rotation vaults, CSPM/CNAPP telemetry, adversarial red-team harnesses, and SOC 2/ISO 27001 evidence pipelines.",
    prerequisites: [
      "Cloud or appliance firewalls",
      "Security hardware (HSMs, sensors, keys)",
      "DDoS protection & bandwidth",
      "SIEM/SOAR/scanner licenses",
      "Threat-intel feeds & IAM vaults",
      "Log storage & third-party audits",
    ],
    services: [
      { name: "WAF", detail: "Web Application Firewalls and reverse-proxy traffic filtering" },
      { name: "Cloud Firewall & Policy Automation", detail: "Centralized firewall rule orchestration across cloud and hybrid networks" },
      { name: "DDoS & Bot Mitigation", detail: "Rate-limiting gateways, IP reputation filtering, and traffic scrubbing" },
      { name: "IAM & Zero-Trust Gateways", detail: "Single Sign-On, Role-Based Access Control, and identity-aware proxies" },
      { name: "SIEM Platforms", detail: "Centralized security log aggregation, correlation, and alerting dashboards" },
      { name: "SOAR & AI-SOC Systems", detail: "Automated incident triage, threat response playbooks, and alert enrichment" },
      { name: "Vulnerability & Attack Surface Scanners", detail: "Automated port, subdomain, SSL, and web-app security auditing" },
      { name: "DevSecOps Pipelines", detail: "Static/dynamic code analysis, secret leak detection, and dependency scanning" },
      { name: "CSPM & CNAPP", detail: "Cloud security posture monitoring and runtime workload threat detection" },
      { name: "Prompt Firewalls & LLM Guardrails", detail: "Real-time blocking of prompt injections, jailbreaks, and sensitive data leaks" },
      { name: "AI Red-Teaming & Agent Sandboxing", detail: "Isolated execution environments and automated adversarial testing for AI models" },
      { name: "Shadow AI & Compliance Platforms", detail: "Unapproved AI discovery and automated SOC 2, ISO 27001, or GDPR evidence trackers" },
      { name: "Threat Intelligence & Brand Monitors", detail: "Honeypots, leaked credential trackers, and domain-spoofing alerts" },
      { name: "Secrets Vaults & Encryption Services", detail: "Automated API key rotation, tokenization, and encrypted credential storage" },
    ],
  },
  {
    id: "cloud-devops-networking",
    name: "Cloud Infrastructure, DevOps & Networking",
    shortTitle: "Cloud & DevOps",
    pillarSlug: "security-cloud-web3",
    pillar: "Security",
    deliveryChannel: "Containers, Terraform IaC, WireGuard mesh, APM & FinOps stacks",
    plainSummary: "Fast, reliable cloud hosting and automated updates engineered to keep systems online.",
    definition:
      "Reproducible cloud and hybrid infrastructure built with Docker, Kubernetes, Terraform, zero-downtime CI/CD, private VPN meshes, observability stacks, and cost-cutting FinOps automation.",
    technicalNotes:
      "Declarative Terraform modules, multi-AZ load balancers, Prometheus/Grafana/Sentry telemetry, WireGuard/Tailscale ACLs, and self-hosted open-source alternatives.",
    prerequisites: [
      "Cloud or local compute & networking",
      "DNS, load balancers & CDN",
      "Egress bandwidth & VPN/mesh",
      "CI/CD, registries, backups & DR",
      "APM, FinOps & enterprise licenses",
    ],
    services: [
      { name: "Containerization & Orchestration", detail: "Dockerized deployments, Kubernetes clusters, and auto-scaling infrastructure" },
      { name: "CI/CD & Infrastructure-as-Code", detail: "Automated build, test, zero-downtime deployment, and Terraform provisioning" },
      { name: "High-Availability Networking", detail: "Load balancers, reverse proxies, CDN caching, and multi-region failover setups" },
      { name: "Observability & APM Stacks", detail: "Uptime monitoring, distributed request tracing, log search, and pager alerting" },
      { name: "FinOps & Cloud Cost Optimization", detail: "Automated idle-resource shutdowns and cloud-spend analytics dashboards" },
      { name: "Private VPN & Mesh Networks", detail: "Encrypted site-to-site and remote-access networking (WireGuard/Tailscale management)" },
      { name: "Managed Open-Source Hosting", detail: "Hosting and maintaining private self-hosted alternatives to expensive SaaS tools" },
    ],
  },
  {
    id: "web-platforms-comms",
    name: "Web Platforms, Browser Tools & Communications",
    shortTitle: "Web & Browser Tools",
    pillarSlug: "security-cloud-web3",
    pillar: "Security",
    deliveryChannel: "SPAs/PWAs, browser extensions, WebRTC media, custom SMTP stacks",
    plainSummary: "Fast websites, browser extensions, live video rooms, and reliable email delivery systems.",
    definition:
      "High-speed corporate web platforms, offline-capable Progressive Web Apps, Chrome/Edge/Firefox extensions, WebRTC collaboration rooms, HLS video pipelines, and deliverable SMTP infrastructure.",
    technicalNotes:
      "60fps GPU-friendly motion, Manifest V3 browser plugins, WebSockets/CRDT co-editing, server-side FFmpeg/HLS transcoding, and SPF/DKIM/DMARC warm-up automation.",
    prerequisites: [
      "Domains, DNS & SSL",
      "Servers, CMS hosting & CDN",
      "Video transcoding & media storage",
      "SMTP & WebSocket/WebRTC servers",
      "Browser store registrations",
    ],
    services: [
      { name: "Corporate Websites & Headless CMS", detail: "High-speed marketing sites with custom content-management backends" },
      { name: "Progressive Web Apps", detail: "Installable, offline-capable mobile web apps delivered via browser without app stores" },
      { name: "Browser Extensions", detail: "Chrome, Edge, and Firefox plugins for CRM overlays, scraping, and workflow shortcuts" },
      { name: "Real-Time Collaboration Platforms", detail: "WebRTC video/audio rooms, live co-editing docs, and interactive whiteboards" },
      { name: "Community & Membership Portals", detail: "Gated forums, paid directories, and subscription content platforms" },
      { name: "Live Streaming & VOD Pipelines", detail: "Server-side video transcoding, HLS delivery, and webinar hosting portals" },
      { name: "Email Infrastructure & Deliverability", detail: "Custom SMTP servers, DNS authentication, and automated inbox warm-up engines" },
    ],
  },
  {
    id: "marketing-seo-growth",
    name: "Marketing, SEO & Growth Tech",
    shortTitle: "Marketing & SEO Tech",
    pillarSlug: "security-cloud-web3",
    pillar: "Security",
    deliveryChannel: "Static/SSR SEO engines, first-party tracking APIs, attribution portals",
    plainSummary: "Search engine growth pages, AI visibility tracking, and honest marketing analytics.",
    definition:
      "Engineering-led growth systems including programmatic SEO engines, AI-search/GEO visibility monitors, first-party server-side attribution, ad-ROI aggregators, and custom A/B experimentation.",
    technicalNotes:
      "Prerendered HTML + JSON-LD pipelines, ad-blocker-resilient server-side event collectors, Meta/Google/LinkedIn API ETL, and edge feature-flag evaluators.",
    prerequisites: [
      "Domains & outbound mailboxes",
      "Servers, databases & CDN caching",
      "Ad/analytics APIs & data warehouses",
      "Outreach, testing & payout infrastructure",
    ],
    services: [
      { name: "Programmatic SEO Platforms", detail: "Database-driven dynamic landing pages generated at scale" },
      { name: "AI Search / GEO Monitoring", detail: "Tracking and optimizing brand visibility inside AI assistants and search engines" },
      { name: "Server-Side Analytics & Attribution", detail: "First-party event tracking bypassing browser ad-blockers" },
      { name: "Ad Spend & ROI Aggregators", detail: "Unified dashboards pulling live metrics from Google, Meta, and LinkedIn Ads" },
      { name: "Affiliate & Influencer Portals", detail: "Custom tracking links, conversion attribution, and automated commission payouts" },
      { name: "Omnichannel Outreach Sequencers", detail: "Automated cold email, WhatsApp, and social follow-up campaign engines" },
      { name: "Experimentation & Feature Flags", detail: "Web A/B testing servers, funnel analytics, and staged feature rollouts" },
    ],
  },
  {
    id: "blockchain-web3",
    name: "Blockchain, Web3 & Cryptographic Services",
    shortTitle: "Blockchain & Web3",
    pillarSlug: "security-cloud-web3",
    pillar: "Security",
    deliveryChannel: "Smart-contract backends, RPC indexers, browser signing portals",
    plainSummary: "Tamper-proof audit trails, automated digital agreements, and verifiable records.",
    definition:
      "Auditable smart-contract escrow/settlement systems, real-time on-chain indexers, cryptographic document timestamping, and browser-based verifiable identity portals.",
    technicalNotes:
      "Deterministic Solidity/Rust contracts, RPC event listeners into PostgreSQL, Merkle-proof provenance ledgers, and hardware-key custody workflows.",
    prerequisites: [
      "Blockchain nodes & RPC services",
      "Servers, databases & decentralized storage",
      "Network gas & paymaster funds",
      "Custody/HSM hardware & security audits",
    ],
    services: [
      { name: "Smart Contract Systems", detail: "Automated escrow, treasury, and settlement contracts with web dashboards" },
      { name: "On-Chain Indexers & Analytics", detail: "Real-time blockchain data scraping, wallet tracking, and alert APIs" },
      { name: "Tamper-Proof Audit Ledgers", detail: "Cryptographically verifiable supply-chain provenance and document timestamping" },
      { name: "Decentralized Identity & Verification", detail: "Cryptographic credential issuing and browser-based verification portals" },
    ],
  },
]

export type EngagementFormat = {
  title: string
  detail: string
  bestFor: string
}

export const engagements: EngagementFormat[] = [
  {
    title: "Paid Discovery & Architecture Blueprint",
    detail:
      "A focused 1–2 week engineering pass mapping database schemas, user roles, APIs, and exact build sequence before production code starts—credited toward the build if you proceed.",
    bestFor: "Complex custom systems & multi-tool integrations",
  },
  {
    title: "Fixed-Scope Milestone Build",
    detail:
      "A clearly bounded delivery against an agreed acceptance list, split cleanly across kickoff, staging review, and production handover.",
    bestFor: "Focused portals, scrapers, AI agents & web platforms",
  },
  {
    title: "Phased Modular Rollout",
    detail:
      "Larger multi-department systems delivered in working operational phases so your team ships and validates Phase 1 in production before expanding.",
    bestFor: "Multi-branch ERPs, marketplaces & vertical platforms",
  },
  {
    title: "Monthly AMC / SLA Retainer",
    detail:
      "Ongoing engineering stewardship covering security patches, backups, uptime monitoring, scraper/model maintenance, and defined response windows.",
    bestFor: "Live production systems, AI pipelines & active crawlers",
  },
]

export type CaseStudy = {
  id: string
  tag: string
  title: string
  headlineMetric: string
  problem: string
  executiveArchitecture: [string, string][]
  technicalArchitecture: [string, string][]
  modules: string[]
  executiveOutcome: string
  technicalOutcome: string
}

export const caseStudies: CaseStudy[] = [
  {
    id: "steel-erp",
    tag: "Flagship Proof · Core Business Systems",
    title: "Multi-Plant Steel Manufacturing ERP",
    headlineMetric: "15% raw-material profit leakage eliminated",
    problem:
      "Raw-material shrinkage between plants was invisible, shop floors did not share a unified ledger, and ready-stock reconciliation relied on disconnected spreadsheets.",
    executiveArchitecture: [
      ["Plant & Role Consoles", "Separate operator, dispatch, and leadership views"],
      ["Approval & Audit Gate", "Multi-branch sign-offs with traceable stock changes"],
      ["Unified Stock Ledger", "Single real-time inventory across raw & finished goods"],
      ["Automated Backups", "Continuous cloud resilience and scheduled reports"],
    ],
    technicalArchitecture: [
      ["React + TypeScript", "Plant, office, and role-scoped browser consoles"],
      ["FastAPI + RBAC", "Transactional APIs, approvals, and audit trails"],
      ["PostgreSQL + S3", "Double-entry stock ledgers, invoices, and QC files"],
      ["Docker CI/CD", "Automated builds, backups, and zero-downtime deploys"],
    ],
    modules: [
      "Raw Material Ledger",
      "Production Floor",
      "Department Tracking",
      "Purchase Orders",
      "Ready-Stock vs. Sales",
    ],
    executiveOutcome:
      "Unified multi-plant inventory, production wastage tracking, and dispatch billing into one browser-accessible ledger—recovering 15% in raw-material margin leakage.",
    technicalOutcome:
      "Replaced manual reconciliation with row-locked stock movements, role-scoped FastAPI endpoints, automated S3 document archival, and deterministic wastage variance queries.",
  },
  {
    id: "ai-guardrails-ops",
    tag: "AI & Security · Prompt Defense",
    title: "Autonomous Ops Agents & Prompt Firewall",
    headlineMetric: "100% deterministic PII redaction before model egress",
    problem:
      "Support and internal-ops teams needed LLM automation over internal SOPs and CRM records without risking prompt injections or leaking customer phone, email, or card numbers to external APIs.",
    executiveArchitecture: [
      ["Company Knowledge Search", "Instant answers grounded in approved SOPs and PDFs"],
      ["Data Privacy Shield", "Automatic masking of phone, email, and payment details"],
      ["Guided Action Queue", "Human sign-off gates before modifying customer records"],
      ["Cost & Accuracy Audit", "Clear monthly token spend and quality tracking"],
    ],
    technicalArchitecture: [
      ["Private RAG Index", "Hybrid vector + keyword search over internal PDFs"],
      ["Prompt Firewall", "Pre-flight injection, jailbreak, and PII redaction gate"],
      ["MCP Tool Layer", "Scoped read/write connectors with human approval"],
      ["Eval & Audit Log", "Token-cost telemetry and prompt regression checks"],
    ],
    modules: [
      "Hybrid RAG",
      "PII Redaction Gate",
      "MCP Connectors",
      "Approval Queue",
      "Token Telemetry",
    ],
    executiveOutcome:
      "Cut repetitive internal triage and document lookup time while keeping customer data masked and human sign-off mandatory for sensitive actions.",
    technicalOutcome:
      "Enforced zero-trust input/output sanitization, sandboxed MCP tool schemas, and automated CI eval suites before any prompt or model update goes live.",
  },
  {
    id: "distributed-data-fleet",
    tag: "Data & Automation · Crawlers & ETL",
    title: "Anti-Bot Market Intelligence & ETL Fleet",
    headlineMetric: "Sub-minute catalog & tender ingestion across target portals",
    problem:
      "Commercial teams relied on stale weekly manual exports from supplier catalogs, competitor price lists, and public tender portals that blocked naive single-IP scripts.",
    executiveArchitecture: [
      ["Scheduled Market Monitors", "Continuous tracking of competitor SKUs and tenders"],
      ["Resilient Collection", "Automatic retry and traffic routing without manual work"],
      ["Clean Price & Diff Feed", "Only verified price/stock changes reach your team"],
      ["Live Executive Alerts", "Direct spreadsheet exports and instant Slack/email pings"],
    ],
    technicalArchitecture: [
      ["Headless Worker Grid", "Queue-backed Playwright and HTTP extraction pools"],
      ["Proxy Router", "Rotating residential/ISP session management"],
      ["Schema Normalizer", "Deduplication and price/stock diff detection"],
      ["Webhook + BI Sink", "Live PostgreSQL warehouse and Slack/email alerts"],
    ],
    modules: [
      "Distributed Crawlers",
      "Proxy Rotation",
      "Change Detection",
      "Deduplicated ETL",
      "API & CSV Feeds",
    ],
    executiveOutcome:
      "Delivered clean, structured market and tender intelligence straight into leadership dashboards and commercial alerts without manual copy-paste.",
    technicalOutcome:
      "Decoupled fetchers from parsers via durable job queues, added content-hash diffing to suppress noise, and exposed clean REST/CSV exports.",
  },
]

export const servicesFaqs = [
  {
    question: "How does Pinakalp scope custom systems instead of using fixed tiers?",
    answer:
      "Every engineering build differs in integrations, security posture, data volume, and deployment topology. We map your exact workflow and architecture requirements first, then issue a custom milestone proposal—never locked Starter, Growth, or Enterprise templates.",
  },
  {
    question: "How does Pinakalp bill cloud servers, AI tokens, proxies, and third-party APIs?",
    answer:
      "All external infrastructure—cloud hosting, GPU instances, LLM/API tokens, residential proxies, domains, SSL, and hardware—stays on your own accounts at 100% direct pass-through cost with zero markup.",
  },
  {
    question: "Does Pinakalp build native Android, iOS, or Windows desktop apps?",
    answer:
      "No. Every system we engineer is delivered purely through web browsers, installable Progressive Web Apps (PWAs), browser extensions, cloud servers, APIs, or network infrastructure.",
  },
  {
    question: "Can we start with an open-ended idea instead of a fixed specification?",
    answer:
      "Yes. Use the Request form with your name, phone number, optional email, and a plain-language description of what you want built—or start with a Paid Discovery & Architecture Blueprint.",
  },
]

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
  label: string
  sector: string
  shape: "monolith" | "hex" | "grid" | "prism" | "ring" | "cross"
  logoSrc?: string
  glowColor?: string
  maskShape?: "rect" | "square" | "circle"
}

export interface Testimonial {
  id: string
  quote: string
  authorName: string
  role: string
  company: string
  pillar?: "software" | "ai" | "data" | "security"
  projectId?: string
  clientLogoId?: string
  avatarSrc?: string
  handle?: string
}

/**
 * Shared client testimonial store.
 * Adding an object here automatically replaces the placeholder cards inside
 * the 3D marquee on /about and attaches matching quotes inside /work#<projectId>
 * case studies. Keep clientLogoId aligned with CLIENT_LOGOS[].id when used.
 * Left empty by default so no fabricated quotes attach to /work case studies.
 */
export const TESTIMONIALS: Testimonial[] = []

/**
 * Placeholder slots rendered inside the 3D vertical marquee on /about while
 * TESTIMONIALS is empty. Replace text and add avatarSrc paths once approved
 * client quotes and photos are ready.
 */
export const TESTIMONIAL_PLACEHOLDERS: Testimonial[] = [
  {
    id: "slot-01",
    authorName: "Client Name 01",
    role: "Role",
    company: "Company Name",
    handle: "@placeholder",
    pillar: "software",
    quote: "Placeholder quote — approved client feedback for custom software delivery will be added here.",
  },
  {
    id: "slot-02",
    authorName: "Client Name 02",
    role: "Role",
    company: "Company Name",
    handle: "@placeholder",
    pillar: "ai",
    quote: "Placeholder quote — approved client feedback for applied AI systems will be added here.",
  },
  {
    id: "slot-03",
    authorName: "Client Name 03",
    role: "Role",
    company: "Company Name",
    handle: "@placeholder",
    pillar: "data",
    quote: "Placeholder quote — approved client feedback for data pipelines and automation will be added here.",
  },
  {
    id: "slot-04",
    authorName: "Client Name 04",
    role: "Role",
    company: "Company Name",
    handle: "@placeholder",
    pillar: "security",
    quote: "Placeholder quote — approved client feedback for cloud and security work will be added here.",
  },
  {
    id: "slot-05",
    authorName: "Client Name 05",
    role: "Role",
    company: "Company Name",
    handle: "@placeholder",
    pillar: "software",
    quote: "Placeholder quote — client note on workflow clarity and daily operator UX will be added here.",
  },
  {
    id: "slot-06",
    authorName: "Client Name 06",
    role: "Role",
    company: "Company Name",
    handle: "@placeholder",
    pillar: "ai",
    quote: "Placeholder quote — client note on private search or automation rollout will be added here.",
  },
  {
    id: "slot-07",
    authorName: "Client Name 07",
    role: "Role",
    company: "Company Name",
    handle: "@placeholder",
    pillar: "data",
    quote: "Placeholder quote — client note on reporting and structured feeds will be added here.",
  },
  {
    id: "slot-08",
    authorName: "Client Name 08",
    role: "Role",
    company: "Company Name",
    handle: "@placeholder",
    pillar: "security",
    quote: "Placeholder quote — client note on reliability and handover ownership will be added here.",
  },
  {
    id: "slot-09",
    authorName: "Client Name 09",
    role: "Role",
    company: "Company Name",
    handle: "@placeholder",
    pillar: "software",
    quote: "Placeholder quote — client note on phased deployment and ongoing support will be added here.",
  },
]

export const CLIENT_LOGOS: ClientLogoSlot[] = [
  { id: "client-01", name: "Shrusti", label: "Shrusti", sector: "", shape: "monolith", logoSrc: "/clients/shrusti.webp", glowColor: "225, 38, 28", maskShape: "rect" },
  { id: "client-02", name: "Future easy", label: "Future easy", sector: "", shape: "hex", logoSrc: "/clients/future-easy.webp", glowColor: "249, 115, 22", maskShape: "square" },
  { id: "client-03", name: "Sharda Darshan", label: "Sharda Darshan", sector: "", shape: "grid", logoSrc: "/clients/sharda-darshan.webp", glowColor: "59, 130, 246", maskShape: "circle" },
  { id: "client-04", name: "Ved Rise Ventures", label: "Ved Rise Ventures", sector: "", shape: "prism", logoSrc: "/clients/ved-rise.webp", glowColor: "234, 179, 8", maskShape: "rect" },
  { id: "client-05", name: "Aj Eventz", label: "Aj Eventz", sector: "", shape: "ring", logoSrc: "/clients/aj-eventz.webp", glowColor: "217, 70, 239", maskShape: "rect" },
  { id: "client-06", name: "APR Accessories", label: "APR Accessories", sector: "", shape: "cross", logoSrc: "/clients/apr.webp", glowColor: "14, 165, 233", maskShape: "rect" },
  { id: "client-07", name: "Ikon Pest Control", label: "Ikon Pest Control", sector: "", shape: "monolith", logoSrc: "/clients/ikon.webp", glowColor: "250, 204, 21", maskShape: "rect" },
  { id: "client-08", name: "GiftAura", label: "GiftAura", sector: "", shape: "hex", logoSrc: "/clients/giftaura.webp", glowColor: "194, 164, 98", maskShape: "square" },
  { id: "client-09", name: "Ashtarik Technology", label: "Ashtarik Technology", sector: "", shape: "grid", logoSrc: "/clients/ashtarik.webp", glowColor: "16, 185, 129", maskShape: "rect" },
  { id: "client-10", name: "Shriviz47", label: "Shriviz47", sector: "", shape: "prism", logoSrc: "/clients/shriviz47.webp", glowColor: "255, 122, 0", maskShape: "square" },
  { id: "client-11", name: "Sai Daya Steel", label: "Sai Daya Steel", sector: "", shape: "ring" },
  { id: "client-12", name: "hatt india", label: "hatt india", sector: "", shape: "cross", logoSrc: "/clients/hatt.webp", glowColor: "14, 195, 255", maskShape: "rect" },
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
    question: "How does custom scoping and discovery work?",
    answer:
      "We start with a focused discovery conversation around your workflows, bottlenecks, and integrations. From there we map system structure, roles, and delivery phases into a clear written blueprint tailored specifically to your operation.",
  },
  {
    question: "Who owns the source code, cloud accounts, and infrastructure?",
    answer:
      "Your company retains 100% ownership of all custom source code, databases, domains, and cloud accounts from day one. External servers, AI usage, domains, and third-party services stay directly in your accounts with zero markup.",
  },
  {
    question: "Why choose custom software over off-the-shelf business tools?",
    answer:
      "Off-the-shelf software forces your team into rigid templates and escalating per-user subscriptions. Custom engineering fits your exact approval chains, connects fragmented tools into one ledger, and evolves strictly on your terms.",
  },
  {
    question: "What do typical project delivery stages and timelines look like?",
    answer:
      "Engagements follow four clear stages: Architecture Blueprint, Core Systems Build, Hardening and Review, and Production Handover. Focused automations and portals ship in weeks; larger multi-department platforms ship in validated operational phases.",
  },
  {
    question: "What happens after launch—do you offer ongoing support?",
    answer:
      "Yes. After production handover, teams can opt into a structured support retainer covering security updates, automated backups, uptime monitoring, scraper or model upkeep, and defined response windows.",
  },
  {
    question: "Which platforms and environments do you build for?",
    answer:
      "Everything we deliver runs cleanly inside modern web browsers, installable Progressive Web Apps, cloud backends, APIs, network infrastructure, and browser extensions—we do not build native Android, iOS, or Windows desktop binaries.",
  },
]
