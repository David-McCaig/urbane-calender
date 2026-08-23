import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resolveActiveShop: vi.fn(),
}));

vi.mock("@/lib/actions/membership", () => ({
  resolveActiveShop: mocks.resolveActiveShop,
}));
vi.mock("@/components/calender/Calendar", () => ({
  default: vi.fn(() => null),
}));

import ProtectedPage from "@/app/protected/page";

describe("ProtectedPage", () => {
  beforeEach(() => {
    mocks.resolveActiveShop.mockResolvedValue("shop-1");
  });

  it("shows feedback when Lightspeed redirects with an error", async () => {
    render(await ProtectedPage({
      searchParams: Promise.resolve({ error: "lightspeed_invalid_state" }),
    }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Lightspeed didn't connect",
    );
  });
});
