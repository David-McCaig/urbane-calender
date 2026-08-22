'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { OnboardingStepper } from '@/components/onboarding/onboarding-stepper';

export function OnboardingFlowLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const step = pathname.startsWith('/auth/sign-up')
    ? 'account'
    : pathname.startsWith('/onboarding/lightspeed')
      ? 'lightspeed'
      : pathname.startsWith('/onboarding/mechanics')
        ? 'mechanics'
        : pathname.startsWith('/onboarding')
          ? 'shop'
          : null;

  return step
    ? <OnboardingStepper
        step={step}
        showProgress={step !== 'account' || (!searchParams.has('inviteToken') && searchParams.get('invited') !== 'true')}
      >
        {children}
      </OnboardingStepper>
    : children;
}
