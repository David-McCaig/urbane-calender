import { describe, expect, it } from "vitest";
import { isVisibleDropTarget } from "@/lib/calendar/collision-detection";

const grid = { left: 0, right: 700, top: 100, bottom: 900 };

describe("isVisibleDropTarget", () => {
  it("accepts a schedule slot inside the visible mechanic grid", () => {
    expect(isVisibleDropTarget("slot-0-32", { x: 350, y: 400 }, grid)).toBe(true);
  });

  it("rejects a clipped schedule slot beneath the Work Orders panel", () => {
    expect(isVisibleDropTarget("slot-4-32", { x: 850, y: 400 }, grid)).toBe(false);
  });

  it("rejects pointer-only slot filtering without pointer coordinates", () => {
    expect(isVisibleDropTarget("slot-0-32", null, grid)).toBe(false);
  });
});
