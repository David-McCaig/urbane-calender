import { Suspense } from 'react';
import { OnboardingFlowLayout } from '@/components/onboarding/onboarding-flow-layout';
import { OnboardingStepper } from '@/components/onboarding/onboarding-stepper';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<OnboardingStepper step="account">{children}</OnboardingStepper>}>
      <OnboardingFlowLayout>{children}</OnboardingFlowLayout>
    </Suspense>
  );
}
