import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SocialLinks } from "@/components/site/SocialLinks";
import { mergeSocialLinks, normalizeSocialUrl, SOCIAL_LINKS_KEY } from "@/lib/social-links";

describe("Official social links", () => {
  it("reads the store the admin panel writes to", () => {
    expect(SOCIAL_LINKS_KEY).toBe("admin.content.socials");
  });

  it("turns admin rows into clean, clickable links", () => {
    const links = mergeSocialLinks([
      { platform: "Instagram", url: "https://instagram.com/zone", handle: "ZONÉ", status: "Active" },
      { platform: "YouTube ", url: "www.youtube.com/@ZONE", handle: " ZONÉ ", status: "Active" },
    ]);

    expect(links.map((link) => link.platform)).toEqual(["Instagram", "YouTube"]);
    expect(links.map((link) => link.url)).toEqual([
      "https://instagram.com/zone",
      "https://www.youtube.com/@ZONE",
    ]);
    expect(links.map((link) => link.handle)).toEqual(["ZONÉ", "ZONÉ"]);
  });

  it("skips hidden rows and unusable urls", () => {
    const links = mergeSocialLinks([
      { platform: "Instagram", url: "https://instagram.com/zone", status: "Active" },
      { platform: "Secret", url: "https://secret.example.com", status: "Hidden" },
      { platform: "Broken", url: "   ", status: "Active" },
      { platform: "Unsafe", url: "javascript:alert(1)", status: "Active" },
    ]);

    expect(links.map((link) => link.platform)).toEqual(["Instagram"]);
  });

  it("keeps links that only exist in the legacy home.socials map", () => {
    const links = mergeSocialLinks([], {
      instagram: "https://instagram.com/zone",
      x: "",
      facebook: "facebook.com/zone",
    });

    expect(links.map((link) => link.platform)).toEqual(["instagram", "facebook"]);
    expect(links.map((link) => link.url)).toEqual([
      "https://instagram.com/zone",
      "https://facebook.com/zone",
    ]);
  });

  it("does not duplicate a link stored in both places", () => {
    const links = mergeSocialLinks(
      [{ platform: "Instagram", url: "https://instagram.com/zone", status: "Active" }],
      { instagram: "https://instagram.com/zone/" },
    );

    expect(links.length).toBe(1);
    expect(links.map((link) => link.platform)).toEqual(["Instagram"]);
  });

  it("derives a platform name when the admin left it blank", () => {
    const links = mergeSocialLinks([{ url: "https://www.tiktok.com/@zone", status: "Active" }]);
    expect(links.map((link) => link.platform)).toEqual(["Tiktok"]);
  });

  it("strips invisible characters pasted into profile urls", () => {
    expect(normalizeSocialUrl("https://www.tiktok.com/@zone\u2060")).toBe("https://www.tiktok.com/@zone");
  });

  it("renders every link as a card that opens in a new tab", () => {
    render(
      <SocialLinks
        links={[
          { platform: "Instagram", url: "https://instagram.com/zone", handle: "CM Management team" },
          { platform: "YouTube", url: "https://www.youtube.com/@BTS", handle: "" },
        ]}
      />,
    );

    const instagram = screen.getByRole("link", { name: /instagram/i });
    expect(instagram).toHaveAttribute("href", "https://instagram.com/zone");
    expect(instagram).toHaveAttribute("target", "_blank");
    expect(instagram).toHaveAttribute("rel", "noopener noreferrer");

    expect(screen.getByRole("link", { name: /youtube/i })).toHaveAttribute(
      "href",
      "https://www.youtube.com/@BTS",
    );
    expect(screen.getByLabelText("Official social links")).toBeTruthy();
    expect(screen.getAllByRole("link").length).toBe(2);
  });

  it("keeps the existing placeholder when no links are published", () => {
    render(<SocialLinks links={[]} />);
    expect(screen.getByText(/will appear here once added by the admin/i)).toBeTruthy();
    expect(screen.queryByLabelText("Official social links")).toBeNull();
  });
});
