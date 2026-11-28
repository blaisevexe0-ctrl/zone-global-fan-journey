import { describe, expect, it } from "vitest";

import {
  ORDER_STATUS,
  PAYMENT_STATUS,
  orderAddressLines,
  orderAmounts,
  orderCustomerContact,
  orderCustomerName,
  orderProductName,
  orderStatusDirty,
  shippingOf,
} from "@/components/admin/sections/orders";

const order = {
  id: 41,
  order_ref: "ZONE-1041",
  status: "Processing",
  payment_status: "Paid",
  tracking_number: null,
  quantity: 2,
  total_amount: 2500,
  product_id: 7,
  shipping: {
    name: "Mika Santos",
    email: "mika@example.com",
    phone: "+639170000000",
    address: "12 Mabini Street",
    city: "Manila",
    country: "Philippines",
    adminNote: "Handle with care",
    landmark: "Beside the church",
  },
};

describe("order shipping payload", () => {
  it("treats missing, null and array payloads as an empty record", () => {
    expect(shippingOf({})).toEqual({});
    expect(shippingOf({ shipping: null })).toEqual({});
    expect(shippingOf({ shipping: ["nope"] })).toEqual({});
  });

  it("falls back through recipient names and labels anonymous orders", () => {
    expect(orderCustomerName(order)).toBe("Mika Santos");
    expect(orderCustomerName({ shipping: { fullName: "Full Name" } })).toBe("Full Name");
    expect(orderCustomerName({ shipping: { name: "   " } })).toBe("Guest customer");
    expect(orderCustomerName({})).toBe("Guest customer");
  });

  it("prefers email and falls back to phone for contact", () => {
    expect(orderCustomerContact(order)).toBe("mika@example.com");
    expect(orderCustomerContact({ shipping: { phone: "+639170000000" } })).toBe("+639170000000");
    expect(orderCustomerContact({})).toBe("");
  });

  it("lists the delivery address in field order, keeping extra keys and hiding the admin note", () => {
    const lines = orderAddressLines(order);
    const labels = lines.map((line) => line.label);

    expect(labels.slice(0, 5)).toEqual(["Recipient", "Email", "Phone", "Address", "City"]);
    expect(labels).toContain("landmark");
    expect(labels).not.toContain("adminNote");
    expect(lines.find((line) => line.label === "Recipient")?.value).toBe("Mika Santos");
    expect(lines.some((line) => line.value === "Handle with care")).toBe(false);
  });

  it("returns no address lines when nothing was captured", () => {
    expect(orderAddressLines({ shipping: {} })).toEqual([]);
    expect(orderAddressLines({ shipping: { adminNote: "internal only" } })).toEqual([]);
  });
});

describe("order amounts", () => {
  it("derives the unit price from the line total when none is stored", () => {
    expect(orderAmounts(order)).toEqual({ quantity: 2, total: 2500, unit: 1250 });
  });

  it("respects a stored unit price and defaults missing numbers safely", () => {
    expect(orderAmounts({ ...order, unit_price: 1200 }).unit).toBe(1200);
    expect(orderAmounts({})).toEqual({ quantity: 1, total: 0, unit: 0 });
    expect(orderAmounts({ quantity: 0, total_amount: 500 })).toEqual({ quantity: 1, total: 500, unit: 500 });
  });
});

describe("fulfilment draft", () => {
  const saved = { status: "Processing", paymentStatus: "Paid", tracking: "" };

  it("stays clean while the draft matches the saved order", () => {
    expect(orderStatusDirty(order, saved)).toBe(false);
  });

  it("detects a changed status, payment state or tracking number", () => {
    expect(orderStatusDirty(order, { ...saved, status: "Shipped" })).toBe(true);
    expect(orderStatusDirty(order, { ...saved, paymentStatus: "Refunded" })).toBe(true);
    expect(orderStatusDirty(order, { ...saved, tracking: "TRK-99" })).toBe(true);
  });

  it("treats a null tracking number as empty so typing a value registers", () => {
    expect(orderStatusDirty({ ...order, tracking_number: null }, { ...saved, tracking: "TRK-1" })).toBe(true);
  });
});

describe("order line products", () => {
  const products = [
    { id: 7, name: "ZONÉ BOY Lightstick" },
    { id: "8", name: "Tour Tee" },
  ];

  it("resolves catalogue names, matching numeric and string ids", () => {
    expect(orderProductName(products, 7)).toBe("ZONÉ BOY Lightstick");
    expect(orderProductName(products, "8")).toBe("Tour Tee");
  });

  it("labels delisted products instead of showing a bare id", () => {
    expect(orderProductName(products, 999)).toBe("Product removed from catalogue");
  });
});

describe("status options", () => {
  it("includes the states checkout and fulfilment actually write", () => {
    expect(ORDER_STATUS).toContain("Awaiting Payment");
    expect(ORDER_STATUS).toContain("Shipped");
    expect(ORDER_STATUS).toContain("Delivered");
    expect(PAYMENT_STATUS).toContain("Paid");
    expect(PAYMENT_STATUS).toContain("Refunded");
  });
});
