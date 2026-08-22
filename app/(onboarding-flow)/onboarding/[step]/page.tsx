import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  getCurrentUserRole,
  resolveActiveShop,
} from '@/lib/actions/membership';
import { getMemberRows } from '@/lib/data/members';
import { MembersClient } from '@/app/protected/members/members-client';
import { OnboardingClient } from '@/app/onboarding/onboarding-client';
import { OnboardingStepContent } from '@/components/ui/onboarding-stepper';
import { LightspeedConnected } from '@/app/onboarding/lightspeed-connected';

export default async function OnboardingStepPage({
  params,
  searchParams,
}: {
  params: Promise<{ step: string }>;
  searchParams: Promise<{ lightspeed?: string; error?: string }>;
}) {
  const { step } = await params;
  const { lightspeed, error } = await searchParams;
  if (step !== 'shop' && step !== 'lightspeed' && step !== 'mechanics') {
    notFound();
  }

  let shopId: string | null;
  try {
    shopId = await resolveActiveShop();
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Not authenticated') {
      redirect('/auth/login');
    }
    throw error;
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (step === 'shop') {
    if (shopId) redirect('/protected');
    return (
      <OnboardingStepContent step="shop">
        <OnboardingClient step="shop" userEmail={user?.email} />
      </OnboardingStepContent>
    );
  }

  if (!shopId) redirect('/onboarding/shop');

  const currentRole = await getCurrentUserRole();
  if (currentRole !== 'owner') redirect('/protected');

  if (step === 'lightspeed') {
    return (
      <OnboardingStepContent step="lightspeed">
        <OnboardingClient
          step="lightspeed"
          userEmail={user?.email}
          oauthError={Boolean(error)}
        />
      </OnboardingStepContent>
    );
  }

  if (lightspeed === 'connected') {
    return (
      <OnboardingStepContent
        step="mechanics"
        backHref={null}
        nextHref="/onboarding/mechanics"
        nextLabel="Continue to add mechanics"
      >
        <LightspeedConnected />
      </OnboardingStepContent>
    );
  }

  const rows = await getMemberRows(shopId, currentRole);
  return (
    <OnboardingStepContent
      step="mechanics"
      backHref={null}
      nextLabel={rows.some((row) => row.role === 'mechanic' && !row.isCurrentUser)
        ? 'Finish setup'
        : 'Skip for now'}
    >
      <MembersClient
        rows={rows}
        currentRole={currentRole}
        shopId={shopId}
        onboarding
      />
    </OnboardingStepContent>
  );
}
