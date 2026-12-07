import { useEffect, useState } from "react";

export const INTRO_SESSION_KEY = "compilebro_intro_seen_v1";

function shouldShowIntroInitially(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== "1";
  } catch {
    return false;
  }
}

function markIntroSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

export function LaunchIntro() {
  const [visible, setVisible] = useState<boolean>(shouldShowIntroInitially);
  const [exiting, setExiting] = useState<boolean>(false);

  useEffect(() => {
    if (!visible) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const holdMs = prefersReducedMotion ? 450 : 1450;
    const fadeMs = prefersReducedMotion ? 150 : 320;

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, holdMs);

    const unmountTimer = window.setTimeout(() => {
      markIntroSeen();
      setVisible(false);
    }, holdMs + fadeMs);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        markIntroSeen();
        setVisible(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [visible]);

  function handleDismiss() {
    markIntroSeen();
    setExiting(true);
    window.setTimeout(() => setVisible(false), 180);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="CompileBRO Launch Intro"
      data-testid="launch-intro"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090b10] px-6 transition-opacity duration-300 ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle cyan / blue / violet ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-56 w-80 rounded-full bg-gradient-to-tr from-[#06b6d4]/20 via-[#3b82f6]/20 to-[#8b5cf6]/20 blur-3xl sm:h-64 sm:w-96"
      />

      <div className="relative flex flex-col items-center text-center">
        <div className="cb-intro-logo">
          <img
            src="/gemini-svg.svg"
            alt="CompileBRO"
            className="h-14 w-auto select-none sm:h-16"
          />
        </div>

        <p className="cb-intro-tagline mt-3 text-xs font-medium tracking-[0.2em] text-[#9ca3af] uppercase sm:text-sm">
          Your Coding Workspace
        </p>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Skip intro"
          className="cb-focus-ring mt-8 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-[11px] font-medium text-[#9ca3af] transition-colors hover:border-white/20 hover:text-white"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
