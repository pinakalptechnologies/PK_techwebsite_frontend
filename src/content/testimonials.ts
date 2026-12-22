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
 * Single source of truth for testimonials across:
 *   - Landing page (/) 3D marquee
 *   - About page (/about) 3D marquee
 *   - Work page (/work#<projectId>) matching case-study quote slot
 *
 * How to add real testimonials:
 *   1. Drop square photos (160x160–256x256 .webp/.jpg/.png) into:
 *      PK_frontend/public/testimonials/
 *   2. Uncomment an entry below (or add more) and fill in name, role, company,
 *      quote, and avatarSrc: "/testimonials/<filename>".
 *   3. As soon as TESTIMONIALS has 1+ item, it replaces TESTIMONIAL_PLACEHOLDERS
 *      automatically on both / and /about.
 *
 * Left empty by default so no fabricated quotes appear on /work case studies.
 */
export const TESTIMONIALS: Testimonial[] = [
  // {
  //   id: "testimonial-01",
  //   authorName: "Full Name",
  //   role: "Founder",
  //   company: "Company Name",
  //   handle: "@company", // optional; omit to show "role · company"
  //   pillar: "software", // optional: "software" | "ai" | "data" | "security"
  //   projectId: "steel-erp", // optional: "steel-erp" | "elfoxis" | "vedrise-crm" | "ai-agents" | "market-etl"
  //   clientLogoId: "client-01", // optional: matches CLIENT_LOGOS[].id in site.ts
  //   avatarSrc: "/testimonials/testimonial-01.webp", // optional; falls back to initials
  //   quote: "Approved client quote goes here.",
  // },
  // {
  //   id: "testimonial-02",
  //   authorName: "Full Name",
  //   role: "Role",
  //   company: "Company Name",
  //   pillar: "ai",
  //   avatarSrc: "/testimonials/testimonial-02.webp",
  //   quote: "Approved client quote goes here.",
  // },
  // {
  //   id: "testimonial-03",
  //   authorName: "Full Name",
  //   role: "Role",
  //   company: "Company Name",
  //   pillar: "data",
  //   avatarSrc: "/testimonials/testimonial-03.webp",
  //   quote: "Approved client quote goes here.",
  // },
]

/**
 * Placeholder slots rendered inside the 3D vertical marquee on / and /about
 * while TESTIMONIALS is empty.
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
