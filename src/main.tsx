import "@fontsource-variable/inter"
import "@fontsource-variable/jetbrains-mono"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

import { Toaster } from "@/components/ui/sonner"
import App, { loadInitialPage } from "@/App.tsx"
import "./index.css"

// Not top-level await: page chunks import this entry, so awaiting one here would deadlock.
void loadInitialPage(window.location.pathname)
  .catch(() => ({}))
  .then((pages) => {
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <BrowserRouter>
          <App pages={pages} />
          <Toaster />
        </BrowserRouter>
      </StrictMode>,
    )
  })
