import { RefreshCw, Users } from "lucide-react";
import { pageWidth, sectionLabel } from "@/components/landing-page/styles";

export function IntegrationSection() {
  return (
    <section
      aria-label="Lightspeed integration and team collaboration"
      className={`${pageWidth} grid gap-5 pb-24 md:grid-cols-[1.3fr_1fr] md:pb-36`}
    >
      <article className="rounded-3xl bg-muted/70 p-8 md:p-10">
        <span className={sectionLabel}>Lightspeed Retail</span>
        <h3 className="mt-6 max-w-md text-3xl font-medium leading-tight tracking-tight">
          Your shop’s work orders.
          <br />A fresh perspective.
        </h3>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
          Bring work orders into a dedicated scheduling workspace, with the
          customer, bicycle, and service details your team needs.
        </p>
        <div className="mt-9 flex items-center gap-4 rounded-2xl border bg-card p-5">
          <RefreshCw className="shrink-0 text-chart-2" size={24} />
          <span className="text-sm font-medium">
            Lightspeed Retail{" "}
            <span className="px-2 text-muted-foreground">↔</span> Cycle Works
          </span>
        </div>
      </article>
      <article className="flex flex-col rounded-3xl bg-muted/70 p-8 md:p-10">
        <span className={sectionLabel}>Built for your team</span>
        <h3 className="mt-6 text-3xl font-medium leading-tight tracking-tight">
          A shared plan.
          <br />
          From desk to stand.
        </h3>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
          Invite your staff, manage shop roles, and choose which team members
          can be scheduled.
        </p>
        <div className="mt-auto flex items-center gap-3 pt-10">
          <Users size={30} className="text-chart-2" />
          <span className="text-sm">Everyone on the same page.</span>
        </div>
      </article>
    </section>
  );
}
