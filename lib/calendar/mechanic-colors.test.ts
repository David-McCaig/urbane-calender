import { describe, expect, it } from "vitest";
import { getMechanicColor } from "@/lib/calendar/mechanic-colors";

describe("getMechanicColor", () => {
  it("returns a stable homepage palette color for a mechanic", () => {
    expect(getMechanicColor("mechanic-1")).toEqual(
      getMechanicColor("mechanic-1"),
    );
    expect([
      "#92d7d9",
      "#d8c8f2",
      "#f8ddca",
      "#efd9e7",
    ]).toContain(getMechanicColor("mechanic-1").background);
  });
});
