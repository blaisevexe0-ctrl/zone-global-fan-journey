import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PostComment } from "@/lib/community";

/**
 * The data layer is mocked so the test exercises the thread UI contract:
 * which post/parent each write targets and how counts are displayed.
 */
const mocks = vi.hoisted(() => ({
  fetchComments: vi.fn(),
  addComment: vi.fn(),
  editComment: vi.fn(),
  deleteComment: vi.fn(),
}));

vi.mock("@/lib/community", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/community")>();
  return {
    ...actual,
    fetchComments: mocks.fetchComments,
    addComment: mocks.addComment,
    editComment: mocks.editComment,
    deleteComment: mocks.deleteComment,
  };
});

const { CommentThread, countComments, splitOfficialContent } = await import(
  "@/components/site/CommentThread"
).then(async (thread) => ({
  CommentThread: thread.CommentThread,
  countComments: thread.countComments,
  splitOfficialContent: (await import("@/lib/community")).splitOfficialContent,
}));

function comment(overrides: Partial<PostComment> & { id: string }): PostComment {
  return {
    postId: "p1",
    parentId: null,
    content: "First!",
    createdAt: "2026-11-28T10:00:00.000Z",
    authorName: "Mina",
    authorHandle: "mina",
    authorAvatar: null,
    isMine: false,
    likes: 0,
    likedByMe: false,
    replies: [],
    ...overrides,
  };
}

const tree: PostComment[] = [
  comment({
    id: "c1",
    content: "First!",
    replies: [
      comment({
        id: "c2",
        parentId: "c1",
        content: "Welcome to the feed",
        authorName: "ZONÉ",
        authorHandle: null,
        isMine: true,
      }),
    ],
  }),
  comment({ id: "c3", content: "Second release is my favourite" }),
];

function renderThread(userId: string | null = "u1") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const rootRoute = createRootRoute({ component: () => <Outlet /> });
  const postRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/community/$postId",
    component: () => <CommentThread postId="p1" userId={userId} />,
  });
  const authRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/auth",
    component: () => <p>sign in page</p>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([postRoute, authRoute]),
    history: createMemoryHistory({ initialEntries: ["/community/p1"] }),
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mocks.fetchComments.mockReset();
  mocks.addComment.mockReset();
  mocks.editComment.mockReset();
  mocks.deleteComment.mockReset();
  mocks.fetchComments.mockResolvedValue(tree);
  mocks.addComment.mockResolvedValue(undefined);
  mocks.editComment.mockResolvedValue(undefined);
  mocks.deleteComment.mockResolvedValue(undefined);
});

describe("Feed comment thread", () => {
  it("lists every comment with its replies and a total count", async () => {
    renderThread();

    expect(await screen.findByText("First!")).toBeVisible();
    expect(screen.getByText("Second release is my favourite")).toBeVisible();
    expect(screen.getByText("Welcome to the feed")).toBeVisible();
    // 2 top-level comments + 1 reply
    expect(screen.getByText("(3)")).toBeVisible();
    expect(mocks.fetchComments).toHaveBeenCalledWith("p1", "u1");
  });

  it("posts a new comment against the post and reloads the thread", async () => {
    renderThread();

    fireEvent.change(await screen.findByLabelText("Write a comment"), {
      target: { value: "Great release" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post comment" }));

    await waitFor(() =>
      expect(mocks.addComment).toHaveBeenCalledWith({
        postId: "p1",
        userId: "u1",
        content: "Great release",
      }),
    );
    await waitFor(() => expect(mocks.fetchComments).toHaveBeenCalledTimes(2));
    expect((screen.getByLabelText("Write a comment") as HTMLTextAreaElement).value).toBe("");
  });

  it("replies to the selected comment so the thread stays nested", async () => {
    renderThread();

    fireEvent.click((await screen.findAllByRole("button", { name: "Reply" }))[0]);
    fireEvent.change(screen.getByLabelText("Reply to Mina"), {
      target: { value: "Same here" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post reply" }));

    await waitFor(() =>
      expect(mocks.addComment).toHaveBeenCalledWith({
        postId: "p1",
        userId: "u1",
        content: "Same here",
        parentId: "c1",
      }),
    );
  });

  it("asks signed-out readers to sign in instead of showing a post box", async () => {
    renderThread(null);

    expect(await screen.findByText(/Sign in to post a comment\./)).toBeVisible();
    expect(screen.queryByLabelText("Write a comment")).toBeNull();
    expect(mocks.fetchComments).toHaveBeenCalledWith("p1", null);
  });

  it("counts nested replies at any depth", () => {
    expect(countComments(tree)).toBe(3);
    expect(countComments([])).toBe(0);
  });
});

describe("Official announcement text", () => {
  it("recovers title, description and link from stored post content", () => {
    const parsed = splitOfficialContent(
      "NEON HEARTS — OUT NOW\n\nThe new single is live on every platform.\n\n/music/releases",
    );

    expect(parsed.title).toBe("NEON HEARTS — OUT NOW");
    expect(parsed.body).toBe("The new single is live on every platform.");
    expect(parsed.link).toBe("/music/releases");
  });

  it("handles legacy announcements that stored a title only", () => {
    const parsed = splitOfficialContent("NEON HEARTS — OUT NOW");

    expect(parsed.title).toBe("NEON HEARTS — OUT NOW");
    expect(parsed.body).toBe("");
    expect(parsed.link).toBeNull();
  });

  it("keeps an absolute URL as the link", () => {
    const parsed = splitOfficialContent(
      "ZONÉ LIGHTSICK\n\nBack in stock.\nhttps://shop.zone.example/lightstick",
    );

    expect(parsed.body).toBe("Back in stock.");
    expect(parsed.link).toBe("https://shop.zone.example/lightstick");
  });
});
