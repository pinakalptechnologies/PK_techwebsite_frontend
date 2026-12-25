"use client";

// Warp Carousel adapted from Louis Studios (https://studios.lou15.com/?ref=21st-code).
// Configured with autoplay off by default so the ring rests dead-center and turns on drag, click, or arrow keys.

import * as React from "react";

import { getMaxDpr, prefersReducedMotion, subscribeReducedMotion } from "@/lib/media";
import {
  allocateCardArray,
  createGL,
  disposeGL,
  drawGLSet,
  pollGLReady,
  uploadCardLayer,
  type GLState,
} from "@/components/ui/warp-carousel-gl";
import {
  autoplayProgress,
  CH,
  CW,
  DEFAULT_WARP_FONT,
  DRIFT,
  drawFallback,
  getOrPaintCardCanvas,
  glowShape,
  LEAD,
  loadCardBitmap,
  parseColor,
  poseAt,
  REST_PHASE,
  spin,
  spinN,
  STEP_FRAMES,
  WARP_CAROUSEL_CARDS,
  type Pose,
  type WarpCard,
  type WarpCardDetail,
  type WarpCarouselProps,
} from "@/components/ui/warp-carousel-paint";

export { WARP_CAROUSEL_CARDS, type WarpCard, type WarpCardDetail, type WarpCarouselProps };

const mod = (a: number, n: number) => ((a % n) + n) % n;

interface Live {
  P: number;
  from: number;
  to: number;
  t0: number;
  n: number;
  v: number;
  mode: "rest" | "spin" | "drag" | "spring" | "fade";
  nextAuto: number;
  autoPending: boolean;
  fadeFrom: number;
  fadeT0: number;
  dragX: number;
  dragP: number;
  downX: number;
  moved: boolean;
  lastT: number;
  visible: boolean;
  hiddenAt: number;
}

export function WarpCarousel({
  cards = WARP_CAROUSEL_CARDS,
  index,
  defaultIndex = 0,
  onIndexChange,
  onCardClick,
  autoplay = false,
  interval = 3.6667,
  step = 1,
  background = "#000000",
  glow,
  warp = 1,
  font = DEFAULT_WARP_FONT,
  seconds,
  ariaLabel = "Featured projects carousel",
  className,
  style,
}: WarpCarouselProps) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [reduced, setReduced] = React.useState(prefersReducedMotion);

  React.useEffect(() => {
    setReduced(prefersReducedMotion());
    return subscribeReducedMotion(setReduced);
  }, []);

  const uniqueCards = React.useMemo(
    () => (cards && cards.length ? cards : WARP_CAROUSEL_CARDS),
    [cards],
  );
  const list = React.useMemo(() => {
    const out: WarpCard[] = [];
    while (out.length < 4) out.push(...uniqueCards);
    return out;
  }, [uniqueCards]);
  const realCount = uniqueCards.length;
  const N = list.length;
  const stepN = Math.max(1, Math.round(step));
  const gap = Math.max(0.5, interval);
  const restDrift = autoplay ? DRIFT : 0;

  const controlled = index !== undefined;
  const [inner, setInner] = React.useState(defaultIndex);
  const current = controlled ? (index as number) : inner;
  const startIdx = React.useRef(current).current;

  const live = React.useRef<Live>({
    P: current,
    from: current,
    to: current,
    t0: 0,
    n: STEP_FRAMES,
    v: 0,
    mode: "rest",
    nextAuto: Infinity,
    autoPending: false,
    fadeFrom: current,
    fadeT0: 0,
    dragX: 0,
    dragP: 0,
    downX: 0,
    moved: false,
    lastT: 0,
    visible: false,
    hiddenAt: 0,
  });
  const props = React.useRef({ onIndexChange, onCardClick, controlled, autoplay, gap, stepN, seconds, reduced, realCount, restDrift });
  props.current = { onIndexChange, onCardClick, controlled, autoplay, gap, stepN, seconds, reduced, realCount, restDrift };
  const handles = React.useRef<{ kick: () => void; draw: () => void }>({ kick: () => {}, draw: () => {} });

  const lastIndex = React.useRef(current);
  const request = React.useCallback((next: number) => {
    const p = props.current;
    if (p.onIndexChange) p.onIndexChange(mod(next, p.realCount));
    if (!p.controlled) setInner(next);
  }, []);

  React.useEffect(() => {
    const L = live.current;
    const prev = lastIndex.current;
    lastIndex.current = current;
    if (prev === current) return;
    let delta = current - prev;
    if (props.current.controlled && Math.abs(delta) > realCount / 2) delta -= Math.sign(delta) * realCount;
    const now = performance.now() / 1000;
    const fromAuto = L.autoPending;
    L.autoPending = false;
    if (props.current.reduced) {
      L.fadeFrom = L.P;
      L.P = Math.round(L.P) + delta;
      L.mode = "fade";
      L.fadeT0 = now;
    } else if (L.mode !== "spring") {
      const d = props.current.restDrift;
      const base = Math.round(L.P - d) + delta;
      L.from = L.P;
      L.to = base + d;
      L.t0 = now;
      L.n = fromAuto ? props.current.gap * 30 : 38;
      L.mode = "spin";
    }
    if (!fromAuto) L.nextAuto = now + props.current.gap;
    handles.current.kick();
  }, [current, realCount]);

  React.useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    let disposed = false;
    let started = false;
    let cleanupInner: (() => void) | null = null;
    let wakeIo: IntersectionObserver | null = null;
    let idleId = 0;
    let idleTimer = 0;

    const cancelIdle = () => {
      if (idleId && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
        idleId = 0;
      }
      if (idleTimer) {
        window.clearTimeout(idleTimer);
        idleTimer = 0;
      }
    };

    const startEngine = () => {
      if (disposed || started) return;
      started = true;
      cancelIdle();
      wakeIo?.disconnect();
      wakeIo = null;

      let gls: GLState | null = createGL(canvas);
      let ctx2d: CanvasRenderingContext2D | null = null;
      if (!gls) ctx2d = canvas.getContext("2d");
      const maxDpr = getMaxDpr(2, gls?.gl ?? null);

      let uniqueCanvases: HTMLCanvasElement[] = [];
      let uniqueBitmaps: (ImageBitmap | null)[] = [];
      let texW = 0;
      let cardsReady = false;
      let paintSeq = 0;
      let paintTimer = 0;
      let raf = 0;
      let compileRaf = 0;
      let lost = false;
      const allHaveTextures = uniqueCards.every((c) => Boolean(c.textureSrc));
      const bg = parseColor(background, [0, 0, 0]);
      const glowOverride = glow ? parseColor(glow) : null;
      // Upload only unique cards (3 layers instead of 6) and map slot c -> c % realCount.
      const glowCols = uniqueCards.map((c) => (glowOverride ? glowOverride : parseColor(c.glow || "#7fd0f0")));

      const closeBitmaps = () => {
        for (const bm of uniqueBitmaps) bm?.close?.();
        uniqueBitmaps = [];
      };

      const cancelPaintQueue = () => {
        if (paintTimer) {
          window.clearTimeout(paintTimer);
          paintTimer = 0;
        }
      };

      const paintAll = (w: number, immediate = false) => {
        cancelPaintQueue();
        const mySeq = ++paintSeq;
        const h = Math.round((w * CH) / CW);
        texW = w;
        cardsReady = false;

        if (allHaveTextures && gls) {
          void Promise.all(uniqueCards.map((c) => loadCardBitmap(c))).then((loaded) => {
            if (disposed || lost || mySeq !== paintSeq || !gls) {
              for (const bm of loaded) bm?.close?.();
              return;
            }
            const first = loaded[0];
            if (first && loaded.every((bm) => bm && bm.width === first.width && bm.height === first.height)) {
              closeBitmaps();
              uniqueBitmaps = loaded;
              allocateCardArray(gls, first.width, first.height, uniqueCards.length);
              for (let i = 0; i < loaded.length; i++) {
                uploadCardLayer(gls, i, loaded[i]!, i === loaded.length - 1);
              }
              cardsReady = true;
              draw(performance.now() / 1000);
              return;
            }
            for (const bm of loaded) bm?.close?.();
            // Fallback to Canvas2D if any pre-baked WebP failed to load or mismatched dimensions.
            paintAllCanvas(w, h, mySeq, true);
          });
          return;
        }

        paintAllCanvas(w, h, mySeq, immediate);
      };

      const paintAllCanvas = (w: number, h: number, mySeq: number, immediate: boolean) => {
        uniqueCanvases = new Array(uniqueCards.length);
        if (gls) allocateCardArray(gls, w, h, uniqueCards.length);

        const uploadOne = (idx: number) => {
          const cv = getOrPaintCardCanvas(uniqueCards[idx], w, font);
          uniqueCanvases[idx] = cv;
          if (gls) uploadCardLayer(gls, idx, cv, idx === uniqueCards.length - 1);
        };

        if (immediate || seconds !== undefined) {
          for (let i = 0; i < uniqueCards.length; i++) uploadOne(i);
          cardsReady = true;
          draw(performance.now() / 1000);
          return;
        }

        // Paint and upload one card per macrotask when warming offscreen so main thread stays responsive.
        let nextIdx = 0;
        const stepPaint = () => {
          paintTimer = 0;
          if (disposed || lost || mySeq !== paintSeq) return;
          uploadOne(nextIdx++);
          if (nextIdx < uniqueCards.length) {
            paintTimer = window.setTimeout(stepPaint, 16);
          } else {
            cardsReady = true;
            draw(performance.now() / 1000);
          }
        };
        paintTimer = window.setTimeout(stepPaint, 0);
      };

      const flushRemainingCards = () => {
        if (cardsReady || !texW || (allHaveTextures && gls)) return;
        cancelPaintQueue();
        paintSeq++;
        for (let i = 0; i < uniqueCards.length; i++) {
          if (!uniqueCanvases[i]) {
            const cv = getOrPaintCardCanvas(uniqueCards[i], texW, font);
            uniqueCanvases[i] = cv;
            if (gls) uploadCardLayer(gls, i, cv, i === uniqueCards.length - 1);
          }
        }
        cardsReady = true;
      };

      const fonts = (document as unknown as { fonts?: FontFaceSet }).fonts;
      let fontsReady = (allHaveTextures && Boolean(gls)) || !fonts || fonts.status === "loaded" || !fonts.ready;
      let fontTimer: number | null = null;

      let W = 0;
      let H = 0;
      let unit = 1;
      const resize = () => {
        const r = wrap.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        W = Math.max(2, Math.round(r.width * dpr));
        H = Math.max(2, Math.round(r.height * dpr));
        if (canvas.width !== W) canvas.width = W;
        if (canvas.height !== H) canvas.height = H;
        unit = Math.min(W / 720, H / 440);
        if (!fontsReady) return;
        const want =
          allHaveTextures && gls
            ? 512
            : Math.min(1024, Math.max(256, Math.round(CW * unit * 1.25)));
        if (want !== texW) paintAll(want, live.current.visible);
      };

      const poseSet = (P: number) => {
        const ids = Array.from({ length: N }, (_, c) => ({ c, q: mod(c - P + N / 2, N) - N / 2 }))
          .sort((a, b) => Math.abs(a.q) - Math.abs(b.q))
          .slice(0, 4);
        return ids.map(({ c, q }) =>
          Math.abs(q) > 2.05 ? { pose: [0, 0, 0] as Pose, layer: -1 } : { pose: poseAt(q), layer: c % realCount },
        );
      };

      const L = live.current;
      const progressAt = (now: number) => {
        const p = props.current;
        if (p.seconds !== undefined) {
          if (p.reduced) {
            const k = p.seconds < LEAD ? 0 : Math.floor((p.seconds - LEAD) / p.gap) + 1;
            return { P: startIdx + k * p.stepN, Pb: 0, mix: 0 };
          }
          return { P: autoplayProgress(p.seconds, startIdx, p.stepN, p.gap), Pb: 0, mix: 0 };
        }
        if (L.mode === "spin") {
          const f = (now - L.t0) * 30;
          L.P = L.from + (L.to - L.from) * spinN(f, L.n);
          if (f >= L.n) {
            L.P = L.to;
            L.mode = "rest";
          }
        } else if (L.mode === "spring") {
          const dt = Math.min(0.034, Math.max(0, now - L.lastT));
          L.lastT = now;
          const sub = 4;
          for (let i = 0; i < sub; i++) {
            const acc = -60 * (L.P - L.to) - 13 * L.v;
            L.v += (acc * dt) / sub;
            L.P += (L.v * dt) / sub;
          }
          if (Math.abs(L.P - L.to) < 4e-4 && Math.abs(L.v) < 3e-3) {
            L.P = L.to;
            L.v = 0;
            L.mode = "rest";
          }
        } else if (L.mode === "fade") {
          const m = Math.min(1, (now - L.fadeT0) / 0.45);
          if (m >= 1) L.mode = "rest";
          return { P: L.P, Pb: L.fadeFrom, mix: 1 - m * m * (3 - 2 * m) };
        }
        return { P: L.P, Pb: 0, mix: 0 };
      };

      const poseArr = new Float32Array(16);
      const glowArr = new Float32Array(12);
      const shapeArr = new Float32Array(12);
      const fill = (set: { pose: Pose; layer: number }[]) => {
        for (let i = 0; i < 4; i++) {
          const s = set[i];
          poseArr[i * 4] = s.pose[0];
          poseArr[i * 4 + 1] = s.pose[1];
          poseArr[i * 4 + 2] = s.pose[2];
          poseArr[i * 4 + 3] = s.layer;
          const gc = s.layer >= 0 ? glowCols[s.layer] : [255, 255, 255];
          glowArr[i * 3] = gc[0] / 255;
          glowArr[i * 3 + 1] = gc[1] / 255;
          glowArr[i * 3 + 2] = gc[2] / 255;
          const gs = s.layer >= 0 ? glowShape(s.pose) : [0, 1, 0];
          shapeArr[i * 3] = gs[0];
          shapeArr[i * 3 + 1] = gs[1];
          shapeArr[i * 3 + 2] = gs[2];
        }
      };

      const draw = (now: number) => {
        if (disposed || lost || !fontsReady || !cardsReady) return;
        const { P, Pb, mix } = progressAt(now);
        const setA = poseSet(P);
        if (gls) {
          if (!pollGLReady(gls)) {
            if (!gls.failed && !compileRaf) {
              compileRaf = requestAnimationFrame(waitCompile);
            }
            return;
          }
          const warpClamped = Math.max(0, Math.min(1, warp));
          gls.gl.viewport(0, 0, W, H);
          fill(setA);
          drawGLSet(gls, W, H, unit, warpClamped, bg, poseArr, glowArr, shapeArr);
          if (mix > 0) {
            const { gl } = gls;
            fill(poseSet(Pb));
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
            gl.blendColor(0, 0, 0, mix);
            drawGLSet(gls, W, H, unit, warpClamped, bg, poseArr, glowArr, shapeArr);
            gl.disable(gl.BLEND);
          }
        } else if (ctx2d) {
          const css = `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`;
          drawFallback(ctx2d, W, H, unit, setA, uniqueCanvases, css, glowCols);
          if (mix > 0) {
            ctx2d.globalAlpha = mix;
            drawFallback(ctx2d, W, H, unit, poseSet(Pb), uniqueCanvases, css, glowCols);
            ctx2d.globalAlpha = 1;
          }
        }
      };

      const waitCompile = () => {
        compileRaf = 0;
        if (disposed || lost || !gls) return;
        if (pollGLReady(gls)) {
          draw(performance.now() / 1000);
          kick();
        } else if (!gls.failed) {
          compileRaf = requestAnimationFrame(waitCompile);
        } else {
          // Graceful 2D fallback if shader link ever failed.
          disposeGL(gls);
          gls = null;
          ctx2d = canvas.getContext("2d");
          draw(performance.now() / 1000);
        }
      };

      const loop = () => {
        raf = 0;
        if (disposed || lost || !L.visible) return;
        const now = performance.now() / 1000;
        const p = props.current;
        if (p.seconds === undefined && p.autoplay && L.mode !== "drag" && L.mode !== "spring" && now >= L.nextAuto) {
          L.nextAuto = Math.max(L.nextAuto + p.gap, now + p.gap * 0.5);
          L.autoPending = true;
          request(lastIndex.current + p.stepN);
        }
        draw(now);
        const busy = p.seconds === undefined && (L.mode !== "rest" || p.autoplay);
        if (busy) raf = requestAnimationFrame(loop);
      };

      const kick = () => {
        if (!raf && !disposed && !lost && L.visible) raf = requestAnimationFrame(loop);
      };
      handles.current = { kick, draw: () => draw(performance.now() / 1000) };

      const t0 = performance.now() / 1000;
      if (props.current.autoplay && !props.current.reduced && props.current.seconds === undefined) {
        L.from = current - props.current.stepN + DRIFT;
        L.to = current + DRIFT;
        L.t0 = t0 - REST_PHASE / 30;
        L.n = STEP_FRAMES;
        L.mode = "spin";
        L.P = L.from + (L.to - L.from) * spin(REST_PHASE);
        L.nextAuto = t0 + LEAD;
      } else {
        L.P = current;
        L.from = current;
        L.to = current;
        L.mode = "rest";
        L.nextAuto = Infinity;
      }

      resize();
      const ro = new ResizeObserver(() => {
        resize();
        draw(performance.now() / 1000);
      });
      ro.observe(wrap);

      const setVisible = (vis: boolean) => {
        const now = performance.now() / 1000;
        if (vis === L.visible) return;
        if (!vis) L.hiddenAt = now;
        else if (L.hiddenAt > 0) {
          const dt = now - L.hiddenAt;
          L.t0 += dt;
          L.fadeT0 += dt;
          L.nextAuto += dt;
          L.lastT = now;
        }
        L.visible = vis;
        if (vis) {
          flushRemainingCards();
          draw(now);
          kick();
        }
      };
      let inView = false;
      const io = new IntersectionObserver((ents) => {
        inView = ents.some((e) => e.isIntersecting);
        setVisible(inView && document.visibilityState === "visible");
      });
      io.observe(wrap);
      const onVis = () => setVisible(inView && document.visibilityState === "visible");
      document.addEventListener("visibilitychange", onVis);

      const onLost = (e: Event) => {
        e.preventDefault();
        lost = true;
        closeBitmaps();
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        if (compileRaf) {
          cancelAnimationFrame(compileRaf);
          compileRaf = 0;
        }
        cancelPaintQueue();
      };
      const onRestored = () => {
        if (disposed || !lost) return;
        lost = false;
        gls = createGL(canvas);
        texW = 0;
        resize();
        kick();
      };
      canvas.addEventListener("webglcontextlost", onLost);
      canvas.addEventListener("webglcontextrestored", onRestored);

      const repaint = () => {
        if (disposed || !fontsReady) return;
        texW = 0;
        resize();
        draw(performance.now() / 1000);
      };
      const markFontsReady = () => {
        if (disposed || fontsReady) return;
        fontsReady = true;
        if (fontTimer !== null) {
          window.clearTimeout(fontTimer);
          fontTimer = null;
        }
        texW = 0;
        resize();
        draw(performance.now() / 1000);
      };
      fonts?.addEventListener?.("loadingdone", repaint);

      if (!fontsReady && fonts?.ready) {
        const timeoutPromise = new Promise<void>((resolve) => {
          fontTimer = window.setTimeout(resolve, 800);
        });
        void Promise.race([fonts.ready, timeoutPromise]).then(markFontsReady);
      } else {
        draw(t0);
        kick();
      }

      cleanupInner = () => {
        if (raf) cancelAnimationFrame(raf);
        if (compileRaf) cancelAnimationFrame(compileRaf);
        cancelPaintQueue();
        if (fontTimer !== null) window.clearTimeout(fontTimer);
        ro.disconnect();
        io.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        canvas.removeEventListener("webglcontextlost", onLost);
        canvas.removeEventListener("webglcontextrestored", onRestored);
        fonts?.removeEventListener?.("loadingdone", repaint);
        closeBitmaps();
        if (gls) disposeGL(gls);
      };
    };

    // Warm up cleanly when idle on Home OR as soon as the user scrolls within 800px.
    // Offscreen rAF stays paused until the carousel actually intersects the viewport.
    if (seconds !== undefined || typeof IntersectionObserver === "undefined") {
      startEngine();
    } else {
      wakeIo = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) startEngine();
        },
        { rootMargin: "800px 0px", threshold: 0 },
      );
      wakeIo.observe(wrap);

      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(startEngine, { timeout: 1200 });
      } else {
        idleTimer = window.setTimeout(startEngine, 450);
      }
    }

    return () => {
      disposed = true;
      cancelIdle();
      wakeIo?.disconnect();
      cleanupInner?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uniqueCards, background, glow, warp, font, N]);

  React.useEffect(() => {
    if (seconds !== undefined) handles.current.draw();
    else handles.current.kick();
  }, [seconds, autoplay, reduced]);

  /* ---------------- interaction ---------------- */
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (seconds !== undefined || e.button > 0) return;
    const L = live.current;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    L.mode = "drag";
    L.dragX = e.clientX;
    L.downX = e.clientX;
    L.dragP = L.P;
    L.v = 0;
    L.moved = false;
    L.lastT = performance.now() / 1000;
    handles.current.kick();
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const L = live.current;
    if (L.mode !== "drag") return;
    const r = wrapRef.current!.getBoundingClientRect();
    const unitCss = Math.min(r.width / 720, r.height / 440);
    const now = performance.now() / 1000;
    const P = L.dragP - (e.clientX - L.dragX) / (unitCss * 300);
    const dt = Math.max(1 / 240, now - L.lastT);
    L.v = 0.6 * L.v + 0.4 * ((P - L.P) / dt);
    L.P = P;
    L.lastT = now;
    if (Math.abs(e.clientX - L.downX) > 5) L.moved = true;
    handles.current.draw();
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const L = live.current;
    if (L.mode !== "drag") return;
    const now = performance.now() / 1000;
    L.nextAuto = props.current.autoplay ? now + gap : Infinity;
    if (!L.moved) {
      L.mode = "rest";
      const r = wrapRef.current!.getBoundingClientRect();
      const u = (e.clientX - r.left - r.width / 2) / Math.min(r.width / 720, r.height / 440);
      if (u > 168) request(lastIndex.current + 1);
      else if (u < -168) request(lastIndex.current - 1);
      else if (props.current.onCardClick) props.current.onCardClick(mod(lastIndex.current, props.current.realCount));
      return;
    }
    if (now - L.lastT > 0.08) L.v = 0;
    const target = Math.round(L.P + L.v * 0.16);
    const from = Math.round(L.dragP - props.current.restDrift);
    L.to = target;
    L.mode = "spring";
    L.lastT = now;
    const next = lastIndex.current + (target - from);
    if (next !== lastIndex.current) {
      lastIndex.current = next;
      const p = props.current;
      if (p.onIndexChange) p.onIndexChange(mod(next, p.realCount));
      if (!p.controlled) setInner(next);
    }
    handles.current.kick();
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    request(lastIndex.current + (e.key === "ArrowRight" ? 1 : -1));
  };

  const front = list[mod(current, N)];
  return (
    <div
      ref={wrapRef}
      className={className}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 420,
        overflow: "hidden",
        background,
        touchAction: "pan-y",
        userSelect: "none",
        cursor: "grab",
        outline: "none",
        ...style,
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      <div aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>
        {front ? `${front.title.replace("\n", " ")}: ${front.value}${front.unit || ""}. ${front.footer || ""}` : ""}
      </div>
    </div>
  );
}

export default WarpCarousel;
