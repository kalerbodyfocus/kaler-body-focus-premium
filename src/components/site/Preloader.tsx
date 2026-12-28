import { useEffect, useId, useRef, useState } from "react";

type Phase = "loading" | "complete" | "exiting" | "done";

const MIN_SHOW_MS = 1250;
const MAX_WAIT_MS = 4200;
const HOLD_AT_100_MS = 220;
const EXIT_DURATION_MS = 780;

// In-memory client flag: plays on initial load or browser refresh of `/`, skipped on SPA navigation back to `/`.
let clientPreloadConsumed = false;

export default function Preloader() {
  const [phase, setPhase] = useState<Phase>(() =>
    typeof window !== "undefined" && clientPreloadConsumed ? "done" : "loading"
  );
  const rawId = useId().replace(/:/g, "");
  const clipId = `kbf-loader-clip-${rawId}`;
  const goldGradId = `kbf-loader-gold-${rawId}`;

  const waveFrontRef = useRef<SVGPathElement>(null);
  const waveBackRef = useRef<SVGPathElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (clientPreloadConsumed) {
      setPhase("done");
      return;
    }

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      clientPreloadConsumed = true;
      const t = window.setTimeout(() => setPhase("done"), 180);
      return () => window.clearTimeout(t);
    }

    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const startTime = performance.now();
    let assetsReady = document.readyState === "complete";
    let readyAt = assetsReady ? startTime : Number.POSITIVE_INFINITY;
    let cancelled = false;
    let rafId = 0;
    let holdTimer: number | undefined;
    let exitTimer: number | undefined;

    const markReady = () => {
      if (!assetsReady) {
        assetsReady = true;
        readyAt = performance.now();
      }
    };

    const waitForPageAndHero = async () => {
      const loadPromise =
        document.readyState === "complete"
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              window.addEventListener("load", () => resolve(), { once: true });
            });

      const fontsPromise =
        "fonts" in document && document.fonts?.ready
          ? Promise.race([
              document.fonts.ready.then(() => undefined),
              new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
            ])
          : Promise.resolve();

      const heroImgPromise = new Promise<void>((resolve) => {
        const heroImg = document.querySelector("section img") as HTMLImageElement | null;
        if (!heroImg || heroImg.complete) {
          resolve();
          return;
        }
        const done = () => resolve();
        heroImg.addEventListener("load", done, { once: true });
        heroImg.addEventListener("error", done, { once: true });
        window.setTimeout(done, 2400);
      });

      await Promise.all([loadPromise, fontsPromise, heroImgPromise]);
      markReady();
    };

    void waitForPageAndHero();
    const hardCapTimer = window.setTimeout(markReady, MAX_WAIT_MS);

    let progress = 0;
    let lastShownPct = -1;

    const buildWavePath = (yBase: number, phaseOffset: number, amplitude: number) => {
      const width = 800;
      const bottom = 240;
      const segments = 16;
      const step = width / segments;
      let d = `M 0 ${bottom} L 0 ${yBase.toFixed(2)}`;
      for (let i = 1; i <= segments; i++) {
        const x = i * step;
        const angle = (x / width) * Math.PI * 3.2 + phaseOffset;
        const y = yBase + Math.sin(angle) * amplitude;
        d += ` L ${x.toFixed(1)} ${y.toFixed(2)}`;
      }
      d += ` L ${width} ${bottom} Z`;
      return d;
    };

    const tick = (now: number) => {
      if (cancelled) return;

      const elapsed = now - startTime;
      const minElapsedMet = elapsed >= MIN_SHOW_MS && assetsReady && now - readyAt >= 120;

      // Smoothly advance up to 88% while background resources finish loading, then sweep to 100%
      let target: number;
      if (minElapsedMet) {
        target = 100;
      } else {
        const timeRatio = Math.min(elapsed / 1600, 1);
        target = 88 * (1 - Math.pow(1 - timeRatio, 2.2));
      }

      const speed = target === 100 ? 0.14 : 0.08;
      progress += (target - progress) * speed;
      if (target === 100 && progress > 99.3) {
        progress = 100;
      }

      const pct = Math.min(100, Math.max(0, Math.round(progress)));
      if (counterRef.current && pct !== lastShownPct) {
        lastShownPct = pct;
        counterRef.current.textContent = `loading... ${pct} %`;
      }

      // Map 0 -> 100% cleanly across the typography vertical bounds (y: 196 down -> 12 up)
      const normalized = progress / 100;
      const yBase = 196 - normalized * 184;
      const damp = normalized > 0.9 ? (1 - normalized) * 10 : 1;
      const ampFront = Math.max(0.5, 9.5 * damp);
      const ampBack = Math.max(0.5, 7 * damp);
      const phaseFront = now * 0.0052;
      const phaseBack = -now * 0.0038 + 1.4;

      if (waveFrontRef.current) {
        waveFrontRef.current.setAttribute("d", buildWavePath(yBase, phaseFront, ampFront));
      }
      if (waveBackRef.current) {
        waveBackRef.current.setAttribute("d", buildWavePath(yBase - 3, phaseBack, ampBack));
      }

      if (progress >= 100) {
        clientPreloadConsumed = true;
        setPhase("complete");
        holdTimer = window.setTimeout(() => {
          if (cancelled) return;
          document.documentElement.style.overflow = prevHtmlOverflow;
          setPhase("exiting");
          exitTimer = window.setTimeout(() => {
            if (!cancelled) setPhase("done");
          }, EXIT_DURATION_MS);
        }, HOLD_AT_100_MS);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(hardCapTimer);
      if (holdTimer) window.clearTimeout(holdTimer);
      if (exitTimer) window.clearTimeout(exitTimer);
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  if (phase === "done") return null;

  const isExiting = phase === "exiting";
  const isCompleteOrExiting = phase === "complete" || isExiting;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[120] flex items-center justify-center select-none overflow-hidden transition-opacity ${
        isExiting ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"
      }`}
      style={{
        background:
          "radial-gradient(circle at 50% 48%, rgba(212, 175, 55, 0.06) 0%, rgba(5, 5, 5, 1) 58%)",
        backgroundColor: "#050505",
        transitionDuration: `${EXIT_DURATION_MS}ms`,
        transitionTimingFunction: "cubic-bezier(0.76, 0, 0.24, 1)",
      }}
    >
      <div
        className="relative w-[min(88vw,720px)] flex flex-col items-center"
        style={{
          transform: isExiting ? "scale(5.4)" : "scale(1)",
          opacity: isExiting ? 0 : 1,
          transitionProperty: "transform, opacity",
          transitionDuration: `${EXIT_DURATION_MS}ms`,
          transitionTimingFunction: "cubic-bezier(0.76, 0, 0.24, 1)",
          willChange: "transform, opacity",
        }}
      >
        <svg
          viewBox="0 0 800 220"
          className="w-full h-auto overflow-visible"
          role="presentation"
        >
          <defs>
            <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f3d879" />
              <stop offset="50%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#f0cf6b" />
            </linearGradient>

            {/* Clipped strictly to the animated wave height rising from bottom to top */}
            <clipPath id={clipId}>
              <path ref={waveBackRef} d="M 0 240 L 0 196 L 800 196 L 800 240 Z" />
              <path ref={waveFrontRef} d="M 0 240 L 0 196 L 800 196 L 800 240 Z" />
            </clipPath>
          </defs>

          {/* Dimmed silhouette base text */}
          <g fill="rgba(255, 255, 255, 0.14)">
            <text
              x="400"
              y="138"
              textAnchor="middle"
              fontFamily="'Space Grotesk', 'Inter', system-ui, sans-serif"
              fontWeight="700"
              fontSize="148"
              letterSpacing="-0.03em"
            >
              KALER
            </text>
            <text
              x="404"
              y="184"
              textAnchor="middle"
              fontFamily="'Space Grotesk', 'Inter', system-ui, sans-serif"
              fontWeight="700"
              fontSize="26"
              letterSpacing="0.54em"
            >
              BODY FOCUS
            </text>
          </g>

          {/* Illuminated liquid-filled foreground layer */}
          <g
            clipPath={`url(#${clipId})`}
            style={{
              filter:
                "drop-shadow(0 0 18px rgba(212, 175, 55, 0.28)) drop-shadow(0 0 6px rgba(255, 255, 255, 0.22))",
            }}
          >
            <text
              x="400"
              y="138"
              textAnchor="middle"
              fill="#fffdf7"
              fontFamily="'Space Grotesk', 'Inter', system-ui, sans-serif"
              fontWeight="700"
              fontSize="148"
              letterSpacing="-0.03em"
            >
              KALER
            </text>
            <text
              x="404"
              y="184"
              textAnchor="middle"
              fill={`url(#${goldGradId})`}
              fontFamily="'Space Grotesk', 'Inter', system-ui, sans-serif"
              fontWeight="700"
              fontSize="26"
              letterSpacing="0.54em"
            >
              BODY FOCUS
            </text>
          </g>
        </svg>

        <div className="w-full flex justify-end pr-3 sm:pr-12 md:pr-16 -mt-1">
          <span
            ref={counterRef}
            className={`font-sans text-[11px] sm:text-xs tracking-[0.06em] text-white/55 tabular-nums transition-opacity duration-200 ${
              isCompleteOrExiting ? "opacity-0" : "opacity-100"
            }`}
          >
            loading... 0 %
          </span>
        </div>
      </div>
    </div>
  );
}
