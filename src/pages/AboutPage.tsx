import { SeoHead } from "@/components/site/SeoHead"

export function AboutPage() {
  return (
    <>
      <SeoHead
        title="About — Pinakalp Technologies"
        description="About Pinakalp — custom software, applied AI, data systems, and security engineering."
        path="/about"
      />
      <main className="about-placeholder-main" aria-label="About Pinakalp" />
    </>
  )
}
