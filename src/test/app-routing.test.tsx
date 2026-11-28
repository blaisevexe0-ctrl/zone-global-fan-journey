import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each([
    ["/community/post/00000000-0000-0000-0000-000000000001", "/community_/post/$id"],
    ["/gallery", "/gallery"],
    ["/comebacks", "/comebacks"],
    ["/notifications", "/_authenticated/notifications"],
  ])("matches %s to its dedicated page", (path, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes(path);
    expect(matches.at(-1)?.routeId).toBe(routeId);
    if (routeId === "/community_/post/$id") {
      expect(matches.at(-1)?.params).toMatchObject({ id: "00000000-0000-0000-0000-000000000001" });
      expect(matches.some(match => match.routeId === "/community")).toBe(false);
    }
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
