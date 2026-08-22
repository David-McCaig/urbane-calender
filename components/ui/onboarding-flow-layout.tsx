'use client';

import { usePathname } from 'next/navigation';
import { OnboardingStepper } from '@/components/ui/onboarding-stepper';

export function OnboardingFlowLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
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
    ? <OnboardingStepper step={step}>{children}</OnboardingStepper>
    : children;
}
