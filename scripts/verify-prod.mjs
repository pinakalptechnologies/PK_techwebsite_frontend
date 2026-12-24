import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { execFileSync, spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, "..")
const distAssetsDir = path.join(root, "dist", "assets")
const outDir = process.env.VERIFY_OUT_DIR || path.join(os.tmpdir(), "pinakalp-verify-prod")
const PREVIEW_PORT = Number(process.env.VERIFY_PORT || 4179)
const BASE_URL = process.env.VERIFY_BASE_URL || `http://127.0.0.1:${PREVIEW_PORT}`
const EXTERNAL_PREVIEW = Boolean(process.env.VERIFY_BASE_URL)

const failures = []
const fail = (msg) => {
  failures.push(msg)
  console.error(`FAIL: ${msg}`)
}
const pass = (msg) => {
  console.log(`PASS: ${msg}`)
}

function findChromeBinary() {
  const candidates = []
  if (process.env.CHROME_BIN) candidates.push(process.env.CHROME_BIN)
  if (process.platform === "win32") {
    candidates.push(
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
      "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    )
  } else {
    candidates.push(
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
      "/usr/bin/google-chrome",
    )
    const pwCache = path.join(os.homedir(), ".cache", "ms-playwright")
    if (fs.existsSync(pwCache)) {
      for (const entry of fs.readdirSync(pwCache).sort().reverse()) {
        const bin = path.join(pwCache, entry, "chrome-linux", "chrome")
        if (fs.existsSync(bin)) candidates.push(bin)
      }
    }
    // WSL fallback: use Windows-side Chrome/Edge if Linux libs are absent
    candidates.push(
      "/mnt/c/Program Files/Google/Chrome/Application/chrome.exe",
      "/mnt/c/Program Files (x86)/Google/Chrome/Application/chrome.exe",
      "/mnt/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
      "/mnt/c/Program Files/Microsoft/Edge/Application/msedge.exe",
    )
  }
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c
  }
  return null
}

function canRunBinary(bin) {
  if (bin.endsWith(".exe")) return true
  try {
    execFileSync(bin, ["--version"], { stdio: "ignore", timeout: 4000 })
    return true
  } catch {
    return false
  }
}

function toLaunchUserDataDir(bin, dir) {
  if (bin.endsWith(".exe") && process.platform !== "win32") {
    return execFileSync("wslpath", ["-w", dir], { encoding: "utf8" }).trim()
  }
  return dir
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // retry
    }
    await sleep(150)
  }
  throw new Error(`Timed out waiting for preview server at ${url}`)
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl)
    this.nextId = 1
    this.pending = new Map()
    this.listeners = new Map()
  }

  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true })
      this.ws.addEventListener("error", reject, { once: true })
    })
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data))
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)))
        else resolve(msg.result)
      } else if (msg.method) {
        const handlers = this.listeners.get(msg.method)
        if (handlers) for (const fn of handlers) fn(msg.params)
      }
    })
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, [])
    this.listeners.get(method).push(fn)
  }

  send(method, params = {}) {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    if (res.exceptionDetails) {
      throw new Error(`Evaluate failed: ${res.exceptionDetails.text} ${res.exceptionDetails.exception?.description || ""}`)
    }
    return res.result?.value
  }

  close() {
    try {
      this.ws.close()
    } catch {
      // ignore
    }
  }
}

async function launchChrome(chromeBin) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "pk-verify-chrome-"))
  const launchDir = toLaunchUserDataDir(chromeBin, userDataDir)
  const proc = spawn(
    chromeBin,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu-sandbox",
      "--disable-dev-shm-usage",
      "--use-gl=angle",
      "--use-angle=swiftshader-webgl",
      "--enable-unsafe-swiftshader",
      "--window-size=1440,900",
      "--remote-debugging-port=0",
      `--user-data-dir=${launchDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  )

  const browserWsUrl = await new Promise((resolve, reject) => {
    let buf = ""
    const timer = setTimeout(() => reject(new Error("Timed out waiting for Chrome DevTools WS URL")), 15000)
    proc.stderr.on("data", (chunk) => {
      buf += chunk.toString()
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/)
      if (m) {
        clearTimeout(timer)
        resolve(m[1])
      }
    })
    proc.once("exit", (code) => {
      clearTimeout(timer)
      reject(new Error(`Chrome exited early with code ${code}: ${buf}`))
    })
  })

  // Fetch page target WebSocket URL
  const origin = browserWsUrl.replace(/^ws:/, "http:").replace(/\/devtools\/browser\/.*$/, "")
  const targets = await (await fetch(`${origin}/json/list`)).json()
  const page = targets.find((t) => t.type === "page")
  if (!page?.webSocketDebuggerUrl) throw new Error("No page target found in Chrome")

  const cleanup = () => {
    try {
      proc.kill("SIGKILL")
    } catch {
      // ignore
    }
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true })
    } catch {
      // ignore
    }
  }

  return { wsUrl: page.webSocketDebuggerUrl, cleanup }
}

function checkBuiltCss() {
  console.log("=== 1. Inspecting built dist/assets/index-*.css ===")
  if (!fs.existsSync(distAssetsDir)) {
    fail(`Missing ${distAssetsDir}`)
    return
  }
  const cssFile = fs.readdirSync(distAssetsDir).find((f) => /^index-.*\.css$/.test(f))
  if (!cssFile) {
    fail("No index-*.css found in dist/assets/")
    return
  }
  const css = fs.readFileSync(path.join(distAssetsDir, cssFile), "utf8")
  const unprefixed = (css.match(/(?<!-webkit-)backdrop-filter\s*:/g) || []).length
  const prefixed = (css.match(/-webkit-backdrop-filter\s*:/g) || []).length
  const lgRefs = (css.match(/url\(#lg-distortion\)/g) || []).length
  const navBarTransform = (css.match(/\.nav-bar\{[^}]*transform:[^;}]+/) || [null])[0]
  const loaderClass = (css.match(/\.loader(?:\.is-leaving|-bar|-count)?\{/) || [null])[0]

  console.log(`CSS file: ${cssFile} (${css.length} bytes)`)
  console.log(`  unprefixed backdrop-filter: count = ${unprefixed}`)
  console.log(`  -webkit-backdrop-filter: count    = ${prefixed}`)
  console.log(`  url(#lg-distortion) count         = ${lgRefs}`)

  if (unprefixed >= 40) pass(`unprefixed backdrop-filter count (${unprefixed}) >= 40`)
  else fail(`unprefixed backdrop-filter count (${unprefixed}) < 40`)

  if (lgRefs >= 4) pass(`url(#lg-distortion) count (${lgRefs}) >= 4`)
  else fail(`url(#lg-distortion) count (${lgRefs}) < 4`)

  if (navBarTransform) fail(`.nav-bar still has transform: ${navBarTransform}`)
  else pass(`.nav-bar has no transform ancestor`)

  if (loaderClass) fail(`Unused .loader CSS still present: ${loaderClass}`)
  else pass(`Unused .loader CSS removed`)

  const navMegaMatch = css.match(/\.nav-mega\{[^}]+\}/)
  const navScrolledBeforeMatch = css.match(/\.nav-bar\.is-scrolled:before\{[^}]+\}/)
  const svgOverrideMatch = css.match(/[^{}]*supports-svg-backdrop[^{]*\.nav-bar\.is-scrolled:before[^{]*\{[^}]+\}/)
  console.log("  EXCERPT .nav-mega:", navMegaMatch?.[0] || "MISSING")
  console.log("  EXCERPT .nav-bar.is-scrolled:before:", navScrolledBeforeMatch?.[0] || "MISSING")
  console.log("  EXCERPT supports-svg-backdrop (.nav-bar.is-scrolled:before):", svgOverrideMatch?.[0] || "MISSING")
}

async function runBrowserChecks() {
  console.log("\n=== 2. Running headless Chromium checks against vite preview ===")
  let chromeBin = findChromeBinary()
  if (chromeBin && !canRunBinary(chromeBin)) {
    const winFallbacks = [
      "/mnt/c/Program Files/Google/Chrome/Application/chrome.exe",
      "/mnt/c/Program Files (x86)/Google/Chrome/Application/chrome.exe",
      "/mnt/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
      "/mnt/c/Program Files/Microsoft/Edge/Application/msedge.exe",
    ]
    chromeBin = winFallbacks.find((c) => fs.existsSync(c)) || null
  }
  if (!chromeBin) {
    fail("No runnable Chromium/Chrome binary found")
    return
  }
  console.log(`Using Chromium: ${chromeBin}`)
  fs.mkdirSync(outDir, { recursive: true })

  const viteBin = path.join(root, "node_modules", "vite", "bin", "vite.js")
  const preview = EXTERNAL_PREVIEW
    ? null
    : spawn(
        process.execPath,
        [viteBin, "preview", "--host", "127.0.0.1", "--port", String(PREVIEW_PORT), "--strictPort"],
        { cwd: root, stdio: ["ignore", "pipe", "pipe"] },
      )

  let chromeCleanup = null
  let cdp = null
  try {
    await waitForServer(`${BASE_URL}/`)
    const launched = await launchChrome(chromeBin)
    chromeCleanup = launched.cleanup
    cdp = new CdpClient(launched.wsUrl)
    await cdp.open()

    const consoleErrors = []
    const failedRequests = []
    const requestUrls = new Map()

    await cdp.send("Page.enable")
    await cdp.send("Runtime.enable")
    await cdp.send("Network.enable")
    await cdp.send("Log.enable")
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    })

    cdp.on("Runtime.consoleAPICalled", (p) => {
      if (p.type === "error") consoleErrors.push(p.args?.map((a) => a.value ?? a.description).join(" "))
    })
    cdp.on("Runtime.exceptionThrown", (p) => {
      consoleErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || "exception")
    })
    cdp.on("Log.entryAdded", (p) => {
      if (p.entry?.level === "error") consoleErrors.push(`${p.entry.source}: ${p.entry.text}`)
    })
    cdp.on("Network.requestWillBeSent", (p) => {
      requestUrls.set(p.requestId, p.request.url)
    })
    cdp.on("Network.responseReceived", (p) => {
      if (p.response.status >= 400) {
        failedRequests.push(`${p.response.status} ${p.response.url}`)
      }
    })
    cdp.on("Network.loadingFailed", (p) => {
      if (!p.canceled) {
        failedRequests.push(`FAILED(${p.errorText}) ${requestUrls.get(p.requestId) || p.requestId}`)
      }
    })

    const navigateAndWait = async (urlPath) => {
      const loadDone = new Promise((resolve) => {
        const handler = () => resolve()
        if (!cdp.listeners.has("Page.loadEventFired")) cdp.listeners.set("Page.loadEventFired", [])
        const arr = cdp.listeners.get("Page.loadEventFired")
        const once = () => {
          const i = arr.indexOf(once)
          if (i >= 0) arr.splice(i, 1)
          handler()
        }
        arr.push(once)
      })
      await cdp.send("Page.navigate", { url: `${BASE_URL}${urlPath}` })
      await loadDone
      await cdp.eval(`document.fonts ? document.fonts.ready : Promise.resolve()`)
      await sleep(500)
    }

    const saveShot = async (filename) => {
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png" })
      const dest = path.join(outDir, filename)
      fs.writeFileSync(dest, Buffer.from(data, "base64"))
      console.log(`  Screenshot saved: ${dest}`)
    }

    const checkRoute = async (label, { checkScrolled = false, shotTop, shotScrolled }) => {
      const hasLoader = await cdp.eval(`Boolean(document.querySelector('.loader'))`)
      if (hasLoader) fail(`${label}: .loader element is still rendered`)
      else pass(`${label}: no .loader element rendered`)

      const opened = await cdp.eval(`(() => {
        const btn = [...document.querySelectorAll('.nav-sector-btn')].find(b => b.textContent?.includes('PORTFOLIO'));
        if (!btn) return false;
        btn.click();
        return true;
      })()`)
      if (!opened) {
        fail(`${label}: could not find PORTFOLIO button`)
        return
      }
      await sleep(400)

      const inspect = async (scrollLabel) => {
        const res = await cdp.eval(`(() => {
          const menu = document.getElementById('nav-mega-portfolio');
          const pill = document.querySelector('.nav-search-pill');
          const navBar = document.querySelector('.nav-bar');
          const p = menu?.querySelector('.nav-mega-foot p');
          const link = menu?.querySelector('.nav-mega-foot a');
          const pr = p?.getBoundingClientRect();
          const lr = link?.getBoundingClientRect();
          const intersects = Boolean(pr && lr && !(lr.right <= pr.left || lr.left >= pr.right || lr.bottom <= pr.top || lr.top >= pr.bottom));
          return {
            supportsSvgClass: document.documentElement.classList.contains('supports-svg-backdrop'),
            hasLgFilter: Boolean(document.querySelector('svg filter#lg-distortion')),
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            navBarClass: navBar?.className || '',
            navBarTransform: navBar ? getComputedStyle(navBar).transform : null,
            navBarBeforeBf: navBar ? getComputedStyle(navBar, '::before').backdropFilter : null,
            menuBf: menu ? getComputedStyle(menu).backdropFilter : null,
            menuBg: menu ? getComputedStyle(menu).backgroundColor : null,
            pillBf: pill ? getComputedStyle(pill).backdropFilter : null,
            pillBeforeBf: pill ? getComputedStyle(pill, '::before').backdropFilter : null,
            footTextOverlap: intersects,
            footPRect: pr ? { top: pr.top, bottom: pr.bottom } : null,
            footLinkRect: lr ? { top: lr.top, bottom: lr.bottom } : null,
          };
        })()`)

        console.log(`  [${label} @ ${scrollLabel}]`, JSON.stringify(res))

        if (!res.hasLgFilter) fail(`${label} @ ${scrollLabel}: svg filter#lg-distortion missing`)
        else pass(`${label} @ ${scrollLabel}: svg filter#lg-distortion present`)

        if (!res.supportsSvgClass) fail(`${label} @ ${scrollLabel}: html.supports-svg-backdrop class not added`)
        else pass(`${label} @ ${scrollLabel}: html.supports-svg-backdrop active`)

        if (!res.menuBf || res.menuBf === "none") fail(`${label} @ ${scrollLabel}: .nav-mega backdropFilter is '${res.menuBf}'`)
        else pass(`${label} @ ${scrollLabel}: .nav-mega backdropFilter = ${res.menuBf}`)

        const effectivePillBf = res.pillBeforeBf && res.pillBeforeBf !== "none" ? res.pillBeforeBf : res.pillBf
        if (!effectivePillBf || effectivePillBf === "none") fail(`${label} @ ${scrollLabel}: .nav-search-pill backdropFilter is '${effectivePillBf}'`)
        else pass(`${label} @ ${scrollLabel}: .nav-search-pill backdropFilter = ${effectivePillBf}`)

        if (res.navBarTransform && res.navBarTransform !== "none") fail(`${label} @ ${scrollLabel}: .nav-bar transform is '${res.navBarTransform}'`)
        else pass(`${label} @ ${scrollLabel}: .nav-bar transform is none`)

        if (res.footTextOverlap) fail(`${label} @ ${scrollLabel}: 'View all work ->' overlaps summary paragraph`)
        else pass(`${label} @ ${scrollLabel}: .nav-mega-left paragraph and CTA link have no overlap`)

        if (res.scrollWidth > res.innerWidth + 1) fail(`${label} @ ${scrollLabel}: horizontal overflow (${res.scrollWidth} > ${res.innerWidth})`)
        else pass(`${label} @ ${scrollLabel}: no horizontal overflow (${res.scrollWidth}/${res.innerWidth})`)

        if (scrollLabel === "scrollY=240") {
          if (!res.navBarBeforeBf || !res.navBarBeforeBf.includes("blur(") || res.navBarBeforeBf.includes("lg-distortion")) fail(`${label} @ ${scrollLabel}: .nav-bar.is-scrolled::before backdropFilter is '${res.navBarBeforeBf}', expected plain blur with no warp`)
          else pass(`${label} @ ${scrollLabel}: .nav-bar.is-scrolled::before backdropFilter = ${res.navBarBeforeBf}`)
        }
      }

      await inspect("scrollY=0")
      if (shotTop) await saveShot(shotTop)

      if (checkScrolled) {
        await cdp.eval(`window.scrollTo(0, 240)`)
        await sleep(450)
        await inspect("scrollY=240")
        if (shotScrolled) await saveShot(shotScrolled)
      }
    }

    await navigateAndWait("/")
    await checkRoute("/", {
      checkScrolled: true,
      shotTop: "verify-prod-home-top.png",
      shotScrolled: "verify-prod-home-scrolled.png",
    })

    await navigateAndWait("/services")
    await checkRoute("/services", {
      checkScrolled: false,
      shotTop: "verify-prod-services.png",
    })

    if (consoleErrors.length) fail(`Console errors detected:\n  - ${consoleErrors.join("\n  - ")}`)
    else pass("0 console errors")

    if (failedRequests.length) fail(`Failed network requests detected:\n  - ${failedRequests.join("\n  - ")}`)
    else pass("0 failed network requests")
  } finally {
    if (cdp) cdp.close()
    if (chromeCleanup) chromeCleanup()
    if (preview) {
      try {
        preview.kill("SIGTERM")
      } catch {
        // ignore
      }
    }
  }
}

checkBuiltCss()
await runBrowserChecks()

if (failures.length) {
  console.error(`\nverify:prod FAILED with ${failures.length} issue(s).`)
  process.exit(1)
}
console.log("\nverify:prod PASSED all checks.")
