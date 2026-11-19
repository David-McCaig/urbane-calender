import { cn } from "@/lib/utils";

export function CycleWorksLogo({
  className,
  markOnly = false,
}: {
  className?: string;
  markOnly?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-2 font-semibold tracking-tight",
        className,
      )}
    >
      <svg
        viewBox="0 0 132 72"
        className="h-[1.6em] w-[2.9em] shrink-0 text-chart-2"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M54 16a27 27 0 1 0 0 40"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M70 16a27 27 0 1 1 37 40L94 42 81 56 68 40"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={markOnly ? "sr-only" : undefined}>Cycle Works</span>
    </span>
  );
}
