import { useEffect, useState } from "react";

/** Default gradient backdrop used when no banner is published. */
export function HeroBackdrop() {
  return (
    <div className="absolute inset-0 -z-10 bg-hero-glow" aria-hidden data-testid="hero-backdrop">
      <div className="absolute inset-0 grain" />
      <div className="absolute left-1/2 top-1/3 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/20" />
      <div className="absolute left-1/2 top-1/3 h-[42vmin] w-[42vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-chrome opacity-10 blur-3xl" />
    </div>
  );
}

/**
 * Renders the published banner and keeps the previous one on screen if the new
 * image cannot load. The layout classes match the original hero exactly, so the
 * desktop and mobile presentation is unchanged.
 */
export function HeroBannerImage({ src, fallbackSrc }: { src?: string; fallbackSrc?: string }) {
  const [stage, setStage] = useState<"primary" | "fallback" | "none">(
    src ? "primary" : fallbackSrc ? "fallback" : "none",
  );

  useEffect(() => {
    setStage(src ? "primary" : fallbackSrc ? "fallback" : "none");
  }, [src, fallbackSrc]);

  const current = stage === "primary" ? src : stage === "fallback" ? fallbackSrc : "";

  if (!current) return <HeroBackdrop />;

  return (
    <img
      src={current}
      alt=""
      data-testid="hero-banner-image"
      fetchPriority="high"
      className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60"
      onError={() => {
        // A failed upload or expired reference must not blank the hero: drop to
        // the previous banner, then to the gradient backdrop.
        setStage((previous) =>
          previous === "primary" && fallbackSrc && fallbackSrc !== src ? "fallback" : "none",
        );
      }}
    />
  );
}
