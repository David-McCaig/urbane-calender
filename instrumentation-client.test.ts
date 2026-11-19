import { describe, expect, it, vi } from "vitest";
import * as Sentry from "@sentry/nextjs";
import "@/instrumentation-client";

vi.mock("@sentry/nextjs", () => ({
  init: vi.fn(),
  replayIntegration: vi.fn(),
  captureRouterTransitionStart: vi.fn(),
}));

const beforeSend = vi.mocked(Sentry.init).mock.calls[0][0]!.beforeSend!;
const bridgeError = "Cannot send a message through a Bridge that has been shut down.";

describe("Sentry browser error filtering", () => {
  it("drops the React DevTools bridge shutdown error", () => {
    const event: Parameters<typeof beforeSend>[0] = {
      type: undefined,
      exception: { values: [{
        value: bridgeError,
        stacktrace: { frames: [{ filename: "app:///build/react_devtools_backend_compact.js" }] },
      }] },
    };

    expect(beforeSend(event, {})).toBeNull();
  });

  it.each([
    [bridgeError, "https://urbane-calender.vercel.app/app.js"],
    ["A different error", "app:///build/react_devtools_backend_compact.js"],
    [bridgeError, undefined],
  ])("keeps errors without both matching message and source (%s, %s)", (value, filename) => {
    const event: Parameters<typeof beforeSend>[0] = {
      type: undefined,
      exception: { values: [{ value, stacktrace: { frames: [{ filename }] } }] },
    };

    expect(beforeSend(event, {})).toBe(event);
  });

  it("keeps events without an exception", () => {
    const event: Parameters<typeof beforeSend>[0] = {
      type: undefined,
      message: "An application message",
    };
    expect(beforeSend(event, {})).toBe(event);
  });
});
