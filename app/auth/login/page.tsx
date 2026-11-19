import Link from "next/link";
import { CycleWorksLogo } from "@/components/cycle-works-logo";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getPendingInvitation } from "@/lib/data/invitations";

function LoginFormSkeleton() {
  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-2 text-center">
        <Skeleton className="h-8 w-32 mx-auto" />
        <Skeleton className="h-4 w-56 mx-auto" />
      </div>
      <div className="space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-4 w-40 mx-auto" />
      </div>
    </div>
  );
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ inviteToken?: string }>;
}) {
  const { inviteToken } = await searchParams;
  const invitation = inviteToken
    ? await getPendingInvitation(inviteToken)
    : null;

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          aria-label="Cycle Works home"
          className="mb-8 flex justify-center"
        >
          <CycleWorksLogo className="text-2xl" />
        </Link>
        <Suspense fallback={<LoginFormSkeleton />}>
          <LoginForm initialEmail={invitation?.email} />
        </Suspense>
      </div>
    </div>
  );
}
