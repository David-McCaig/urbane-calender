import { Suspense } from 'react';
import { OnboardingFlowLayout } from '@/components/ui/onboarding-flow-layout';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <OnboardingFlowLayout>{children}</OnboardingFlowLayout>
    </Suspense>
  );
}
