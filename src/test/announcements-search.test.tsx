import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AnnouncementsBrowser, filterAnnouncements } from "@/routes/announcements";

const rows = [
  { id: 1, title: "Official Lightstick", content: "Merchandise release", category: "General", published_at: "2026-11-28" },
  { id: 2, title: "Tracklist Reveal", content: "Upcoming exclusive release", category: "Notice", published_at: "2026-11-27" },
];

function renderBrowser(overrides: Partial<Parameters<typeof AnnouncementsBrowser>[0]> = {}) {
  return render(
    <AnnouncementsBrowser
      rows={rows}
      isLoading={false}
      isError={false}
      onRetry={() => {}}
      renderItem={(row) => <p>{String(row["title"])}</p>}
      {...overrides}
    />,
  );
}

describe("Announcement search", () => {
  it("matches title, body and category case-insensitively", () => {
    expect(filterAnnouncements(rows, "lightstick")).toHaveLength(1);
    expect(filterAnnouncements(rows, "MERCHANDISE")).toHaveLength(1);
    expect(filterAnnouncements(rows, "notice")).toHaveLength(1);
    expect(filterAnnouncements(rows, "  ")).toHaveLength(2);
  });

  it("shows an informative no-results state and restores the list when the search is cleared", () => {
    renderBrowser();
    const input = screen.getByLabelText("Search announcements") as HTMLInputElement;

    fireEvent.change(input, { target: { value: "zzzz" } });

    expect(screen.getByText("No results found")).toBeTruthy();
    expect(screen.getByText(/No announcement matches “zzzz”/)).toBeTruthy();
    expect(screen.getByText("0 results")).toBeTruthy();
    expect(screen.queryByText("Official Lightstick")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));

    expect(screen.queryByText("No results found")).toBeNull();
    expect(input.value).toBe("");
    expect(screen.getByText("Official Lightstick")).toBeTruthy();
    expect(screen.getByText("Tracklist Reveal")).toBeTruthy();
  });

  it("narrows the list while typing and clears from the input button", () => {
    renderBrowser();
    const input = screen.getByLabelText("Search announcements") as HTMLInputElement;

    fireEvent.change(input, { target: { value: "tracklist" } });
    expect(screen.getByText("Tracklist Reveal")).toBeTruthy();
    expect(screen.queryByText("Official Lightstick")).toBeNull();
    expect(screen.getByText("1 result")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Clear search field" }));
    expect(input.value).toBe("");
    expect(screen.getByText("Official Lightstick")).toBeTruthy();
  });

  it("distinguishes an empty archive from an empty search", () => {
    renderBrowser({ rows: [] });
    expect(screen.getByText("No announcements yet")).toBeTruthy();
    expect(screen.queryByText("No results found")).toBeNull();
  });

  it("offers a retry when loading fails", () => {
    let retried = 0;
    renderBrowser({ isError: true, onRetry: () => (retried += 1) });

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retried).toBe(1);
  });
});
