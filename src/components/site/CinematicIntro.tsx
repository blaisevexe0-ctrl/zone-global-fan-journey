import { useCallback, useEffect, useRef, useState } from "react";
import { markIntroSeen, resetIntroSession, shouldPlayIntro } from "@/lib/intro-session";
import "../../styles/cinematic-intro.css";

type Particle = { id: number; left: number; top: number; size: number; delay: number; duration: number; drift: number };

/**
 * Full-screen cinematic ZONÉ BOY opening. Pure CSS/JS (no images, no video), so it costs
 * almost nothing to load and never blocks the homepage underneath it.
 */
export function CinematicIntro({ onDone, holdMs = 4200 }: { onDone: () => void; holdMs?: number }) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [exiting, setExiting] = useState(false);
  const finished = useRef(false);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setExiting(true);
    window.setTimeout(onDone, 620);
  }, [onDone]);

  // Generated after mount so server and client markup never disagree.
  useEffect(() => {
    setParticles(
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: 30 + Math.random() * 70,
        size: 1 + Math.random() * 2.4,
        delay: Math.random() * 2.4,
        duration: 5 + Math.random() * 5,
        drift: (Math.random() - 0.5) * 46,
      })),
    );
  }, []);

  useEffect(() => {
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(finish, reduced ? 900 : holdMs);
    return () => window.clearTimeout(timer);
  }, [finish, holdMs]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish]);

  return (
    <div className={`intro-root${exiting ? " is-exiting" : ""}`} data-testid="cinematic-intro" role="dialog" aria-modal="true" aria-label="ZONÉ BOY intro">
      <div className="intro-backdrop" aria-hidden />
      <div className="intro-streaks" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <div className="intro-dust" aria-hidden>
        {particles.map((p) => (
          <i
            key={p.id}
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              ["--drift" as string]: `${p.drift}px`,
            }}
          />
        ))}
      </div>
      <div className="intro-stage">
        <span className="intro-z" aria-hidden>
          Z
        </span>
        {/* Decorative overlay wordmark: deliberately not a heading, so every
            page keeps exactly one real level-one heading for its own content. */}
        <div className="intro-wordmark" aria-hidden="true">
          ZONÉ BOY
        </div>
        <div className="intro-rule" aria-hidden />
        <p className="intro-credit">CM ENTERTAINMENT</p>
      </div>
      <button type="button" className="intro-skip" onClick={finish} data-testid="intro-skip">
        Skip Intro
      </button>
    </div>
  );
}

/**
 * Plays the intro once per browser session and offers a Replay control afterwards.
 */
export function IntroGate() {
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(shouldPlayIntro());
    setReady(true);
  }, []);

  const complete = useCallback(() => {
    markIntroSeen();
    setActive(false);
  }, []);

  const replay = useCallback(() => {
    resetIntroSession();
    setActive(true);
  }, []);

  if (!ready) return null;

  return (
    <>
      {active && <CinematicIntro onDone={complete} />}
      {!active && (
        <div className="intro-replay">
          <button type="button" onClick={replay} data-testid="intro-replay">
            Replay Intro
          </button>
        </div>
      )}
    </>
  );
}
