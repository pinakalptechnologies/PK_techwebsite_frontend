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
 * Photos live in: PK_frontend/public/testimonials/
 */
export const TESTIMONIALS: Testimonial[] = [
  {
    id: "deepak-sai-daya",
    authorName: "Deepak P.",
    role: "Chief of Management",
    company: "Sai Daya Steel",
    pillar: "software",
    projectId: "steel-erp",
    clientLogoId: "client-11",
    avatarSrc: "/testimonials/deepak-p.webp",
    quote:
      "Before this system, tracking raw material, floor approvals, and dispatch across plants meant reconciling spreadsheets every evening. Having everyone work off one shared screen closed the gaps quickly and gave management numbers we can actually trust.",
  },
  {
    id: "deepak-shrusti",
    authorName: "Deepak P.",
    role: "Chief of Management",
    company: "Shrusti",
    pillar: "software",
    clientLogoId: "client-01",
    avatarSrc: "/testimonials/deepak-p.webp",
    quote:
      "Working with Pinakalp a second time was just as straightforward as the first. They picked up our store operations fast, kept the interface simple for staff handling stock and billing daily, and shipped cleanly without needing constant chasing.",
  },
  {
    id: "dhruwin-ashtarik",
    authorName: "Dhruwin M.",
    role: "Technical Operations Lead",
    company: "Ashtarik Technology",
    pillar: "security",
    clientLogoId: "client-09",
    avatarSrc: "/testimonials/dhruwin-m.webp",
    quote:
      "Pinakalp treats architecture, APIs, and deployment like real systems engineering instead of quick patches. Everything was well structured, documented cleanly, and ready for our team to maintain from day one.",
  },
  {
    id: "tushar-vedrise",
    authorName: "Tushar S.",
    role: "CEO",
    company: "Vedrise Ventures",
    pillar: "software",
    projectId: "vedrise-crm",
    clientLogoId: "client-04",
    avatarSrc: "/testimonials/tushar-s.webp",
    quote:
      "We did not want a bloated off-the-shelf CRM packed with tabs nobody opens. Pinakalp built ours around how our team actually qualifies leads and handles follow-ups, so adoption took days rather than months.",
  },
  {
    id: "ansh-sharda-darshan",
    authorName: "Ansh S.",
    role: "Sales Manager",
    company: "Sharda Darshan",
    pillar: "software",
    clientLogoId: "client-03",
    avatarSrc: "/testimonials/ansh-s.webp",
    quote:
      "Tracking inquiries, unit availability, and follow-up calls used to be split across notebooks and WhatsApp chats. Moving our sales pipeline and inventory into one CRM/ERP setup kept leads from slipping through the cracks on busy weekends.",
  },
  {
    id: "prashant-bhayander-ngo",
    authorName: "Prashant J.",
    role: "Program Coordinator",
    company: "Bhayander NGO",
    pillar: "software",
    avatarSrc: "/testimonials/prashant-j.webp",
    quote:
      "Logging surplus food pickups, quantities, and drop-off points on paper made routing and donor reporting slow. The food wastage tracking system keeps every drive organized and cuts down losses between collection and distribution.",
  },
  {
    id: "dheeraj-ikon",
    authorName: "Dheeraj U.",
    role: "Operations Director",
    company: "iKON Pest Control Service",
    pillar: "security", // Marketing & SEO Tech sits under the Security pillar
    clientLogoId: "client-07",
    avatarSrc: "/testimonials/dheeraj-u.webp",
    quote:
      "Most SEO teams just sent over keyword spreadsheets we could barely use. Pinakalp set up AI-driven search workflows focused on local service intent, bringing in steadier inquiries from people ready to book.",
  },
  {
    id: "naina-freelancer",
    authorName: "Naina B.",
    role: "Independent Consultant",
    company: "Freelancer",
    pillar: "security",
    avatarSrc: "/testimonials/naina-b.webp",
    quote:
      "Handling client data alongside AI tools on my own made security feel overwhelming. Pinakalp locked down my accounts, put sensible AI guardrails in place, and explained everything plainly without slowing down my day-to-day work.",
  },
  {
    id: "ruchika-fitness",
    authorName: "Ruchika P.",
    role: "Fitness & Performance Coach",
    company: "Independent Practice",
    pillar: "ai",
    avatarSrc: "/testimonials/ruchika-p.webp",
    quote:
      "Building custom training plans from scratch for every client used to take up my evenings. The AI workout tool tailors sessions to each client’s goals, equipment, and progress while still letting me review and adjust every plan.",
  },
  {
    id: "michel-apr",
    authorName: "Michel D.",
    role: "Head of Operations & Security",
    company: "APR Mobile Accessories",
    pillar: "security",
    clientLogoId: "client-06",
    avatarSrc: "/testimonials/michel-d.webp",
    quote:
      "After a data breach scare, we needed clear priorities and locked-down systems—not panic. They audited our weak points, tightened access controls, and set up practical monitoring so the business runs with real confidence.",
  },
  {
    id: "tejal-hatt",
    authorName: "Tejal O.",
    role: "Head of Growth",
    company: "Hatt Global",
    pillar: "data",
    clientLogoId: "client-12",
    avatarSrc: "/testimonials/tejal-o.webp",
    quote:
      "Manual outreach and tracking were eating hours out of every week. Automating our lead preparation, routing, and cold outreach sequences freed the team to focus on live conversations instead of spreadsheets.",
  },
]

/**
 * Fallback placeholder slots rendered only if TESTIMONIALS is emptied.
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
