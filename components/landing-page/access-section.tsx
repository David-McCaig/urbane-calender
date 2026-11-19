import Link from "next/link";
import { ArrowUpRight, Bike } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  pageWidth,
  heading,
  sectionLabel,
} from "@/components/landing-page/styles";

export function AccessSection() {
  return (
    <section
      id="access"
      className={`${pageWidth} mb-6 grid items-center gap-8 overflow-hidden rounded-3xl bg-muted px-7 py-14 md:grid-cols-[1.5fr_1fr] md:px-14 md:py-16`}
    >
      <div>
        <span className={sectionLabel}>Let’s get to work</span>
        <h2 className={`${heading} mt-5 max-w-xl`}>
          A calmer workshop
          <br />
          starts here.
        </h2>
        <p className="mt-5 text-muted-foreground">
          Bring your team, your work orders, and your day together.
        </p>
        <Button asChild size="lg" className="mt-7 rounded-full px-7">
          <Link href="/auth/sign-up">
            Set up your shop <ArrowUpRight size={16} />
          </Link>
        </Button>
      </div>
      <div
        aria-hidden="true"
        className="relative mx-auto grid size-52 place-items-center rounded-full border border-chart-2/30 bg-background md:size-64"
      >
        <div className="absolute inset-5 rounded-full border border-chart-2/20" />
        <Bike size={110} strokeWidth={1} className="text-chart-2" />
        <span className="absolute -bottom-1 rounded-full border bg-card px-5 py-2 text-xs">
          Ready for a better workday.
        </span>
      </div>
    </section>
  );
}
