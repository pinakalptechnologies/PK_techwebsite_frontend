import { lazy, Suspense, type ComponentType } from "react"
import { Route, Routes, useLocation } from "react-router-dom"

import { RouteErrorBoundary } from "@/components/site/RouteErrorBoundary"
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

// Loads the first route's chunk before the first render, so the prerendered HTML is replaced by the page and not by the fallback.
export async function loadInitialPage(pathname: string): Promise<Partial<AppPages>> {
  switch (pathname.replace(/\/+$/, "")) {
    case "/software":
    case "/ai":
    case "/data":
    case "/security":
      return import("@/pages/PillarPage")
    case "/tech":
      return import("@/pages/TechHomePage")
    case "/services":
      return import("@/pages/ServicesPage")
    case "/work":
      return import("@/pages/WorkPage")
    case "/about":
      return import("@/pages/AboutPage")
    case "/request":
      return import("@/pages/RequestPage")
    case "/inbox":
      return import("@/pages/InboxPage")
    default:
      return {}
  }
}

export default function App({ pages }: { pages?: Partial<AppPages> }) {
  const { pathname } = useLocation()
  const PillarPage = pages?.PillarPage ?? LazyPillarPage
  const ServicesPage = pages?.ServicesPage ?? LazyServicesPage
  const WorkPage = pages?.WorkPage ?? LazyWorkPage
  const AboutPage = pages?.AboutPage ?? LazyAboutPage
  const RequestPage = pages?.RequestPage ?? LazyRequestPage
  const InboxPage = pages?.InboxPage ?? LazyInboxPage
  const TechHomePage = pages?.TechHomePage ?? LazyTechHomePage

  return (
    <SiteShell>
      <RouteErrorBoundary resetKey={pathname}>
        <Suspense fallback={<div style={{ minHeight: "100vh", background: "#090D16" }} />}>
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
      </RouteErrorBoundary>
    </SiteShell>
  )
}
