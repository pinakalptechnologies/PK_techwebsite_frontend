import { useEffect, useMemo } from "react"

import { SITE_URL } from "@/content/siteCore"

type SeoHeadProps = {
  title: string
  description: string
  path: string
  noindex?: boolean
  schemas?: Record<string, unknown>[]
}

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Pinakalp",
  url: SITE_URL,
  slogan: "Precise execution of imagination",
  description:
    "Multi-domain custom engineering studio specializing in Software, AI, Data, and Security systems across web browsers, cloud infrastructure, APIs, and browser extensions.",
}

let ssrJsonLd: string[] = []

export function takeSsrJsonLd(): string[] {
  const copy = ssrJsonLd
  ssrJsonLd = []
  return copy
}

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Pinakalp",
  url: SITE_URL,
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/services?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
}

export function SeoHead({ title, description, path, noindex = false, schemas = [] }: SeoHeadProps) {
  const normalizedPath = path === "/" ? "/" : `/${path.replace(/^\/+|\/+$/g, "").toLowerCase()}`
  const canonical = `${SITE_URL}${normalizedPath}`

  const serializedSchemas = useMemo(() => {
    if (noindex) return []
    return [organizationSchema, websiteSchema, ...schemas].map((schema) => JSON.stringify(schema))
  }, [noindex, schemas])

  if (typeof window === "undefined") {
    ssrJsonLd = serializedSchemas
  }

  useEffect(() => {
    if (typeof document === "undefined") return
    document.querySelectorAll('script[data-seo-jsonld="true"]').forEach((node) => node.remove())
    for (const json of serializedSchemas) {
      const script = document.createElement("script")
      script.type = "application/ld+json"
      script.setAttribute("data-seo-jsonld", "true")
      script.textContent = json
      document.head.appendChild(script)
    }
    return () => {
      document.querySelectorAll('script[data-seo-jsonld="true"]').forEach((node) => node.remove())
    }
  }, [serializedSchemas])

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow"} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Pinakalp" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
    </>
  )
}
