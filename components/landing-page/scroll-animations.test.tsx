import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ScrollAnimations } from "@/components/landing-page/scroll-animations";

const { observe, animate, cancel, stop } = vi.hoisted(() => ({
  observe: vi.fn(),
  animate: vi.fn(),
  cancel: vi.fn(),
  stop: vi.fn(),
}));
vi.mock("motion", () => ({ inView: observe }));
vi.mock("motion/mini", () => ({ animate }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("keeps content visible and skips animations when reduced motion is preferred", () => {
  observe.mockClear();
  animate.mockClear();
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  render(
    <ScrollAnimations>
      <section>
        <h1 data-hero-reveal>Hero</h1>
      </section>
      <section>Features</section>
    </ScrollAnimations>,
  );
  expect(screen.getByText("Features")).toBeVisible();
  expect(observe).not.toHaveBeenCalled();
  expect(animate).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

it("reveals sections once and cancels animation when reduced motion is enabled", () => {
  let onChange = () => {};
  const preference = {
    matches: false,
    addEventListener: vi.fn((_: string, listener: () => void) => {
      onChange = listener;
    }),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => preference),
  );
  observe.mockReturnValue(stop);
  animate.mockReturnValue({ cancel });
  const { unmount } = render(
    <ScrollAnimations>
      <section>
        <h1 data-hero-reveal>Hero</h1>
      </section>
      <section>Features</section>
    </ScrollAnimations>,
  );
  const [sections, enter] = observe.mock.calls.at(-1)!;
  expect(sections).toHaveLength(1);
  expect(sections[0]).toHaveTextContent("Features");
  act(() => enter(sections[0]));
  expect(animate).toHaveBeenCalled();
  preference.matches = true;
  act(() => onChange());
  expect(cancel).toHaveBeenCalled();
  expect(stop).toHaveBeenCalled();
  unmount();
  expect(preference.removeEventListener).toHaveBeenCalledWith(
    "change",
    onChange,
  );
  vi.unstubAllGlobals();
});
