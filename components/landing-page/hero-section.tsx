import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  Bike,
  CalendarDays,
  ClipboardList,
  Clock3,
  Users,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SchedulePreview } from "@/components/landing-page/schedule-preview";
import { pageWidth, sectionLabel } from "@/components/landing-page/styles";

export function HeroSection() {
  return (
    <section className="landing-grid relative pt-12 text-center md:pt-16">
      <div className={`${pageWidth} relative`}>
        <span data-hero-reveal="label" className={sectionLabel}>
          Built for the bicycle workshop
        </span>
        <h1
          data-hero-reveal="title"
          className="mx-auto mt-7 max-w-4xl text-[clamp(2.7rem,6vw,5.1rem)] font-medium leading-[1.06] tracking-[-0.055em]"
        >
          A smoother day.
          <br />A <span className="text-chart-2">better-running</span> workshop.
        </h1>
        <p
          data-hero-reveal="copy"
          className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg"
        >
          Turn Lightspeed work orders into a clear, shared schedule. Less
          juggling at the service desk. More bikes back on the road.
        </p>
        <div
          data-hero-reveal="actions"
          className="mt-8 flex flex-wrap justify-center gap-3"
        >
          <Button asChild size="lg" className="rounded-full px-7">
            <Link href="/auth/sign-up">
              Set up your shop <ArrowUpRight size={16} />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-full px-7"
          >
            <a href="#how-it-works">
              See how it works <ArrowDown size={15} />
            </a>
          </Button>
        </div>
        <div
          aria-hidden="true"
          className="absolute hidden size-14 place-items-center rounded-[17px] border border-border/50 bg-card shadow-[0_8px_24px_hsl(var(--foreground)/0.06)] md:grid [&_svg]:size-7 [&_svg]:stroke-[1.5] left-[8%] top-0 -rotate-6 text-chart-2"
        >
          <Bike />
        </div>
        <div
          aria-hidden="true"
          className="absolute hidden size-14 place-items-center rounded-[17px] border border-border/50 bg-card shadow-[0_8px_24px_hsl(var(--foreground)/0.06)] md:grid [&_svg]:size-7 [&_svg]:stroke-[1.5] right-[8%] top-0 rotate-6 text-chart-1"
        >
          <Wrench />
        </div>
        <div
          aria-hidden="true"
          className="absolute hidden size-14 place-items-center rounded-[17px] border border-border/50 bg-card shadow-[0_8px_24px_hsl(var(--foreground)/0.06)] md:grid [&_svg]:size-7 [&_svg]:stroke-[1.5] right-0 top-36 -rotate-6 text-chart-4"
        >
          <CalendarDays />
        </div>
        <div
          aria-hidden="true"
          className="absolute hidden size-14 place-items-center rounded-[17px] border border-border/50 bg-card shadow-[0_8px_24px_hsl(var(--foreground)/0.06)] md:grid [&_svg]:size-7 [&_svg]:stroke-[1.5] max-[1099px]:hidden left-0 top-36 rotate-6 text-chart-3"
        >
          <ClipboardList />
        </div>
        <div
          aria-hidden="true"
          className="absolute hidden size-14 place-items-center rounded-[17px] border border-border/50 bg-card shadow-[0_8px_24px_hsl(var(--foreground)/0.06)] md:grid [&_svg]:size-7 [&_svg]:stroke-[1.5] max-[1099px]:hidden left-[8%] top-72 -rotate-6 text-chart-2"
        >
          <Users />
        </div>
        <div
          aria-hidden="true"
          className="absolute hidden size-14 place-items-center rounded-[17px] border border-border/50 bg-card shadow-[0_8px_24px_hsl(var(--foreground)/0.06)] md:grid [&_svg]:size-7 [&_svg]:stroke-[1.5] max-[1099px]:hidden right-[8%] top-72 rotate-6 text-chart-1"
        >
          <Clock3 />
        </div>
        <div data-hero-reveal="preview" className="mt-14">
          <div className="laptop-frame rounded-t-[18px] bg-primary px-1.5 pt-1.5 md:rounded-t-[25px] md:px-3 md:pt-3 mx-auto max-w-5xl">
            <SchedulePreview />
          </div>
          <div
            aria-hidden="true"
            className="laptop-base mx-auto max-w-[1080px]"
          />
        </div>
      </div>
    </section>
  );
}
