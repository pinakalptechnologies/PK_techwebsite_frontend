import { lazy, Suspense } from "react"
import { Route, Routes } from "react-router-dom"

import { SiteShell } from "@/components/site/SiteShell"
import { AboutPage } from "@/pages/AboutPage"
import { InboxPage } from "@/pages/InboxPage"
import { LandingPage } from "@/pages/LandingPage"
import { PillarPage } from "@/pages/PillarPage"
import { RequestPage } from "@/pages/RequestPage"
import { ServicesPage } from "@/pages/ServicesPage"
import { WorkPage } from "@/pages/WorkPage"

const TechHomePage = lazy(() =>
  import("@/pages/TechHomePage").then((module) => ({ default: module.TechHomePage })),
)

export default function App() {
  return (
    <SiteShell>
      <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/software" element={<PillarPage />} />
        <Route path="/ai" element={<PillarPage />} />
        <Route path="/data" element={<PillarPage />} />
        <Route path="/security" element={<PillarPage />} />
        <Route path="/tech" element={<TechHomePage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/work" element={<WorkPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/request" element={<RequestPage />} />
        <Route path="/inbox" element={<InboxPage />} />
      </Routes>
      </Suspense>
    </SiteShell>
  )
}
