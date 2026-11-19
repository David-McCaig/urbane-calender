import Link from "next/link";
import { CycleWorksLogo } from "@/components/cycle-works-logo";

export function Logo({ large = false }: { large?: boolean }) {
  return (
    <Link href="/" aria-label="Cycle Works home">
      <CycleWorksLogo className={large ? "text-base sm:text-xl" : "text-lg"} />
    </Link>
  );
}
