import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SimulatedLikes } from "@/components/site/SimulatedLikes";
import {
  SIMULATED_LIKE_MAX,
  SIMULATED_LIKE_MIN,
  simulatedLikeBaseline,
  simulatedLikesForEntry,
} from "@/lib/simulated-likes";

describe("Simulated announcement likes", () => {
  it("gives every new official announcement 100–300 likes", () => {
    const values = Array.from({ length: 200 }, (_, index) => simulatedLikeBaseline(`releases:${index}`));

    for (const value of values) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(SIMULATED_LIKE_MIN);
      expect(value).toBeLessThanOrEqual(SIMULATED_LIKE_MAX);
    }
    expect(new Set(values).size).toBeGreaterThan(1);
  });

  it("keeps the baseline stable for the same published item", () => {
    expect(simulatedLikeBaseline("products:abc")).toBe(simulatedLikeBaseline("products:abc"));
  });

  it("leaves existing posts that stored no baseline untouched", () => {
    expect(simulatedLikesForEntry(undefined)).toBe(0);
    expect(simulatedLikesForEntry(null)).toBe(0);
    expect(simulatedLikesForEntry({})).toBe(0);
    expect(simulatedLikesForEntry({ simulatedLikes: null })).toBe(0);
    expect(simulatedLikesForEntry({ simulatedLikes: 0 })).toBe(0);
    expect(simulatedLikesForEntry({ simulatedLikes: Number.NaN })).toBe(0);
  });

  it("keeps a stored baseline inside the 100–300 range", () => {
    expect(simulatedLikesForEntry({ simulatedLikes: 142 })).toBe(142);
    expect(simulatedLikesForEntry({ simulatedLikes: 9999 })).toBe(SIMULATED_LIKE_MAX);
    expect(simulatedLikesForEntry({ simulatedLikes: 4 })).toBe(SIMULATED_LIKE_MIN);
  });

  it("renders the simulated count with an explicit label", () => {
    render(<SimulatedLikes count={142} />);

    expect(screen.getByText("142 simulated likes")).toBeVisible();
    expect(screen.getByLabelText("142 simulated likes — not real fan likes")).toBeVisible();
  });

  it("renders nothing for a post without a simulated baseline", () => {
    const { container } = render(<SimulatedLikes count={0} />);

    expect(container.textContent).toBe("");
    expect(screen.queryByText(/simulated likes/i)).toBeNull();
  });
});
