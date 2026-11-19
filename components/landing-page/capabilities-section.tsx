import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { SchedulePreview } from "@/components/landing-page/schedule-preview";
import { Button } from "@/components/ui/button";
import {
  pageWidth,
  heading,
  sectionLabel,
} from "@/components/landing-page/styles";

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className={`${pageWidth} pb-24 md:pb-36`}>
      <div className="landing-grid grid items-center gap-12 py-8 lg:grid-cols-2">
        <div className="relative min-w-0 rounded-3xl bg-muted p-4 md:p-7">
          <div className="overflow-hidden rounded-xl border bg-card shadow-xl">
            <SchedulePreview />
          </div>
          <div className="relative -mt-5 ml-auto flex w-fit items-center gap-3 rounded-2xl border bg-card px-5 py-4 shadow-lg">
            <span className="grid size-8 place-items-center rounded-full bg-chart-2/15 text-chart-2">
              <Check size={17} />
            </span>
            <div>
              <p className="text-sm font-medium">Every repair accounted for.</p>
              <p className="text-xs text-muted-foreground">
                Scheduled or ready to assign.
              </p>
            </div>
          </div>
        </div>
        <div>
          <span className={sectionLabel}>A little more clarity</span>
          <h2 className={`${heading} mt-5`}>
            Make space for
            <br />
            the next repair.
          </h2>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">
            Keep unscheduled work in sight and your mechanics’ days in focus.
            Find the right slot without losing track of what’s waiting.
          </p>
          <Button asChild className="mt-7 rounded-full px-6">
            <Link href="/auth/sign-up">
              Get started <ArrowUpRight size={16} />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
