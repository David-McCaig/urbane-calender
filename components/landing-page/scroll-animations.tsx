"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { animate } from "motion/mini";
import { inView } from "motion";

export function ScrollAnimations({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations: ReturnType<typeof animate>[] = [];
    let stopObserving: (() => void) | undefined;

    function update() {
      stopObserving?.();
      animations.splice(0).forEach((animation) => animation.cancel());
      if (preference.matches || !ref.current) return;

      stopObserving = inView(
        Array.from(ref.current.children).filter(
          (element) =>
            element.tagName === "SECTION" &&
            element !== ref.current?.firstElementChild,
        ),
        (section) => {
          animations.push(
            animate(
              section,
              {
                opacity: [0, 1],
                transform: ["translateY(16px)", "translateY(0px)"],
              },
              { duration: 0.45, ease: "easeOut" },
            ),
          );
          section
            .querySelectorAll("[data-scroll-card]")
            .forEach((card, index) => {
              animations.push(
                animate(
                  card,
                  {
                    opacity: [0, 1],
                    transform: ["translateY(8px)", "translateY(0px)"],
                  },
                  { duration: 0.4, delay: index * 0.08, ease: "easeOut" },
                ),
              );
            });
        },
        { amount: 0.12 },
      );
    }

    update();
    preference.addEventListener("change", update);
    return () => {
      stopObserving?.();
      animations.forEach((animation) => animation.cancel());
      preference.removeEventListener("change", update);
    };
  }, []);

  return (
    <main id="main-content" ref={ref}>
      {children}
    </main>
  );
}
