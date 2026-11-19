import { ArrowUpRight, CalendarDays, Plug, Users } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  pageWidth,
  heading,
  sectionLabel,
} from "@/components/landing-page/styles";

const steps = [
  {
    icon: Plug,
    title: "Connect your work orders",
    copy: "Link Lightspeed Retail to bring your service work orders, customer details, and repair statuses into Cycle Works.",
    label: "01 / Connect",
    color: "bg-chart-2/10 text-chart-2",
  },
  {
    icon: Users,
    title: "Bring your team together",
    copy: "Invite staff to your shop workspace and choose who appears on the service calendar.",
    label: "02 / Set up",
    color: "bg-chart-4/15 text-foreground",
  },
  {
    icon: CalendarDays,
    title: "Give every job a place",
    copy: "Drag unscheduled repairs onto a mechanic’s day. Adjust the time and duration as your plans take shape.",
    label: "03 / Schedule",
    color: "bg-chart-1/10 text-chart-1",
  },
];
export function WorkflowSection() {
  return (
    <section id="how-it-works" className={`${pageWidth} pb-24 md:pb-36`}>
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <span className={sectionLabel}>How it works</span>
          <h2 className={`${heading} mt-5 max-w-xl`}>
            From work order
            <br />
            to workday.
          </h2>
        </div>
        <p className="max-w-sm text-muted-foreground">
          Keep Lightspeed at the heart of your shop. Give your service team a
          clearer way to plan around it.
        </p>
      </div>
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {steps.map(({ icon: Icon, ...s }) => (
          <Card
            data-scroll-card
            className="rounded-3xl border-0 bg-muted/50 shadow-none"
            key={s.title}
          >
            <CardContent className="p-6">
              <div
                className={`mb-7 grid h-36 place-items-center rounded-2xl ${s.color}`}
              >
                <Icon size={55} strokeWidth={1} />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                {s.label}
              </span>
              <h3 className="mt-3 text-xl font-medium tracking-tight">
                {s.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {s.copy}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="mt-8 text-center">
        <Button asChild variant="link">
          <Link href="/auth/sign-up">
            Build your shop’s schedule <ArrowUpRight size={16} />
          </Link>
        </Button>
      </div>
    </section>
  );
}
