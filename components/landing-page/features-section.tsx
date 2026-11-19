import { CalendarDays, Clock3, MousePointer2, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  pageWidth,
  sectionLabel,
  heading,
} from "@/components/landing-page/styles";

const benefits = [
  {
    icon: CalendarDays,
    title: "The whole day, in view.",
    copy: "See repairs by mechanic, time, and duration. Know what’s booked and where the next job fits.",
    color: "bg-chart-2/15 text-chart-2",
  },
  {
    icon: MousePointer2,
    title: "A change of plans? Just drag.",
    copy: "Move a repair to another time or mechanic as the day changes. Keep the schedule moving with the shop.",
    color: "bg-chart-4/20 text-foreground",
  },
  {
    icon: Users,
    title: "One team. One schedule.",
    copy: "Give the front desk and workshop a shared view, with schedule changes updating in real time.",
    color: "bg-chart-1/15 text-chart-1",
  },
];
export function FeaturesSection() {
  return (
    <section id="features" className={`${pageWidth} py-24 md:py-36`}>
      <h2 className={`${heading} mx-auto max-w-3xl text-center`}>
        Good days start with
        <br />a <span className="text-muted-foreground">clear plan.</span>
      </h2>
      <div className="mt-14 grid gap-5 md:mt-20 md:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col justify-between rounded-3xl bg-muted p-8 md:row-span-2 lg:row-span-1">
          <span className={sectionLabel}>The workshop, simplified</span>
          <div className="my-8">
            <Clock3 className="mb-6 size-12 text-chart-2" strokeWidth={1.25} />
            <h3 className="text-3xl font-medium leading-tight tracking-tight">
              Less coordinating.
              <br />
              More repairing.
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Make room for the work you do best, with a service calendar built
              around how a bike shop actually runs.
            </p>
          </div>
          <span className="text-xs text-muted-foreground">
            From the first check-in to the last repair.
          </span>
        </div>
        <div className="grid gap-5 lg:col-span-2 lg:grid-cols-2">
          {benefits.map(({ icon: Icon, ...b }, i) => (
            <Card
              key={b.title}
              className={`rounded-3xl border-0 shadow-none ${i === 2 ? "bg-primary text-primary-foreground lg:col-span-2" : "bg-muted/50"}`}
            >
              <CardContent className="p-7">
                <span className={`mb-8 inline-flex rounded-xl p-3 ${b.color}`}>
                  <Icon size={22} />
                </span>
                <h3 className="text-2xl font-medium tracking-tight">
                  {b.title}
                </h3>
                <p
                  className={`mt-4 max-w-lg text-sm leading-relaxed ${i === 2 ? "text-primary-foreground/75" : "text-muted-foreground"}`}
                >
                  {b.copy}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
