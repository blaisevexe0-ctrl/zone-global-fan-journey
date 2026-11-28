import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HeroBannerImage } from "@/components/site/HeroBanner";
import {
  HERO_ADMIN_KEY,
  HERO_HOME_KEY,
  mergeHeroBanner,
  normalizeBannerUrl,
} from "@/lib/hero-banner";

describe("Homepage hero banner", () => {
  it("reads the document the admin editor writes to", () => {
    expect(HERO_ADMIN_KEY).toBe("admin.content.hero");
    expect(HERO_HOME_KEY).toBe("home");
  });

  it("publishes the banner an admin just uploaded", () => {
    const hero = mergeHeroBanner({
      image: "https://example.supabase.co/storage/v1/object/sign/media/banner.jpg?token=abc",
      title: "ZONÉ BOY",
      subtitle: "WORLD TOUR 2026",
      ctaLabel: "Explore the tour",
    });

    expect(hero.image).toBe(
      "https://example.supabase.co/storage/v1/object/sign/media/banner.jpg?token=abc",
    );
    expect(hero.title).toBe("ZONÉ BOY");
    expect(hero.subtitle).toBe("WORLD TOUR 2026");
    expect(hero.ctaLabel).toBe("Explore the tour");
    expect(hero.fallbackImage).toBe("");
  });

  it("keeps the previous banner as the fallback for a new upload", () => {
    const hero = mergeHeroBanner(
      { image: "https://cdn.example.com/new-banner.jpg" },
      { heroImage: "https://cdn.example.com/old-banner.jpg" },
    );

    expect(hero.image).toBe("https://cdn.example.com/new-banner.jpg");
    expect(hero.fallbackImage).toBe("https://cdn.example.com/old-banner.jpg");
  });

  it("still shows a legacy banner that only exists in the home document", () => {
    const hero = mergeHeroBanner({ image: "" }, { heroImage: "https://cdn.example.com/legacy.jpg" });

    expect(hero.image).toBe("https://cdn.example.com/legacy.jpg");
    expect(hero.fallbackImage).toBe("");
  });

  it("falls back to legacy copy when the admin left a field blank", () => {
    const hero = mergeHeroBanner(
      { image: "", title: "  ", subtitle: "" },
      { heroTitle: "ZONÉ BOY", heroSubtitle: "WORLD TOUR 2026", heroCta: "Get tickets" },
    );

    expect(hero.title).toBe("ZONÉ BOY");
    expect(hero.subtitle).toBe("WORLD TOUR 2026");
    expect(hero.ctaLabel).toBe("Get tickets");
  });

  it("rejects a broken or unsafe reference instead of replacing a working banner", () => {
    const hero = mergeHeroBanner(
      { image: "javascript:alert(1)" },
      { heroImage: "https://cdn.example.com/old-banner.jpg" },
    );

    expect(hero.image).toBe("https://cdn.example.com/old-banner.jpg");
    expect(normalizeBannerUrl("data:image/png;base64,AAAA")).toBe("");
    expect(normalizeBannerUrl("   ")).toBe("");
  });

  it("accepts storage urls, bare hosts and site-relative paths", () => {
    expect(normalizeBannerUrl("cdn.example.com/banner.jpg")).toBe(
      "https://cdn.example.com/banner.jpg",
    );
    expect(normalizeBannerUrl("/images/hero.jpg")).toBe("/images/hero.jpg");
    expect(normalizeBannerUrl("https://cdn.example.com/banner.jpg\u2060")).toBe(
      "https://cdn.example.com/banner.jpg",
    );
  });

  it("renders the uploaded banner with the original hero styling", () => {
    render(<HeroBannerImage src="https://cdn.example.com/new.jpg" />);

    const image = screen.getByRole("img", { hidden: true }) as HTMLImageElement;
    expect(image.getAttribute("src")).toBe("https://cdn.example.com/new.jpg");
    expect(image.className).toContain("object-cover");
    expect(image.className).toContain("h-full");
    expect(image.className).toContain("w-full");
    expect(screen.queryByTestId("hero-backdrop")).toBeNull();
  });

  it("shows the previous banner when the newest upload cannot load", () => {
    render(
      <HeroBannerImage
        src="https://cdn.example.com/broken.jpg"
        fallbackSrc="https://cdn.example.com/old.jpg"
      />,
    );

    fireEvent.error(screen.getByRole("img", { hidden: true }));
    const image = screen.getByRole("img", { hidden: true }) as HTMLImageElement;
    expect(image.getAttribute("src")).toBe("https://cdn.example.com/old.jpg");
  });

  it("keeps the gradient backdrop when no banner is published", () => {
    render(<HeroBannerImage />);
    expect(screen.getByTestId("hero-backdrop")).toBeTruthy();
    expect(screen.queryByRole("img", { hidden: true })).toBeNull();
  });

  it("falls back to the backdrop when every banner reference fails", () => {
    render(
      <HeroBannerImage
        src="https://cdn.example.com/broken.jpg"
        fallbackSrc="https://cdn.example.com/also-broken.jpg"
      />,
    );

    fireEvent.error(screen.getByRole("img", { hidden: true }));
    fireEvent.error(screen.getByRole("img", { hidden: true }));

    expect(screen.getByTestId("hero-backdrop")).toBeTruthy();
    expect(screen.queryByRole("img", { hidden: true })).toBeNull();
  });
});
