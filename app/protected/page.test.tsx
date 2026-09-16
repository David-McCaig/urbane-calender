import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resolveActiveShop: vi.fn(),
  priorityLists: vi.fn(),
}));

vi.mock("@/lib/actions/membership", () => ({
  resolveActiveShop: mocks.resolveActiveShop,
}));
vi.mock("@/components/calender/Calendar", () => ({
  default: ({ priorityListsEnabled }: { priorityListsEnabled: boolean }) => (
    <div data-testid="calendar" data-priority-lists-enabled={priorityListsEnabled} />
  ),
}));
vi.mock("@/flags", () => ({
  priorityLists: mocks.priorityLists,
}));

import ProtectedPage from "@/app/protected/page";

afterEach(cleanup);

describe("ProtectedPage", () => {
  beforeEach(() => {
    mocks.resolveActiveShop.mockResolvedValue("shop-1");
    mocks.priorityLists.mockResolvedValue(false);
  });

  it("shows feedback when Lightspeed redirects with an error", async () => {
    render(await ProtectedPage({
      searchParams: Promise.resolve({ error: "lightspeed_invalid_state" }),
    }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Lightspeed didn't connect",
    );
  });

  it.each([false, true])(
    "passes the %s Priority Lists state to the calendar",
    async (enabled) => {
      mocks.priorityLists.mockResolvedValue(enabled);

      render(await ProtectedPage({ searchParams: Promise.resolve({}) }));

      expect(screen.getByTestId("calendar")).toHaveAttribute(
        "data-priority-lists-enabled",
        String(enabled),
      );
    },
  );
});
