import { lazy, Suspense, type ComponentType } from "react"
import { Route, Routes } from "react-router-dom"

import { SiteShell } from "@/components/site/SiteShell"
import { LandingPage } from "@/pages/LandingPage"

const LazyPillarPage = lazy(() =>
  import("@/pages/PillarPage").then((module) => ({ default: module.PillarPage })),
)
const LazyServicesPage = lazy(() =>
  import("@/pages/ServicesPage").then((module) => ({ default: module.ServicesPage })),
)
const LazyWorkPage = lazy(() =>
  import("@/pages/WorkPage").then((module) => ({ default: module.WorkPage })),
)
const LazyAboutPage = lazy(() =>
  import("@/pages/AboutPage").then((module) => ({ default: module.AboutPage })),
)
const LazyRequestPage = lazy(() =>
  import("@/pages/RequestPage").then((module) => ({ default: module.RequestPage })),
)
const LazyInboxPage = lazy(() =>
  import("@/pages/InboxPage").then((module) => ({ default: module.InboxPage })),
)
const LazyTechHomePage = lazy(() =>
  import("@/pages/TechHomePage").then((module) => ({ default: module.TechHomePage })),
)

export type AppPages = {
  PillarPage: ComponentType
  ServicesPage: ComponentType
  WorkPage: ComponentType
  AboutPage: ComponentType
  RequestPage: ComponentType
  InboxPage: ComponentType
  TechHomePage: ComponentType
}

export function prefetchAppRoutes(): void {
  void Promise.allSettled([
    import("@/pages/PillarPage"),
    import("@/pages/ServicesPage"),
    import("@/pages/WorkPage"),
    import("@/pages/AboutPage"),
    import("@/pages/RequestPage"),
    import("@/pages/TechHomePage"),
  ])
}

export default function App({ pages }: { pages?: AppPages }) {
  const PillarPage = pages?.PillarPage ?? LazyPillarPage
  const ServicesPage = pages?.ServicesPage ?? LazyServicesPage
  const WorkPage = pages?.WorkPage ?? LazyWorkPage
  const AboutPage = pages?.AboutPage ?? LazyAboutPage
  const RequestPage = pages?.RequestPage ?? LazyRequestPage
  const InboxPage = pages?.InboxPage ?? LazyInboxPage
  const TechHomePage = pages?.TechHomePage ?? LazyTechHomePage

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
