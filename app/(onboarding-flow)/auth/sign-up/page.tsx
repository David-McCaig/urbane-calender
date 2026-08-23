import { Suspense } from 'react';
import { SignUpForm } from '@/components/sign-up-form';
import { Skeleton } from '@/components/ui/skeleton';
import { getPendingInvitation } from '@/lib/data/invitations';
import { OnboardingStepContent } from '@/components/onboarding/onboarding-stepper';

function SignUpFormSkeleton() {
  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-2 text-center">
        <Skeleton className="mx-auto h-8 w-40" />
        <Skeleton className="mx-auto h-4 w-60" />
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
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="mx-auto h-4 w-44" />
      </div>
    </div>
  );
}

async function SignUpContent({
  searchParams,
}: {
  searchParams: Promise<{ inviteToken?: string }>;
}) {
  const { inviteToken } = await searchParams;
  const invitation = inviteToken
    ? await getPendingInvitation(inviteToken)
    : null;

  return <SignUpForm initialEmail={invitation?.email} />;
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ inviteToken?: string }>;
}) {
  return (
    <OnboardingStepContent step="account">
      <div className="w-full max-w-sm">
        <Suspense fallback={<SignUpFormSkeleton />}>
          <SignUpContent searchParams={searchParams} />
        </Suspense>
      </div>
    </OnboardingStepContent>
  );
}
