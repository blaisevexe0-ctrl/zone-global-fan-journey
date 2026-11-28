import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { ProductCard } from "@/components/site/cards";
import { useCart } from "@/lib/cart";
import type { Row } from "@/lib/queries";

const product: Row = {
  id: "p-1",
  name: "ZONÉ BOY OFFICIAL LIGHTSTICK",
  price: 24.99,
  currency: "USD",
  stock: 10,
  category: "Merchandise",
  image_url: null,
};

/** Mirrors the header badge: same cart store, so it proves the count updates. */
function CartCount() {
  const { count } = useCart();
  return <span data-testid="cart-count">{count}</span>;
}

function renderCard(p: Row = product) {
  const rootRoute = createRootRoute({ component: () => <Outlet /> });
  const shopRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/shop",
    component: () => (
      <div>
        <CartCount />
        <ProductCard p={p} />
      </div>
    ),
  });
  const detailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/shop/$id",
    component: () => <p>product detail</p>,
  });
  const cartRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/cart",
    component: () => <p>cart and checkout</p>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([shopRoute, detailRoute, cartRoute]),
    history: createMemoryHistory({ initialEntries: ["/shop"] }),
  });
  render(<RouterProvider router={router} />);
  return router;
}

function storedCart() {
  return JSON.parse(localStorage.getItem("zone-cart-v1") ?? "[]") as {
    productId: string;
    quantity: number;
    price: number;
  }[];
}

beforeEach(() => {
  localStorage.clear();
});

describe("Shop product card actions", () => {
  it("shows an Add to cart and a Buy now button on the card", async () => {
    renderCard();

    expect(await screen.findByRole("button", { name: /add .* to cart/i })).toBeVisible();
    expect(screen.getByRole("button", { name: /buy .* now/i })).toBeVisible();
  });

  it("Add to cart puts the product in the cart and increases the cart count", async () => {
    renderCard();

    const before = Number((await screen.findByTestId("cart-count")).textContent);
    fireEvent.click(await screen.findByRole("button", { name: /add .* to cart/i }));

    await waitFor(() => expect(Number(screen.getByTestId("cart-count").textContent)).toBe(before + 1));
    expect(storedCart()).toHaveLength(1);
    expect(storedCart()[0]).toMatchObject({ productId: "p-1", quantity: 1, price: 24.99 });
  });

  it("Buy now opens the checkout flow with the selected product in the cart", async () => {
    const router = renderCard();

    fireEvent.click(await screen.findByRole("button", { name: /buy .* now/i }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/cart"));
    expect(await screen.findByText("cart and checkout")).toBeVisible();
    expect(storedCart().some((item) => item.productId === "p-1")).toBe(true);
  });

  it("disables both actions when the product is sold out", async () => {
    renderCard({ ...product, stock: 0 });

    expect(await screen.findByRole("button", { name: /add .* to cart/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /buy .* now/i })).toBeDisabled();
  });
});
