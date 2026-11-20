import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { CycleWorksLogo } from "@/components/cycle-works-logo";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const steps = [
  { slug: "account", label: "Create account" },
  { slug: "shop", label: "Set up shop" },
  { slug: "lightspeed", label: "Connect Lightspeed" },
  { slug: "mechanics", label: "Add mechanics" },
] as const;

type OnboardingStep = (typeof steps)[number]["slug"];

export function OnboardingStepper({
  step,
  children,
  showProgress = true,
}: {
  step: OnboardingStep;
  children: React.ReactNode;
  showProgress?: boolean;
}) {
  const currentStep = steps.findIndex(({ slug }) => slug === step);

  return (
    <main className="flex min-h-svh w-full items-center justify-center bg-muted/20 p-4 md:p-10">
      <div className="w-full max-w-4xl">
        <Link
          href="/"
          aria-label="Cycle Works home"
          className="mb-8 flex justify-center"
        >
          <CycleWorksLogo className="text-2xl" />
        </Link>
        {showProgress && (
          <nav
            aria-label="Onboarding progress"
            className="mx-auto mb-6 max-w-3xl md:mb-8"
          >
            <ol className="flex items-start justify-center">
              {steps.map(({ slug, label }, index) => {
                const complete = index < currentStep;
                const current = index === currentStep;

                return (
                  <li
                    key={slug}
                    className="flex flex-1 items-start last:flex-none"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <span
                        aria-current={current ? "step" : undefined}
                        aria-label={`${label}: ${complete ? "complete" : current ? "current step" : "upcoming"}`}
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition-colors",
                          complete && "bg-green-600 text-white",
                          current &&
                            "bg-foreground text-background shadow-md ring-4 ring-foreground/10",
                          !complete &&
                            !current &&
                            "bg-muted text-muted-foreground",
                        )}
                      >
                        {complete ? <Check className="h-4 w-4" /> : index + 1}
                      </span>
                      <span
                        className={cn(
                          "text-center text-xs font-medium md:text-sm",
                          current ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {label}
                      </span>
                    </div>
                    {index < steps.length - 1 && (
                      <span className="mx-3 mt-5 h-0.5 flex-1 overflow-hidden rounded-full bg-border md:mx-6">
                        <span
                          className={cn(
                            "block h-full origin-left bg-green-600 transition-transform",
                            complete ? "scale-x-100" : "scale-x-0",
                          )}
                        />
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        <section className="flex min-h-[36rem] w-full flex-col p-4 md:p-6">
          {children}
        </section>
      </div>
    </main>
  );
}

export function OnboardingStepContent({
  step,
  children,
  nextLabel = "Skip for now",
  nextHref,
  backHref,
}: {
  step: OnboardingStep;
  children: React.ReactNode;
  nextLabel?: string;
  nextHref?: string;
  backHref?: string | null;
}) {
  const resolvedBackHref =
    backHref === undefined
      ? step === "mechanics"
        ? "/onboarding/lightspeed"
        : null
      : backHref;
  const resolvedNextHref =
    nextHref ??
    (step === "lightspeed" ? "/onboarding/mechanics" : "/protected");

  return (
    <>
      <div className="flex flex-1 items-center justify-center">{children}</div>
      {step !== "account" && step !== "shop" && (
        <div className="mt-8 flex min-h-10 items-center justify-between">
          {resolvedBackHref ? (
            <Button variant="ghost" className="min-w-28 gap-2" asChild>
              <Link href={resolvedBackHref}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>
            </Button>
          ) : (
            <span />
          )}
          <Button
            variant={nextLabel === "Skip for now" ? "ghost" : "default"}
            className="min-w-28 gap-2"
            asChild
          >
            <Link href={resolvedNextHref}>
              {nextLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      )}
    </>
  );
}
